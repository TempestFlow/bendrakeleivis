-- =====================================================================
-- Bendrakeleivis – 5 migracija: pataisymai po 1–9 etapų patikros (10 etapas)
-- Ankstesnės migracijos nekeičiamos – šią galima pritaikyti esamai duomenų bazei:
--   npx supabase migration up
-- Nauji tik apribojimai, indeksai ir funkcijų pakeitimai – D3 modelio lentelės
-- ir stulpeliai nesikeičia.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Administratorius nėra ir negali būti kelionės narys („Rolės ir teisės“).
--    Iki šiol RLS rėmėsi tuo, kad administratorius niekur neprisijungia.
--    Dabar tai užtikrina pati duomenų bazė: net jei administratoriaus
--    paskyra kažkaip turėtų narystę, ji neskaičiuojama nei matomumui,
--    nei balsavimui.
-- ---------------------------------------------------------------------

create or replace function public.yra_narys(p_kelione_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.naryste n
    join public.naudotojas u on u.id = n.naudotojas_id
    where n.kelione_id = p_kelione_id
      and n.naudotojas_id = auth.uid()
      and n.busena = 'aktyvi'
      and u.busena = 'aktyvi'
      and u.sistemos_role = 'naudotojas'
  );
$$;

create or replace function public.yra_organizatorius(p_kelione_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.naryste n
    join public.naudotojas u on u.id = n.naudotojas_id
    where n.kelione_id = p_kelione_id
      and n.naudotojas_id = auth.uid()
      and n.role = 'organizatorius'
      and n.busena = 'aktyvi'
      and u.busena = 'aktyvi'
      and u.sistemos_role = 'naudotojas'
  );
$$;

