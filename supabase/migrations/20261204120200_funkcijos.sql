-- =====================================================================
-- Bendrakeleivis – 3 migracija: vaizdas, funkcijos ir trigeriai
-- Kelių žingsnių veiksmai – Postgres funkcijos, kviečiamos per supabase.rpc().
-- Kiekviena funkcija vykdoma vienoje transakcijoje: jei kas nors nepavyksta,
-- neišsaugoma nieko. Teisės tikrinamos viduje pagal auth.uid().
-- Klaidų „hint“ – mašininis raktas, pagal kurį sąsaja parenka lietuvišką tekstą.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Narių balansai (verslo taisyklė 15)
-- balansas = sumokėta − tenkanti dalis + pervesta − gauta
-- (skaičiuojami tik patvirtinti atsiskaitymai). Balansų suma kelionėje = 0.
-- Rodomi visi nariai, ir pašalinti, kad suma liktų 0.
-- security_invoker – vaizdas paklūsta skaitančio naudotojo RLS politikoms.
-- ---------------------------------------------------------------------
create view public.nariu_balansai
with (security_invoker = true)
as
select
  n.kelione_id,
  n.naudotojas_id,
  n.busena as narystes_busena,
  coalesce(sumoketa.suma, 0)::numeric(10, 2) as sumoketa,
  coalesce(dalis.suma, 0)::numeric(10, 2) as tenkanti_dalis,
  coalesce(pervesta.suma, 0)::numeric(10, 2) as pervesta,
  coalesce(gauta.suma, 0)::numeric(10, 2) as gauta,
  (coalesce(sumoketa.suma, 0) - coalesce(dalis.suma, 0)
    + coalesce(pervesta.suma, 0) - coalesce(gauta.suma, 0))::numeric(10, 2) as balansas
from public.naryste n
left join lateral (
  select sum(i.suma) as suma from public.islaida i
  where i.kelione_id = n.kelione_id and i.mokejo_id = n.naudotojas_id
) sumoketa on true
left join lateral (
  select sum(d.suma) as suma from public.islaidos_dalis d
  join public.islaida i on i.id = d.islaida_id
  where i.kelione_id = n.kelione_id and d.naudotojas_id = n.naudotojas_id
) dalis on true
left join lateral (
  select sum(a.suma) as suma from public.atsiskaitymas a
  where a.kelione_id = n.kelione_id and a.moketojas_id = n.naudotojas_id
    and a.busena = 'patvirtintas'
) pervesta on true
left join lateral (
  select sum(a.suma) as suma from public.atsiskaitymas a
  where a.kelione_id = n.kelione_id and a.gavejas_id = n.naudotojas_id
    and a.busena = 'patvirtintas'
) gauta on true;

revoke all on public.nariu_balansai from anon, authenticated;
grant select on public.nariu_balansai to authenticated;

-- Vieno nario balansas (naudojama funkcijose).
create function public.nario_balansas(p_kelione_id uuid, p_naudotojas_id uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select balansas from public.nariu_balansai
    where kelione_id = p_kelione_id and naudotojas_id = p_naudotojas_id
  ), 0);
$$;

-- ---------------------------------------------------------------------
-- Bendri patikrinimai
-- ---------------------------------------------------------------------

-- Klaida, jei naudotojas neprisijungęs arba jo paskyra neaktyvi.
create function public.reikalauti_prisijungimo()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.naudotojas where id = auth.uid() and busena = 'aktyvi'
  ) then
    raise exception 'Reikia prisijungti.' using errcode = '42501', hint = 'neprisijunges';
  end if;
  return auth.uid();
end;
$$;

