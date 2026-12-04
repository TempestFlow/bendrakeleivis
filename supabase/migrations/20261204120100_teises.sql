-- =====================================================================
-- Bendrakeleivis – 2 migracija: teisės (N12.3, N12.4)
-- Teisės tikrinamos trimis lygiais: sąsaja → serverio veiksmas → ši duomenų bazė.
-- Čia – trečias lygis:
--   1) eilučių lygio saugumas (RLS): kokias eilutes naudotojas mato ir keičia;
--   2) stulpelių teisės (GRANT): kuriuos stulpelius galima rašyti tiesiogiai
--      (pvz., niekas negali pats sau nustatyti pasiūlymo būsenos „priimtas“);
--   3) sudėtingi veiksmai – tik per funkcijas (3 migracija), kurios teises
--      tikrina pačios pagal auth.uid().
-- Administratorius kelionių duomenų nemato, nes jis nėra jokios kelionės narys.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Pagalbinės funkcijos politikoms.
-- „security definer“ – vykdomos savininko teisėmis, todėl gali skaityti
-- narystes neužsisukdamos į tų pačių lentelių RLS politikas.
-- „set search_path = ''“ – apsauga nuo suklastotų objektų kitose schemose.
-- ---------------------------------------------------------------------

-- Ar prisijungęs naudotojas yra aktyvus kelionės narys su aktyvia paskyra.
create function public.yra_narys(p_kelione_id uuid)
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
  );
$$;

-- Ar prisijungęs naudotojas yra šios kelionės organizatorius.
create function public.yra_organizatorius(p_kelione_id uuid)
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
  );
$$;

-- Ar prisijungęs naudotojas yra sistemos administratorius.
create function public.yra_administratorius()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.naudotojas
    where id = auth.uid() and sistemos_role = 'administratorius' and busena = 'aktyvi'
  );
$$;

-- Ar prisijungęs naudotojas gali matyti kito naudotojo vardą: taip, jei jie
-- turi bendrą kelionę, kurioje prisijungęs naudotojas yra aktyvus narys
-- (kito narystė gali būti ir „pasalintas“ – jo išlaidos lieka sąraše).
create function public.mato_naudotoja(p_naudotojas_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.naryste kito
    where kito.naudotojas_id = p_naudotojas_id
      and public.yra_narys(kito.kelione_id)
  );
$$;

-- ---------------------------------------------------------------------
-- Užbaigta kelionė – tik peržiūrai (verslo taisyklė 6).
-- Trigeris prieš kiekvieną įterpimą, keitimą ir trynimą kelionės vaikų
-- lentelėse patikrina kelionės būseną. Išimtys:
--   * service_role (demonstraciniai duomenys ir testų paruošimas);
--   * kelionės eilutės nebėra (kaskadinis trynimas, kai trinama visa kelionė).
-- ---------------------------------------------------------------------
create function public.tikrinti_neuzbaigta()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_eilute jsonb;
  v_kelione_id uuid;
  v_busena text;
begin
  if coalesce(auth.jwt() ->> 'role', '') = 'service_role' then
    return coalesce(new, old);
  end if;

  if tg_op = 'DELETE' then
    v_eilute := to_jsonb(old);
  else
    v_eilute := to_jsonb(new);
  end if;

  -- kelionę randame pagal lentelės stulpelius
  if v_eilute ? 'kelione_id' then
    v_kelione_id := (v_eilute ->> 'kelione_id')::uuid;
  elsif v_eilute ? 'pasiulymas_id' then
    select kelione_id into v_kelione_id
    from public.pasiulymas where id = (v_eilute ->> 'pasiulymas_id')::uuid;
  elsif v_eilute ? 'islaida_id' then
    select kelione_id into v_kelione_id
    from public.islaida where id = (v_eilute ->> 'islaida_id')::uuid;
  end if;

  select busena into v_busena from public.kelione where id = v_kelione_id;

  if v_busena = 'uzbaigta' then
    raise exception 'Kelionė užbaigta – keisti nieko negalima.'
      using errcode = '42501', hint = 'kelione_uzbaigta';
  end if;

  return coalesce(new, old);
end;
$$;