create or replace function public.balsuotojai(p_kelione_id uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select n.naudotojas_id
  from public.naryste n
  join public.naudotojas u on u.id = n.naudotojas_id
  where n.kelione_id = p_kelione_id
    and n.busena = 'aktyvi'
    and u.busena = 'aktyvi'
    and u.sistemos_role = 'naudotojas';
$$;

-- Klaida, jei prisijungęs naudotojas yra administratorius.
create function public.uzdrausti_administratoriui()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.yra_administratorius() then
    raise exception 'Administratorius kelionėse nedalyvauja.'
      using errcode = '42501', hint = 'administratorius';
  end if;
end;
$$;

create or replace function public.sukurti_kelione(
  p_pavadinimas text,
  p_kryptis text default null,
  p_pradzios_data date default null,
  p_pabaigos_data date default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_naudotojas uuid := public.reikalauti_prisijungimo();
  v_id uuid;
begin
  perform public.uzdrausti_administratoriui();

  if (p_pradzios_data is null) <> (p_pabaigos_data is null) then
    raise exception 'Nurodykite abi datas arba nė vienos.'
      using errcode = '22023', hint = 'datos_neisamios';
  end if;
  if p_pabaigos_data < p_pradzios_data then
    raise exception 'Pabaigos data negali būti ankstesnė už pradžios.'
      using errcode = '22023', hint = 'datos_atvirkscios';
  end if;

  insert into public.kelione (pavadinimas, organizatorius_id, kryptis, pradzios_data, pabaigos_data)
  values (trim(p_pavadinimas), v_naudotojas, nullif(trim(p_kryptis), ''), p_pradzios_data, p_pabaigos_data)
  returning id into v_id;

  insert into public.naryste (kelione_id, naudotojas_id, role)
  values (v_id, v_naudotojas, 'organizatorius');

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 2. Prisijungimas pagal kvietimą (verslo taisyklės 7 ir 8).
--    Pašalintas narys grįžti gali TIK pagal asmeninį kvietimą: jo el. paštu,
--    sukurtą po to, kai jis buvo prisijungęs (t. y. organizatorius jį pakvietė
--    iš naujo). Bendra nuoroda ar senas kvietimas jo nebegrąžina.
--    Kvietimo sukūrimo laikas = galiojimo_data − 7 dienos (stulpelio nereikia).
-- ---------------------------------------------------------------------
create or replace function public.prisijungti_pagal_kvietima(p_kodas text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_naudotojas uuid := public.reikalauti_prisijungimo();
  v_kvietimas public.kvietimas;
  v_naryste public.naryste;
  v_el_pastas text;
begin
  perform public.uzdrausti_administratoriui();

  select * into v_kvietimas from public.kvietimas where kodas = p_kodas;
  if v_kvietimas.id is null then
    raise exception 'Kvietimas nerastas.' using errcode = 'P0002', hint = 'kvietimas_nerastas';
  end if;

  perform public.uzrakinti_planuojama_kelione(v_kvietimas.kelione_id);

  if v_kvietimas.galiojimo_data <= now() then
    raise exception 'Kvietimas nebegalioja.' using errcode = '22023', hint = 'kvietimas_nebegalioja';
  end if;

  select * into v_naryste from public.naryste
  where kelione_id = v_kvietimas.kelione_id and naudotojas_id = v_naudotojas;

  if v_naryste.kelione_id is null then
    -- naujas dalyvis (kelionė užrakinta, todėl dvi vienu metu atėjusios užklausos
    -- vykdomos paeiliui; „on conflict“ – papildoma apsauga)
    insert into public.naryste (kelione_id, naudotojas_id, role)
    values (v_kvietimas.kelione_id, v_naudotojas, 'dalyvis')
    on conflict (kelione_id, naudotojas_id) do nothing;
  elsif v_naryste.busena = 'pasalintas' then
    select lower(el_pastas) into v_el_pastas from public.naudotojas where id = v_naudotojas;
    if v_kvietimas.el_pastas is distinct from v_el_pastas
       or v_kvietimas.galiojimo_data - interval '7 days' <= v_naryste.prisijungimo_data then
      raise exception 'Jūs buvote pašalintas iš šios kelionės.'
        using errcode = '42501', hint = 'pasalintas';
    end if;
    update public.naryste
    set busena = 'aktyvi', prisijungimo_data = now()
    where kelione_id = v_kvietimas.kelione_id and naudotojas_id = v_naudotojas;
  end if;
  -- jau aktyvus narys – nieko keisti nereikia

  return v_kvietimas.kelione_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Apribojimai, kurių trūko
-- ---------------------------------------------------------------------

-- Krypties pasiūlymas įrašomas į kelione.kryptis (iki 100 simbolių), todėl
-- ilgesnis laimėjęs variantas sustabdytų balsavimą.
alter table public.pasiulymas
  add constraint pasiulymas_kryptis_ilgis
  check (tipas <> 'kryptis' or char_length(trim(reiksme)) <= 100);

-- Žinutė negali būti vien iš tarpų ar naujų eilučių (R8.1 – tuščios žinutės siųsti negalima):
-- joje turi būti bent vienas ne tarpo simbolis.
alter table public.pokalbio_zinute drop constraint pokalbio_zinute_tekstas_check;
alter table public.pokalbio_zinute
  add constraint pokalbio_zinute_tekstas_check
  check (char_length(tekstas) between 1 and 1000 and tekstas ~ '[^[:space:]]');

-- ---------------------------------------------------------------------
-- 4. Dvigubas pateikimas (N11.4). Serverio veiksmai dublikatus jau tikrina,
--    bet dvi vienu metu atėjusios užklausos abi praeitų patikrą. Unikalūs
--    indeksai tai sustabdo duomenų bazėje (antra užklausa gauna klaidą 23505).
-- ---------------------------------------------------------------------

-- Tas pats organizatorius – ne dvi planuojamos kelionės tuo pačiu pavadinimu.
create unique index kelione_vienodas_pavadinimas
  on public.kelione (organizatorius_id, lower(pavadinimas))
  where busena = 'planuojama';

-- To paties tipo balsuojamas pasiūlymas su ta pačia reikšme (vietai – ir diena).
create unique index pasiulymas_vienodas_balsuojamas
  on public.pasiulymas (kelione_id, tipas, lower(trim(reiksme)), coalesce(diena, 0))
  where busena = 'balsuojama';

-- Ta pati rezervacijos nuoroda kelionėje – vieną kartą.
create unique index rezervacijos_nuoroda_vienoda
  on public.rezervacijos_nuoroda (kelione_id, nuoroda);

-- Atsiskaitymas: id sugeneruoja forma (kaip išlaidai). Antra tokia pat
-- užklausa naujo įrašo nesukuria – grąžinamas jau esamas.
drop function public.pazymeti_atsiskaityma(uuid, uuid, numeric);

create function public.pazymeti_atsiskaityma(
  p_kelione_id uuid,
  p_gavejas_id uuid,
  p_suma numeric,
  p_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_naudotojas uuid := public.reikalauti_prisijungimo();
  v_mano_likusi_skola numeric;
  v_gavejui_liko numeric;
  v_esamas public.atsiskaitymas;
  v_id uuid;
begin
  if not public.yra_narys(p_kelione_id) then
    raise exception 'Kelionė nerasta.' using errcode = 'P0002', hint = 'kelione_nerasta';
  end if;
  perform public.uzrakinti_planuojama_kelione(p_kelione_id);

  -- Pakartota ta pati užklausa (dvigubas paspaudimas) – grąžinamas tas pats įrašas
  if p_id is not null then
    select * into v_esamas from public.atsiskaitymas where id = p_id;
    if v_esamas.id is not null then
      if v_esamas.moketojas_id <> v_naudotojas or v_esamas.kelione_id <> p_kelione_id then
        raise exception 'Netinkamas atsiskaitymas.' using errcode = '42501', hint = 'ne_jusu_atsiskaitymas';
      end if;
      return v_esamas.id;
    end if;
  end if;

  if p_gavejas_id = v_naudotojas or not exists (
    select 1 from public.naryste where kelione_id = p_kelione_id and naudotojas_id = p_gavejas_id
  ) then
    raise exception 'Netinkamas gavėjas.' using errcode = '23514', hint = 'netinkamas_gavejas';
  end if;
  if p_suma is null or p_suma <= 0 or p_suma <> round(p_suma, 2) then
    raise exception 'Įveskite sumą, didesnę už 0.' using errcode = '23514', hint = 'netinkama_suma';
  end if;

  -- DB riba: ne daugiau nei likusi skola ir ne daugiau nei gavėjui likusi grąžinti
  -- suma (atėmus laukiančius). Tikslią ribą pagal siūlomą pervedimą (lib/skolos.ts)
  -- tikrina serverio veiksmas.
  v_mano_likusi_skola := -public.nario_balansas(p_kelione_id, v_naudotojas)
    - coalesce((select sum(suma) from public.atsiskaitymas
                where kelione_id = p_kelione_id and moketojas_id = v_naudotojas
                  and busena = 'laukia'), 0);
  v_gavejui_liko := public.nario_balansas(p_kelione_id, p_gavejas_id)
    - coalesce((select sum(suma) from public.atsiskaitymas
                where kelione_id = p_kelione_id and gavejas_id = p_gavejas_id
                  and busena = 'laukia'), 0);

  if p_suma > least(v_mano_likusi_skola, v_gavejui_liko) then
    raise exception 'Suma didesnė nei likusi skola.' using errcode = '23514', hint = 'per_didele_suma';
  end if;

  insert into public.atsiskaitymas (id, kelione_id, moketojas_id, gavejas_id, suma)
  values (coalesce(p_id, gen_random_uuid()), p_kelione_id, v_naudotojas, p_gavejas_id, p_suma)
  returning id into v_id;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. Perskaičiavimai vyksta užrakinus kelionę (kaip balsuoti), kad du
--    vienu metu vykstantys veiksmai nenuspręstų to paties balsavimo du kartus.
-- ---------------------------------------------------------------------
create or replace function public.po_pasiulymo_istrynimo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.tipas <> 'vieta' then
    perform 1 from public.kelione where id = new.kelione_id for update;
    perform public.perskaiciuoti_apklausa(new.kelione_id, new.tipas);
  end if;
  return null;
end;
$$;

create or replace function public.po_paskyros_busenos()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kelione uuid;
begin
  for v_kelione in
    select kelione_id from public.naryste
    where naudotojas_id = new.id and busena = 'aktyvi'
    order by kelione_id
  loop
    perform 1 from public.kelione where id = v_kelione for update;
    perform public.perskaiciuoti_kelione(v_kelione);
  end loop;
  return null;
end;
$$;

-- ---------------------------------------------------------------------
-- 6. Funkcijų teisės
-- ---------------------------------------------------------------------
revoke execute on function public.uzdrausti_administratoriui() from public, anon, authenticated;
revoke execute on function public.pazymeti_atsiskaityma(uuid, uuid, numeric, uuid) from public, anon;
grant execute on function public.pazymeti_atsiskaityma(uuid, uuid, numeric, uuid) to authenticated;

-- Teisę vykdyti funkcijas PUBLIC gauna visoje duomenų bazėje, todėl ankstesnis
-- „alter default privileges in schema public …“ jos nepanaikino. Be „in schema“
-- – naujos funkcijos nebebus viešos be aiškaus GRANT.
alter default privileges revoke execute on functions from public;