-- Užrakina kelionės eilutę (kad vienu metu vykdomi veiksmai nesusipainiotų)
-- ir patikrina, ar kelionė dar planuojama.
create function public.uzrakinti_planuojama_kelione(p_kelione_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_busena text;
begin
  select busena into v_busena from public.kelione where id = p_kelione_id for update;
  if v_busena is null then
    raise exception 'Kelionė nerasta.' using errcode = 'P0002', hint = 'kelione_nerasta';
  end if;
  if v_busena = 'uzbaigta' then
    raise exception 'Kelionė užbaigta – keisti nieko negalima.'
      using errcode = '42501', hint = 'kelione_uzbaigta';
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- Naujas naudotojas: kai atsiranda auth.users eilutė (registracija el. paštu
-- arba pirmas prisijungimas su „Google“), sukuriamas įrašas „naudotojas“.
-- Vardas – iš registracijos formos (vardas) arba iš „Google“ (full_name/name).
-- ---------------------------------------------------------------------
create function public.sukurti_naudotoja()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.naudotojas (id, vardas, el_pastas)
  values (
    new.id,
    left(coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'vardas'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(new.email, '@', 1)
    ), 100),
    lower(new.email)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger sukurti_naudotoja after insert on auth.users
  for each row execute function public.sukurti_naudotoja();

-- Sėkmingai prisijungus atnaujinamas paskutinio prisijungimo laikas.
create function public.pazymeti_prisijungima()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.naudotojas set paskutinis_prisijungimas = now()
  where id = auth.uid() and busena = 'aktyvi';
$$;

-- ---------------------------------------------------------------------
-- Kelionės kūrimas ir kvietimai
-- ---------------------------------------------------------------------

-- Sukuria kelionę; kūrėjas tampa organizatoriumi. Kryptis ir datos nebūtinos.
create function public.sukurti_kelione(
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

-- Informacija kvietimo juostai „X kviečia jus į kelionę „…“ (N nariai)“.
-- Leidžiama ir neprisijungusiems, bet grąžina tik tai, ko reikia juostai.
create function public.kvietimo_informacija(p_kodas text)
returns table (pavadinimas text, organizatorius text, nariu_skaicius integer, galioja boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select
    k.pavadinimas,
    o.vardas,
    (select count(*)::integer from public.naryste n
      where n.kelione_id = k.id and n.busena = 'aktyvi'),
    (kv.galiojimo_data > now() and k.busena = 'planuojama')
  from public.kvietimas kv
  join public.kelione k on k.id = kv.kelione_id
  join public.naudotojas o on o.id = k.organizatorius_id
  where kv.kodas = p_kodas;
$$;

-- Prisijungimas pagal kvietimą: naudotojas tampa dalyviu (verslo taisyklė 7).
-- Pašalintas narys, gavęs naują kvietimą, vėl tampa aktyvus.
create function public.prisijungti_pagal_kvietima(p_kodas text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_naudotojas uuid := public.reikalauti_prisijungimo();
  v_kvietimas public.kvietimas;
begin
  select * into v_kvietimas from public.kvietimas where kodas = p_kodas;
  if v_kvietimas.id is null then
    raise exception 'Kvietimas nerastas.' using errcode = 'P0002', hint = 'kvietimas_nerastas';
  end if;

  perform public.uzrakinti_planuojama_kelione(v_kvietimas.kelione_id);

  if v_kvietimas.galiojimo_data <= now() then
    raise exception 'Kvietimas nebegalioja.' using errcode = '22023', hint = 'kvietimas_nebegalioja';
  end if;

  insert into public.naryste (kelione_id, naudotojas_id, role)
  values (v_kvietimas.kelione_id, v_naudotojas, 'dalyvis')
  on conflict (kelione_id, naudotojas_id) do update
    set busena = 'aktyvi'
    where public.naryste.busena = 'pasalintas';

  return v_kvietimas.kelione_id;
end;
$$;

-- ---------------------------------------------------------------------
-- Balsavimas (verslo taisyklės 10–12, sprendimų medis 08)
-- ---------------------------------------------------------------------

-- Kas balsuoja: aktyvūs kelionės nariai su aktyvia paskyra.
-- Užblokuoto, ištrinto ar pašalinto nario balsas nebeskaičiuojamas.
create function public.balsuotojai(p_kelione_id uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select n.naudotojas_id
  from public.naryste n
  join public.naudotojas u on u.id = n.naudotojas_id
  where n.kelione_id = p_kelione_id and n.busena = 'aktyvi' and u.busena = 'aktyvi';
$$;

-- Krypties ar datų variantas laimėjo: jis „priimtas“ ir įrašomas į kelionę,
-- kiti to paties tipo balsuojami variantai – „atmestas“.
create function public.priimti_varianta(p_pasiulymas_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_p public.pasiulymas;
begin
  select * into v_p from public.pasiulymas where id = p_pasiulymas_id;

  update public.pasiulymas set busena = 'priimtas' where id = v_p.id;
  update public.pasiulymas set busena = 'atmestas'
  where kelione_id = v_p.kelione_id and tipas = v_p.tipas
    and busena = 'balsuojama' and id <> v_p.id;

  if v_p.tipas = 'kryptis' then
    update public.kelione set kryptis = v_p.reiksme where id = v_p.kelione_id;
  else
    -- reikšmė „YYYY-MM-DD/YYYY-MM-DD“
    update public.kelione
    set pradzios_data = split_part(v_p.reiksme, '/', 1)::date,
        pabaigos_data = split_part(v_p.reiksme, '/', 2)::date
    where id = v_p.kelione_id;
  end if;
end;
$$;

-- Krypties ar datų apklausa: kiekvienas narys balsuoja „už“ vieną variantą.
-- Kai balsavo visi: vienintelis daugiausia balsų surinkęs variantas laimi;
-- lygiosios – laukiama organizatoriaus sprendimo (variantai lieka „balsuojama“).
create function public.perskaiciuoti_apklausa(p_kelione_id uuid, p_tipas text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_balsuotoju integer;
  v_balsavo integer;
  v_daugiausia integer;
  v_lyderiu integer;
  v_lyderis uuid;
begin
  select count(*) into v_balsuotoju from public.balsuotojai(p_kelione_id);
  if v_balsuotoju = 0 then
    return;
  end if;

  -- kiek balsuotojų jau atidavė balsą už kurį nors šio tipo variantą
  select count(distinct b.naudotojas_id) into v_balsavo
  from public.balsas b
  join public.pasiulymas p on p.id = b.pasiulymas_id
  where p.kelione_id = p_kelione_id and p.tipas = p_tipas and p.busena = 'balsuojama'
    and b.reiksme = 'uz'
    and b.naudotojas_id in (select public.balsuotojai(p_kelione_id));

  if v_balsavo < v_balsuotoju then
    return; -- A2: laukiama kitų balsų
  end if;

  -- balsų skaičius kiekvienam variantui
  with rezultatai as (
    select p.id, count(b.naudotojas_id) as balsu
    from public.pasiulymas p
    left join public.balsas b
      on b.pasiulymas_id = p.id and b.reiksme = 'uz'
      and b.naudotojas_id in (select public.balsuotojai(p_kelione_id))
    where p.kelione_id = p_kelione_id and p.tipas = p_tipas and p.busena = 'balsuojama'
    group by p.id
  )
  select max(balsu), count(*) filter (where balsu = (select max(balsu) from rezultatai))
  into v_daugiausia, v_lyderiu
  from rezultatai;

  if v_lyderiu = 1 then
    -- A5: vienas variantas surinko daugiausia
    select p.id into v_lyderis
    from public.pasiulymas p
    where p.kelione_id = p_kelione_id and p.tipas = p_tipas and p.busena = 'balsuojama'
      and (select count(*) from public.balsas b
           where b.pasiulymas_id = p.id and b.reiksme = 'uz'
             and b.naudotojas_id in (select public.balsuotojai(p_kelione_id))) = v_daugiausia;
    perform public.priimti_varianta(v_lyderis);
  end if;
  -- A6: lygiosios – sprendžia organizatorius (pasirinkti_lygiuju_varianta)
end;
$$;

-- Vienas pasiūlymas: vietai – „už“ > pusė balsų ⇒ priimtas ir į dienų planą,
-- kitaip atmestas (pvz., 3:1 – priimtas, 2:2 – atmestas).
-- Krypčiai ir datoms – visa to tipo apklausa.
create function public.perskaiciuoti_pasiulyma(p_pasiulymas_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_p public.pasiulymas;
  v_balsuotoju integer;
  v_uz integer;
  v_pries integer;
begin
  select * into v_p from public.pasiulymas where id = p_pasiulymas_id;
  if v_p.id is null or v_p.busena <> 'balsuojama' then
    return;
  end if;
  if (select busena from public.kelione where id = v_p.kelione_id) <> 'planuojama' then
    return;
  end if;

  if v_p.tipas <> 'vieta' then
    perform public.perskaiciuoti_apklausa(v_p.kelione_id, v_p.tipas);
    return;
  end if;

  select count(*) into v_balsuotoju from public.balsuotojai(v_p.kelione_id);
  select
    count(*) filter (where reiksme = 'uz'),
    count(*) filter (where reiksme = 'pries')
  into v_uz, v_pries
  from public.balsas
  where pasiulymas_id = v_p.id
    and naudotojas_id in (select public.balsuotojai(v_p.kelione_id));

  if v_balsuotoju = 0 or v_uz + v_pries < v_balsuotoju then
    return; -- A2: dar balsavo ne visi
  end if;

  if v_uz > (v_uz + v_pries) / 2.0 then
    -- A3: priimti ir įrašyti nurodytos dienos gale
    update public.pasiulymas set busena = 'priimtas' where id = v_p.id;
    insert into public.dienu_plano_irasas (kelione_id, pasiulymas_id, diena, eiles_nr, vieta)
    values (
      v_p.kelione_id, v_p.id, v_p.diena,
      coalesce((select max(eiles_nr) from public.dienu_plano_irasas
                where kelione_id = v_p.kelione_id and diena = v_p.diena), 0) + 1,
      v_p.reiksme
    )
    on conflict (pasiulymas_id) do nothing;
  else
    -- A4: atmesti
    update public.pasiulymas set busena = 'atmestas' where id = v_p.id;
  end if;
end;
$$;

-- Visa kelionė: perskaičiuojama pasikeitus balsuotojų skaičiui
-- (prisijungė, pašalintas, užblokuotas ar ištrintas narys – taisyklė 12).
create function public.perskaiciuoti_kelione(p_kelione_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if (select busena from public.kelione where id = p_kelione_id) is distinct from 'planuojama' then
    return;
  end if;
  for v_id in
    select id from public.pasiulymas
    where kelione_id = p_kelione_id and tipas = 'vieta' and busena = 'balsuojama'
    order by sukurta
  loop
    perform public.perskaiciuoti_pasiulyma(v_id);
  end loop;
  perform public.perskaiciuoti_apklausa(p_kelione_id, 'kryptis');
  perform public.perskaiciuoti_apklausa(p_kelione_id, 'datos');
end;
$$;

-- Balsavimas. Vienas balsas, pakeisti negalima (PK pasiulymas_id + naudotojas_id).
-- Krypčiai ir datoms – tik „už“ ir tik už vieną to tipo variantą.
-- Grąžina pasiūlymo būseną po balso.
create function public.balsuoti(p_pasiulymas_id uuid, p_reiksme text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_naudotojas uuid := public.reikalauti_prisijungimo();
  v_p public.pasiulymas;
begin
  select * into v_p from public.pasiulymas where id = p_pasiulymas_id;
  if v_p.id is null or not public.yra_narys(v_p.kelione_id) then
    raise exception 'Pasiūlymas nerastas.' using errcode = 'P0002', hint = 'pasiulymas_nerastas';
  end if;

  -- vienu metu toje pačioje kelionėje skaičiuojamas tik vienas balsas
  perform public.uzrakinti_planuojama_kelione(v_p.kelione_id);
  select * into v_p from public.pasiulymas where id = p_pasiulymas_id;

  if v_p.busena <> 'balsuojama' then
    raise exception 'Balsavimas jau baigtas.' using errcode = '22023', hint = 'balsavimas_baigtas';
  end if;
  if p_reiksme not in ('uz', 'pries') or (v_p.tipas <> 'vieta' and p_reiksme <> 'uz') then
    raise exception 'Netinkamas balsas.' using errcode = '22023', hint = 'netinkamas_balsas';
  end if;

  if v_p.tipas <> 'vieta' and exists (
    select 1 from public.balsas b
    join public.pasiulymas p on p.id = b.pasiulymas_id
    where b.naudotojas_id = v_naudotojas and p.kelione_id = v_p.kelione_id
      and p.tipas = v_p.tipas and p.busena = 'balsuojama'
  ) then
    raise exception 'Jūs jau balsavote šioje apklausoje.' using errcode = '23505', hint = 'jau_balsavote';
  end if;

  begin
    insert into public.balsas (pasiulymas_id, naudotojas_id, reiksme)
    values (v_p.id, v_naudotojas, p_reiksme);
  exception when unique_violation then
    raise exception 'Jūs jau balsavote.' using errcode = '23505', hint = 'jau_balsavote';
  end;

  perform public.perskaiciuoti_pasiulyma(v_p.id);

  return (select busena from public.pasiulymas where id = v_p.id);
end;
$$;

-- Lygiosios (A6): organizatorius pasirenka vieną iš daugiausia balsų surinkusių variantų.
create function public.pasirinkti_lygiuju_varianta(p_pasiulymas_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_p public.pasiulymas;
  v_balsuotoju integer;
  v_balsavo integer;
  v_daugiausia integer;
  v_lyderiu integer;
  v_jo_balsu integer;
begin
  perform public.reikalauti_prisijungimo();
  select * into v_p from public.pasiulymas where id = p_pasiulymas_id;
  if v_p.id is null or not public.yra_narys(v_p.kelione_id) then
    raise exception 'Pasiūlymas nerastas.' using errcode = 'P0002', hint = 'pasiulymas_nerastas';
  end if;
  if not public.yra_organizatorius(v_p.kelione_id) then
    raise exception 'Lygiąsias sprendžia tik organizatorius.'
      using errcode = '42501', hint = 'ne_organizatorius';
  end if;
  perform public.uzrakinti_planuojama_kelione(v_p.kelione_id);

  if v_p.tipas = 'vieta' or v_p.busena <> 'balsuojama' then
    raise exception 'Šiam pasiūlymui lygiųjų nėra.' using errcode = '22023', hint = 'ne_lygiosios';
  end if;

  select count(*) into v_balsuotoju from public.balsuotojai(v_p.kelione_id);
  select count(distinct b.naudotojas_id) into v_balsavo
  from public.balsas b join public.pasiulymas p on p.id = b.pasiulymas_id
  where p.kelione_id = v_p.kelione_id and p.tipas = v_p.tipas and p.busena = 'balsuojama'
    and b.naudotojas_id in (select public.balsuotojai(v_p.kelione_id));

  with rezultatai as (
    select p.id, count(b.naudotojas_id) as balsu
    from public.pasiulymas p
    left join public.balsas b
      on b.pasiulymas_id = p.id
      and b.naudotojas_id in (select public.balsuotojai(v_p.kelione_id))
    where p.kelione_id = v_p.kelione_id and p.tipas = v_p.tipas and p.busena = 'balsuojama'
    group by p.id
  )
  select
    (select max(balsu) from rezultatai),
    (select count(*) from rezultatai where balsu = (select max(balsu) from rezultatai)),
    (select balsu from rezultatai where id = v_p.id)
  into v_daugiausia, v_lyderiu, v_jo_balsu;

  if v_balsavo < v_balsuotoju or v_lyderiu < 2 or v_jo_balsu <> v_daugiausia then
    raise exception 'Šiam pasiūlymui lygiųjų nėra.' using errcode = '22023', hint = 'ne_lygiosios';
  end if;

  perform public.priimti_varianta(v_p.id);
end;
$$;

-- Krypties ar datų siūlyti nebegalima, kai jos jau išrinktos (taisyklė 9).
create function public.tikrinti_pasiulymo_tipa()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_k public.kelione;
begin
  select * into v_k from public.kelione where id = new.kelione_id;
  if new.tipas = 'kryptis' and v_k.kryptis is not null then
    raise exception 'Kryptis jau išrinkta.' using errcode = '22023', hint = 'kryptis_isrinkta';
  end if;
  if new.tipas = 'datos' and v_k.pradzios_data is not null then
    raise exception 'Datos jau išrinktos.' using errcode = '22023', hint = 'datos_isrinktos';
  end if;
  return new;
end;
$$;

create trigger tikrinti_pasiulymo_tipa before insert on public.pasiulymas
  for each row execute function public.tikrinti_pasiulymo_tipa();

-- Autorius „ištrynė“ krypties ar datų variantą – apklausą reikia perskaičiuoti.
create function public.po_pasiulymo_istrynimo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.tipas <> 'vieta' then
    perform public.perskaiciuoti_apklausa(new.kelione_id, new.tipas);
  end if;
  return null;
end;
$$;

create trigger po_pasiulymo_istrynimo after update of busena on public.pasiulymas
  for each row
  when (new.busena = 'istrintas' and old.busena <> 'istrintas')
  execute function public.po_pasiulymo_istrynimo();

-- Pasikeitė narių sudėtis – perskaičiuoti kelionės balsavimus.
create function public.po_narystes_pakeitimo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.perskaiciuoti_kelione(new.kelione_id);
  return null;
end;
$$;

create trigger po_narystes_pakeitimo after insert or update of busena on public.naryste
  for each row execute function public.po_narystes_pakeitimo();

-- Paskyra užblokuota ar ištrinta (arba atblokuota) – perskaičiuoti visas jo keliones.
create function public.po_paskyros_busenos()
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
  loop
    perform public.perskaiciuoti_kelione(v_kelione);
  end loop;
  return null;
end;
$$;

create trigger po_paskyros_busenos after update of busena on public.naudotojas
  for each row
  when (old.busena is distinct from new.busena)
  execute function public.po_paskyros_busenos();

-- ---------------------------------------------------------------------
-- Dienų planas
-- ---------------------------------------------------------------------

-- Organizatorius nustato dienos veiklų tvarką (tempimas). p_irasai – įrašai
-- nauja tvarka; jie perkeliami į p_diena. Kiti tos dienos įrašai lieka gale.
create function public.perrikiuoti_plana(p_kelione_id uuid, p_diena integer, p_irasai uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.reikalauti_prisijungimo();
  if not public.yra_organizatorius(p_kelione_id) then
    raise exception 'Dienų planą tvarko tik organizatorius.'
      using errcode = '42501', hint = 'ne_organizatorius';
  end if;
  perform public.uzrakinti_planuojama_kelione(p_kelione_id);

  if p_diena is null or p_diena < 1 then
    raise exception 'Netinkama diena.' using errcode = '22023', hint = 'netinkama_diena';
  end if;
  if exists (
    select 1 from unnest(p_irasai) as x(id)
    where not exists (
      select 1 from public.dienu_plano_irasas d where d.id = x.id and d.kelione_id = p_kelione_id
    )
  ) then
    raise exception 'Plano įrašas nerastas.' using errcode = 'P0002', hint = 'iraso_nera';
  end if;

  -- 1) nurodyti įrašai gauna numerius 1, 2, 3, …
  update public.dienu_plano_irasas d
  set diena = p_diena, eiles_nr = x.nr
  from unnest(p_irasai) with ordinality as x(id, nr)
  where d.id = x.id;

  -- 2) kiti tos dienos įrašai – po jų, išlaikant buvusią tvarką
  with kiti as (
    select id, row_number() over (order by eiles_nr, id) as nr
    from public.dienu_plano_irasas
    where kelione_id = p_kelione_id and diena = p_diena and id <> all (p_irasai)
  )
  update public.dienu_plano_irasas d
  set eiles_nr = coalesce(array_length(p_irasai, 1), 0) + kiti.nr
  from kiti
  where d.id = kiti.id;
end;
$$;

-- ---------------------------------------------------------------------
-- Išlaidos (verslo taisyklė 14, N6.2)
-- ---------------------------------------------------------------------

-- Nauja išlaida arba esamos keitimas (tik ją įvedęs narys):
--   p_islaida_id = NULL – nauja išlaida su nauju id;
--   p_islaida_id, kurio dar nėra – nauja išlaida su TUO id. Forma id sugeneruoja vieną
--     kartą, todėl antras „Išsaugoti“ paspaudimas tik perrašo tą pačią išlaidą tomis pačiomis
--     reikšmėmis – dublikatas nesukuriamas (N11.4, TA52);
--   p_islaida_id, kuris jau yra – tos išlaidos keitimas.
-- Suma dalijama LYGIAI tarp p_dalyviai, skaičiuojant centais:
--   dalis = floor(centai / n), o likę centai po 1 atiduodami pirmiesiems
--   nariams pagal narystės prisijungimo datą, tada pagal id.
--   Pvz., 100,00 € / 3 = 33,34 + 33,33 + 33,33 (TA30).
-- Ta pati taisyklė – lib/islaidos.ts (formoje dalys rodomos iš karto).
create function public.issaugoti_islaida(
  p_islaida_id uuid,
  p_kelione_id uuid,
  p_mokejo_id uuid,
  p_suma numeric,
  p_aprasymas text,
  p_data date,
  p_dalyviai uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_naudotojas uuid := public.reikalauti_prisijungimo();
  v_sena public.islaida;
  v_id uuid;
  v_dalyviai uuid[];
  v_centai bigint;
  v_n integer;
begin
  if not public.yra_narys(p_kelione_id) then
    raise exception 'Kelionė nerasta.' using errcode = 'P0002', hint = 'kelione_nerasta';
  end if;
  perform public.uzrakinti_planuojama_kelione(p_kelione_id);

  if p_islaida_id is not null then
    select * into v_sena from public.islaida where id = p_islaida_id for update;
    if v_sena.id is not null and v_sena.kelione_id <> p_kelione_id then
      raise exception 'Išlaida nerasta.' using errcode = 'P0002', hint = 'islaida_nerasta';
    end if;
    if v_sena.id is not null and v_sena.ivede_id <> v_naudotojas then
      raise exception 'Keisti galima tik savo įvestas išlaidas.'
        using errcode = '42501', hint = 'ne_jusu_islaida';
    end if;
  end if;

  if p_suma is null or p_suma <= 0 or p_suma <> round(p_suma, 2) or p_suma >= 100000000 then
    raise exception 'Įveskite sumą, didesnę už 0.' using errcode = '23514', hint = 'netinkama_suma';
  end if;
  if p_aprasymas is null or trim(p_aprasymas) = '' then
    raise exception 'Įveskite aprašymą.' using errcode = '23514', hint = 'nera_aprasymo';
  end if;

  -- Mokėtojas ir dalyviai – aktyvūs nariai. Keičiant senos išlaidos
  -- mokėtojas ir dalyviai leidžiami, net jei vėliau buvo pašalinti.
  if not exists (
    select 1 from public.naryste
    where kelione_id = p_kelione_id and naudotojas_id = p_mokejo_id
      and (busena = 'aktyvi' or p_mokejo_id = v_sena.mokejo_id)
  ) then
    raise exception 'Mokėtojas turi būti kelionės narys.' using errcode = '23514', hint = 'netinkamas_moketojas';
  end if;

  select array_agg(distinct x) into v_dalyviai from unnest(p_dalyviai) as x where x is not null;
  v_n := coalesce(array_length(v_dalyviai, 1), 0);
  if v_n = 0 then
    raise exception 'Pasirinkite bent vieną narį.' using errcode = '23514', hint = 'nera_dalyviu';
  end if;
  if (
    select count(*) from public.naryste n
    where n.kelione_id = p_kelione_id and n.naudotojas_id = any (v_dalyviai)
      and (n.busena = 'aktyvi' or exists (
        select 1 from public.islaidos_dalis d
        where d.islaida_id = v_sena.id and d.naudotojas_id = n.naudotojas_id))
  ) <> v_n then
    raise exception 'Dalytis galima tik su kelionės nariais.' using errcode = '23514', hint = 'netinkami_dalyviai';
  end if;

  if v_sena.id is null then
    insert into public.islaida (id, kelione_id, mokejo_id, ivede_id, suma, aprasymas, data)
    values (coalesce(p_islaida_id, gen_random_uuid()), p_kelione_id, p_mokejo_id, v_naudotojas,
            p_suma, trim(p_aprasymas), coalesce(p_data, current_date))
    on conflict (id) do nothing
    returning id into v_id;
    -- Tą pačią akimirką tą pačią išlaidą jau įrašė kita (dviguba) užklausa – ji įrašė ir dalis
    if v_id is null then
      return p_islaida_id;
    end if;
  else
    v_id := v_sena.id;
    update public.islaida
    set mokejo_id = p_mokejo_id, suma = p_suma, aprasymas = trim(p_aprasymas),
        data = coalesce(p_data, v_sena.data)
    where id = v_id;
    delete from public.islaidos_dalis where islaida_id = v_id;
  end if;

  -- dalijimas centais
  v_centai := (p_suma * 100)::bigint;
  insert into public.islaidos_dalis (islaida_id, naudotojas_id, suma)
  select
    v_id,
    eile.naudotojas_id,
    ((v_centai / v_n) + case when eile.nr <= v_centai % v_n then 1 else 0 end) / 100.0
  from (
    select n.naudotojas_id,
           row_number() over (order by n.prisijungimo_data, n.naudotojas_id) as nr
    from public.naryste n
    where n.kelione_id = p_kelione_id and n.naudotojas_id = any (v_dalyviai)
  ) eile;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- Atsiskaitymai (verslo taisyklė 16, būsenų diagrama 06)
-- ---------------------------------------------------------------------

-- Skolininkas pažymi, kad grąžino (galima dalis). DB riba: suma negali viršyti
-- nei jo likusios skolos, nei gavėjui likusios grąžinti sumos (atėmus
-- laukiančius atsiskaitymus). Tikslesnę ribą pagal siūlomą pervedimą
-- (lib/skolos.ts) dar tikrina serverio veiksmas.
create function public.pazymeti_atsiskaityma(p_kelione_id uuid, p_gavejas_id uuid, p_suma numeric)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_naudotojas uuid := public.reikalauti_prisijungimo();
  v_mano_likusi_skola numeric;
  v_gavejui_liko numeric;
  v_id uuid;
begin
  if not public.yra_narys(p_kelione_id) then
    raise exception 'Kelionė nerasta.' using errcode = 'P0002', hint = 'kelione_nerasta';
  end if;
  perform public.uzrakinti_planuojama_kelione(p_kelione_id);

  if p_gavejas_id = v_naudotojas or not exists (
    select 1 from public.naryste where kelione_id = p_kelione_id and naudotojas_id = p_gavejas_id
  ) then
    raise exception 'Netinkamas gavėjas.' using errcode = '23514', hint = 'netinkamas_gavejas';
  end if;
  if p_suma is null or p_suma <= 0 or p_suma <> round(p_suma, 2) then
    raise exception 'Įveskite sumą, didesnę už 0.' using errcode = '23514', hint = 'netinkama_suma';
  end if;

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

  insert into public.atsiskaitymas (kelione_id, moketojas_id, gavejas_id, suma)
  values (p_kelione_id, v_naudotojas, p_gavejas_id, p_suma)
  returning id into v_id;
  return v_id;
end;
$$;

-- Patvirtinti arba atmesti gali TIK gavėjas (TA36), tik laukiantį atsiskaitymą.
create function public.atsakyti_i_atsiskaityma(p_atsiskaitymas_id uuid, p_patvirtinti boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_naudotojas uuid := public.reikalauti_prisijungimo();
  v_a public.atsiskaitymas;
begin
  select * into v_a from public.atsiskaitymas where id = p_atsiskaitymas_id;
  if v_a.id is null or not public.yra_narys(v_a.kelione_id) then
    raise exception 'Atsiskaitymas nerastas.' using errcode = 'P0002', hint = 'atsiskaitymas_nerastas';
  end if;
  if v_a.gavejas_id <> v_naudotojas then
    raise exception 'Patvirtinti ar atmesti gali tik pinigų gavėjas.'
      using errcode = '42501', hint = 'ne_gavejas';
  end if;
  perform public.uzrakinti_planuojama_kelione(v_a.kelione_id);

  select * into v_a from public.atsiskaitymas where id = p_atsiskaitymas_id for update;
  if v_a.busena <> 'laukia' then
    raise exception 'Į šį atsiskaitymą jau atsakyta.' using errcode = '22023', hint = 'jau_atsakyta';
  end if;

  update public.atsiskaitymas
  set busena = case when p_patvirtinti then 'patvirtintas' else 'atmestas' end
  where id = v_a.id;
end;
$$;

-- ---------------------------------------------------------------------
-- Nariai ir kelionės užbaigimas
-- ---------------------------------------------------------------------

-- Organizatorius pašalina narį (taisyklė 8). Pašalinti galima tik visiškai
-- atsiskaičiusį narį: balansas = 0 ir nėra laukiančių atsiskaitymų, kuriuose
-- jis mokėtojas ar gavėjas. Kitaip pašalintas narys liktų su skola ar su
-- pinigais, kurių nebegalėtų patvirtinti (jis kelionės nebemato).
-- Pašalintas narys kelionės nebemato, jo įrašai lieka.
create function public.pasalinti_nari(p_kelione_id uuid, p_naudotojas_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_naudotojas uuid := public.reikalauti_prisijungimo();
begin
  if not public.yra_organizatorius(p_kelione_id) then
    raise exception 'Narius šalina tik organizatorius.' using errcode = '42501', hint = 'ne_organizatorius';
  end if;
  perform public.uzrakinti_planuojama_kelione(p_kelione_id);

  if p_naudotojas_id = v_naudotojas then
    raise exception 'Organizatorius negali pašalinti savęs.' using errcode = '22023', hint = 'negalima_saves';
  end if;
  if not exists (
    select 1 from public.naryste
    where kelione_id = p_kelione_id and naudotojas_id = p_naudotojas_id and busena = 'aktyvi'
  ) then
    raise exception 'Narys nerastas.' using errcode = 'P0002', hint = 'narys_nerastas';
  end if;
  if public.nario_balansas(p_kelione_id, p_naudotojas_id) <> 0 or exists (
    select 1 from public.atsiskaitymas
    where kelione_id = p_kelione_id and busena = 'laukia'
      and (moketojas_id = p_naudotojas_id or gavejas_id = p_naudotojas_id)
  ) then
    raise exception 'Narys dar neatsiskaitęs – pašalinti negalima.'
      using errcode = '22023', hint = 'narys_neatsiskaites';
  end if;

  update public.naryste set busena = 'pasalintas'
  where kelione_id = p_kelione_id and naudotojas_id = p_naudotojas_id;
end;
$$;

-- Organizatorius užbaigia kelionę – po to viskas tik peržiūrai (taisyklė 6).
-- Perspėjimą dėl nenulinių balansų rodo sąsaja prieš kviečiant šią funkciją.
create function public.uzbaigti_kelione(p_kelione_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.reikalauti_prisijungimo();
  if not public.yra_organizatorius(p_kelione_id) then
    raise exception 'Kelionę užbaigia tik organizatorius.' using errcode = '42501', hint = 'ne_organizatorius';
  end if;
  perform public.uzrakinti_planuojama_kelione(p_kelione_id);

  update public.kelione set busena = 'uzbaigta', uzbaigimo_data = now() where id = p_kelione_id;
end;
$$;

-- ---------------------------------------------------------------------
-- Funkcijų teisės. Pagal nutylėjimą funkcijas gali kviesti visi, todėl
-- teises atimame ir leidžiame tik tas, kurias kviečia sąsaja.
-- Vidinės (perskaiciuoti_*, priimti_varianta, trigerių) – tik duomenų bazei.
-- ---------------------------------------------------------------------
revoke execute on all functions in schema public from public, anon, authenticated;

-- naudojamos RLS politikose ir CHECK apribojime
grant execute on function public.yra_narys(uuid) to authenticated;
grant execute on function public.yra_organizatorius(uuid) to authenticated;
grant execute on function public.yra_administratorius() to authenticated;
grant execute on function public.mato_naudotoja(uuid) to authenticated;
grant execute on function public.datu_intervalas_teisingas(text) to authenticated;

-- kviečiamos per supabase.rpc()
grant execute on function public.kvietimo_informacija(text) to anon, authenticated;
grant execute on function public.pazymeti_prisijungima() to authenticated;
grant execute on function public.sukurti_kelione(text, text, date, date) to authenticated;
grant execute on function public.prisijungti_pagal_kvietima(text) to authenticated;
grant execute on function public.balsuoti(uuid, text) to authenticated;
grant execute on function public.pasirinkti_lygiuju_varianta(uuid) to authenticated;
grant execute on function public.perrikiuoti_plana(uuid, integer, uuid[]) to authenticated;
grant execute on function public.issaugoti_islaida(uuid, uuid, uuid, numeric, text, date, uuid[]) to authenticated;
grant execute on function public.pazymeti_atsiskaityma(uuid, uuid, numeric) to authenticated;
grant execute on function public.atsakyti_i_atsiskaityma(uuid, boolean) to authenticated;
grant execute on function public.pasalinti_nari(uuid, uuid) to authenticated;
grant execute on function public.uzbaigti_kelione(uuid) to authenticated;

-- Auth tarnyba (supabase_auth_admin) kuria naudotojus – jai reikia teisės į trigerio funkciją.
grant execute on function public.sukurti_naudotoja() to supabase_auth_admin;

-- Naujos funkcijos ateityje irgi nebus viešos be aiškaus GRANT.
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Realaus laiko atnaujinimai (Supabase Realtime): pakeitimai siunčiami
-- naršyklėms, kurios tas eilutes gali matyti pagal RLS.
-- „replica identity full“ – kad ištrynimo įvykis turėtų kelione_id.
-- ---------------------------------------------------------------------
alter table public.islaida replica identity full;
alter table public.islaidos_dalis replica identity full;
alter table public.dienu_plano_irasas replica identity full;
alter table public.rezervacijos_nuoroda replica identity full;

alter publication supabase_realtime add table
  public.kelione,
  public.naryste,
  public.rezervacijos_nuoroda,
  public.pasiulymas,
  public.balsas,
  public.dienu_plano_irasas,
  public.islaida,
  public.islaidos_dalis,
  public.atsiskaitymas,
  public.pokalbio_zinute;