create trigger tikrinti_neuzbaigta before insert or update or delete on public.rezervacijos_nuoroda
  for each row execute function public.tikrinti_neuzbaigta();
create trigger tikrinti_neuzbaigta before insert or update or delete on public.naryste
  for each row execute function public.tikrinti_neuzbaigta();
create trigger tikrinti_neuzbaigta before insert or update or delete on public.kvietimas
  for each row execute function public.tikrinti_neuzbaigta();
create trigger tikrinti_neuzbaigta before insert or update or delete on public.pasiulymas
  for each row execute function public.tikrinti_neuzbaigta();
create trigger tikrinti_neuzbaigta before insert or update or delete on public.balsas
  for each row execute function public.tikrinti_neuzbaigta();
create trigger tikrinti_neuzbaigta before insert or update or delete on public.dienu_plano_irasas
  for each row execute function public.tikrinti_neuzbaigta();
create trigger tikrinti_neuzbaigta before insert or update or delete on public.islaida
  for each row execute function public.tikrinti_neuzbaigta();
create trigger tikrinti_neuzbaigta before insert or update or delete on public.islaidos_dalis
  for each row execute function public.tikrinti_neuzbaigta();
create trigger tikrinti_neuzbaigta before insert or update or delete on public.atsiskaitymas
  for each row execute function public.tikrinti_neuzbaigta();
create trigger tikrinti_neuzbaigta before insert or update or delete on public.pokalbio_zinute
  for each row execute function public.tikrinti_neuzbaigta();

-- ---------------------------------------------------------------------
-- RLS įjungta VISOSE lentelėse. Be politikos eilutė nematoma ir nekeičiama.
-- ---------------------------------------------------------------------
alter table public.naudotojas enable row level security;
alter table public.kelione enable row level security;
alter table public.rezervacijos_nuoroda enable row level security;
alter table public.naryste enable row level security;
alter table public.kvietimas enable row level security;
alter table public.pasiulymas enable row level security;
alter table public.balsas enable row level security;
alter table public.dienu_plano_irasas enable row level security;
alter table public.islaida enable row level security;
alter table public.islaidos_dalis enable row level security;
alter table public.atsiskaitymas enable row level security;
alter table public.pokalbio_zinute enable row level security;

-- ---------------------------------------------------------------------
-- Stulpelių teisės. Pirma viską atimame, tada leidžiame tik tai, ko reikia.
-- Neprisijungęs lankytojas (anon) lentelių tiesiogiai nemato visai.
-- ---------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;

grant select on all tables in schema public to authenticated;

grant update (vardas) on public.naudotojas to authenticated;
grant insert (kelione_id, kodas, el_pastas), delete on public.kvietimas to authenticated;
grant insert (kelione_id, pavadinimas, nuoroda), delete on public.rezervacijos_nuoroda to authenticated;
grant insert (kelione_id, tipas, reiksme, komentaras, platuma, ilguma, diena) on public.pasiulymas to authenticated;
grant update (reiksme, komentaras, platuma, ilguma, diena, busena) on public.pasiulymas to authenticated;
grant update (diena, eiles_nr, laikas), delete on public.dienu_plano_irasas to authenticated;
grant delete on public.islaida to authenticated;
-- id – iš formos: pakartotinai išsiuntus tą pačią žinutę antra nesukuriama (N11.4)
grant insert (id, kelione_id, tekstas) on public.pokalbio_zinute to authenticated;
grant update (busena) on public.pokalbio_zinute to authenticated;

-- ---------------------------------------------------------------------
-- Politikos
-- ---------------------------------------------------------------------

-- Naudotojas: save, bendrų kelionių narius; administratorius – visus.
create policy naudotojas_skaityti on public.naudotojas for select to authenticated
  using (id = auth.uid() or public.yra_administratorius() or public.mato_naudotoja(id));
-- Keisti galima tik savo vardą (stulpelių teisė).
create policy naudotojas_keisti_save on public.naudotojas for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Kelionė ir narystės: mato tik aktyvūs nariai. Kuriama ir keičiama per funkcijas.
create policy kelione_skaityti on public.kelione for select to authenticated
  using (public.yra_narys(id));
create policy naryste_skaityti on public.naryste for select to authenticated
  using (public.yra_narys(kelione_id));

-- Kvietimai – tik organizatoriui.
create policy kvietimas_skaityti on public.kvietimas for select to authenticated
  using (public.yra_organizatorius(kelione_id));
create policy kvietimas_kurti on public.kvietimas for insert to authenticated
  with check (public.yra_organizatorius(kelione_id));
create policy kvietimas_trinti on public.kvietimas for delete to authenticated
  using (public.yra_organizatorius(kelione_id));

-- Rezervacijų nuorodos (P5): mato visi nariai, prideda ir šalina organizatorius.
create policy rezervacija_skaityti on public.rezervacijos_nuoroda for select to authenticated
  using (public.yra_narys(kelione_id));
create policy rezervacija_kurti on public.rezervacijos_nuoroda for insert to authenticated
  with check (public.yra_organizatorius(kelione_id));
create policy rezervacija_trinti on public.rezervacijos_nuoroda for delete to authenticated
  using (public.yra_organizatorius(kelione_id));

-- Pasiūlymai: siūlo bet kuris narys (autorius = jis pats, būsena – „balsuojama“).
create policy pasiulymas_skaityti on public.pasiulymas for select to authenticated
  using (public.yra_narys(kelione_id));
create policy pasiulymas_kurti on public.pasiulymas for insert to authenticated
  with check (
    public.yra_narys(kelione_id)
    and autorius_id = auth.uid()
    and busena = 'balsuojama'
  );
-- Keisti ar „ištrinti“ (būsena „istrintas“) gali tik autorius, kol balsuojama.
create policy pasiulymas_keisti on public.pasiulymas for update to authenticated
  using (autorius_id = auth.uid() and busena = 'balsuojama' and public.yra_narys(kelione_id))
  with check (autorius_id = auth.uid() and busena in ('balsuojama', 'istrintas'));

-- Balsai: mato nariai; įrašomi tik per funkciją balsuoti().
create policy balsas_skaityti on public.balsas for select to authenticated
  using (exists (
    select 1 from public.pasiulymas p
    where p.id = pasiulymas_id and public.yra_narys(p.kelione_id)
  ));

-- Dienų planas: mato nariai, tvarko organizatorius. Įrašai atsiranda priėmus pasiūlymą.
create policy planas_skaityti on public.dienu_plano_irasas for select to authenticated
  using (public.yra_narys(kelione_id));
create policy planas_keisti on public.dienu_plano_irasas for update to authenticated
  using (public.yra_organizatorius(kelione_id))
  with check (public.yra_organizatorius(kelione_id));
create policy planas_trinti on public.dienu_plano_irasas for delete to authenticated
  using (public.yra_organizatorius(kelione_id));

-- Išlaidos: mato nariai; kuriamos ir keičiamos per issaugoti_islaida(),
-- trinti gali tik įvedęs narys (dalys ištrinamos kartu – ON DELETE CASCADE).
create policy islaida_skaityti on public.islaida for select to authenticated
  using (public.yra_narys(kelione_id));
create policy islaida_trinti on public.islaida for delete to authenticated
  using (ivede_id = auth.uid() and public.yra_narys(kelione_id));
create policy islaidos_dalis_skaityti on public.islaidos_dalis for select to authenticated
  using (exists (
    select 1 from public.islaida i
    where i.id = islaida_id and public.yra_narys(i.kelione_id)
  ));

-- Atsiskaitymai: mato nariai; kuriami ir tvirtinami per funkcijas.
create policy atsiskaitymas_skaityti on public.atsiskaitymas for select to authenticated
  using (public.yra_narys(kelione_id));

-- Pokalbis: rašo nariai savo vardu; „ištrinti“ (būsena „istrinta“) – tik savo žinutę.
create policy zinute_skaityti on public.pokalbio_zinute for select to authenticated
  using (public.yra_narys(kelione_id));
create policy zinute_rasyti on public.pokalbio_zinute for insert to authenticated
  with check (public.yra_narys(kelione_id) and autorius_id = auth.uid() and busena = 'matoma');
create policy zinute_trinti on public.pokalbio_zinute for update to authenticated
  using (autorius_id = auth.uid() and busena = 'matoma' and public.yra_narys(kelione_id))
  with check (autorius_id = auth.uid() and busena = 'istrinta');
