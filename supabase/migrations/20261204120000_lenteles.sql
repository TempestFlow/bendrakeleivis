-- =====================================================================
-- Bendrakeleivis – 1 migracija: lentelės ir apribojimai
-- Pavadinimai tiksliai pagal D3 loginį modelį (docs/maketai/01_db_modelis.png).
-- Būsenos laikomos tekstu mažosiomis raidėmis be diakritikų, leidžiamas
-- reikšmes riboja CHECK. Lietuviškos etiketės – sąsajos kalbos faile.
-- =====================================================================

-- Pagalbinė funkcija datų pasiūlymui: ar tekstas yra teisingas intervalas
-- „YYYY-MM-DD/YYYY-MM-DD“, kurio pabaiga ne ankstesnė už pradžią.
-- (CHECK negali saugiai pats konvertuoti teksto į datą, todėl – funkcija.)
create function public.datu_intervalas_teisingas(reiksme text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
begin
  if reiksme !~ '^\d{4}-\d{2}-\d{2}/\d{4}-\d{2}-\d{2}$' then
    return false;
  end if;
  -- make_date (ne ::date), nes jos rezultatas nepriklauso nuo sesijos nustatymų
  return make_date(substr(reiksme, 12, 4)::int, substr(reiksme, 17, 2)::int, substr(reiksme, 20, 2)::int)
      >= make_date(substr(reiksme, 1, 4)::int, substr(reiksme, 6, 2)::int, substr(reiksme, 9, 2)::int);
exception
  when others then
    -- pvz., 2027-02-30 – tokios datos nėra
    return false;
end;
$$;

-- ---------------------------------------------------------------------
-- Naudotojas. id sutampa su auth.users.id, bet FK į auth.users NĖRA:
-- ištrynus paskyrą (P2) auth įrašas pašalinamas, o ši eilutė lieka
-- („Buvęs narys“), kad liktų jo išlaidos, balsai ir žinutės.
-- Slaptažodžio maiša (D3 „slaptazodzio_maisa“) – auth.users.encrypted_password.
-- ---------------------------------------------------------------------
create table public.naudotojas (
  id uuid primary key,
  vardas text not null check (char_length(vardas) between 1 and 100),
  el_pastas text unique check (el_pastas = lower(el_pastas)),
  sistemos_role text not null default 'naudotojas'
    check (sistemos_role in ('naudotojas', 'administratorius')),
  registracijos_data timestamptz not null default now(),
  paskutinis_prisijungimas timestamptz,
  busena text not null default 'aktyvi'
    check (busena in ('aktyvi', 'uzblokuota', 'istrinta')),
  blokavimo_data timestamptz,
  -- ištrintos paskyros el. paštas visada pašalinamas
  check (busena <> 'istrinta' or el_pastas is null)
);

-- ---------------------------------------------------------------------
-- Kelionė. Kryptis ir datos gali būti neišrinktos (NULL).
-- ---------------------------------------------------------------------
create table public.kelione (
  id uuid primary key default gen_random_uuid(),
  pavadinimas text not null check (char_length(trim(pavadinimas)) between 1 and 100),
  organizatorius_id uuid not null references public.naudotojas (id),
  kryptis text check (kryptis is null or char_length(trim(kryptis)) between 1 and 100),
  pradzios_data date,
  pabaigos_data date,
  busena text not null default 'planuojama' check (busena in ('planuojama', 'uzbaigta')),
  uzbaigimo_data timestamptz,
  -- datos nurodomos abi kartu arba nė vienos
  check ((pradzios_data is null) = (pabaigos_data is null)),
  check (pabaigos_data >= pradzios_data),
  check ((busena = 'uzbaigta') = (uzbaigimo_data is not null))
);

create table public.rezervacijos_nuoroda (
  id uuid primary key default gen_random_uuid(),
  kelione_id uuid not null references public.kelione (id) on delete cascade,
  pavadinimas text not null check (char_length(trim(pavadinimas)) between 1 and 200),
  nuoroda text not null check (nuoroda ~* '^https?://' and char_length(nuoroda) <= 2000)
);

create table public.naryste (
  kelione_id uuid not null references public.kelione (id) on delete cascade,
  naudotojas_id uuid not null references public.naudotojas (id),
  role text not null default 'dalyvis' check (role in ('organizatorius', 'dalyvis')),
  prisijungimo_data timestamptz not null default now(),
  busena text not null default 'aktyvi' check (busena in ('aktyvi', 'pasalintas')),
  primary key (kelione_id, naudotojas_id)
);

-- Kvietimo kodas – 16 atsitiktinių raidžių ir skaitmenų (N12.8).
create table public.kvietimas (
  id uuid primary key default gen_random_uuid(),
  kelione_id uuid not null references public.kelione (id) on delete cascade,
  kodas text not null unique check (kodas ~ '^[A-Za-z0-9]{16}$'),
  el_pastas text check (el_pastas is null or el_pastas = lower(el_pastas)),
  galiojimo_data timestamptz not null default (now() + interval '7 days')
);

-- ---------------------------------------------------------------------
-- Pasiūlymas: 'vieta' (vieta ar veikla), 'kryptis' (miestas), 'datos'
-- (intervalas YYYY-MM-DD/YYYY-MM-DD).
-- ---------------------------------------------------------------------
create table public.pasiulymas (
  id uuid primary key default gen_random_uuid(),
  kelione_id uuid not null references public.kelione (id) on delete cascade,
  autorius_id uuid not null default auth.uid() references public.naudotojas (id),
  tipas text not null check (tipas in ('vieta', 'kryptis', 'datos')),
  reiksme text not null check (char_length(trim(reiksme)) between 1 and 200),
  komentaras text check (komentaras is null or char_length(komentaras) <= 500),
  platuma double precision check (platuma between -90 and 90),
  ilguma double precision check (ilguma between -180 and 180),
  diena integer,
  busena text not null default 'balsuojama'
    check (busena in ('balsuojama', 'priimtas', 'atmestas', 'istrintas')),
  sukurta timestamptz not null default now(),
  -- vietai diena privaloma, kitiems tipams jos nėra
  -- (NULL reikšmė CHECK sąlygą „praleistų“, todėl `is not null` parašyta aiškiai)
  check ((tipas = 'vieta' and diena is not null and diena >= 1) or (tipas <> 'vieta' and diena is null)),
  -- koordinatės – tik vietai ir abi kartu
  check ((platuma is null) = (ilguma is null)),
  check (tipas = 'vieta' or platuma is null),
  check (tipas <> 'datos' or public.datu_intervalas_teisingas(reiksme))
);

-- Balsas: PK neleidžia tam pačiam nariui balsuoti du kartus (TA23).
create table public.balsas (
  pasiulymas_id uuid not null references public.pasiulymas (id) on delete cascade,
  naudotojas_id uuid not null references public.naudotojas (id),
  reiksme text not null check (reiksme in ('uz', 'pries')),
  primary key (pasiulymas_id, naudotojas_id)
);

create table public.dienu_plano_irasas (
  id uuid primary key default gen_random_uuid(),
  kelione_id uuid not null references public.kelione (id) on delete cascade,
  pasiulymas_id uuid not null unique references public.pasiulymas (id) on delete cascade,
  diena integer not null check (diena >= 1),
  eiles_nr integer not null check (eiles_nr >= 1),
  vieta text not null check (char_length(trim(vieta)) between 1 and 200),
  laikas time
);

-- ---------------------------------------------------------------------
-- Išlaidos. Sumos – numeric(10,2), dalys skaičiuojamos centais (N6.2).
-- ---------------------------------------------------------------------
create table public.islaida (
  id uuid primary key default gen_random_uuid(),
  kelione_id uuid not null references public.kelione (id) on delete cascade,
  mokejo_id uuid not null references public.naudotojas (id),
  ivede_id uuid not null default auth.uid() references public.naudotojas (id),
  suma numeric(10, 2) not null check (suma > 0),
  aprasymas text not null check (char_length(trim(aprasymas)) between 1 and 200),
  data date not null default current_date
);

create table public.islaidos_dalis (
  islaida_id uuid not null references public.islaida (id) on delete cascade,
  naudotojas_id uuid not null references public.naudotojas (id),
  suma numeric(10, 2) not null check (suma >= 0),
  primary key (islaida_id, naudotojas_id)
);

create table public.atsiskaitymas (
  id uuid primary key default gen_random_uuid(),
  kelione_id uuid not null references public.kelione (id) on delete cascade,
  moketojas_id uuid not null references public.naudotojas (id),
  gavejas_id uuid not null references public.naudotojas (id),
  suma numeric(10, 2) not null check (suma > 0),
  data timestamptz not null default now(),
  busena text not null default 'laukia' check (busena in ('laukia', 'patvirtintas', 'atmestas')),
  check (moketojas_id <> gavejas_id)
);

create table public.pokalbio_zinute (
  id uuid primary key default gen_random_uuid(),
  kelione_id uuid not null references public.kelione (id) on delete cascade,
  autorius_id uuid not null default auth.uid() references public.naudotojas (id),
  tekstas text not null check (char_length(tekstas) between 1 and 1000),
  issiusta timestamptz not null default now(),
  busena text not null default 'matoma' check (busena in ('matoma', 'istrinta'))
);

-- Indeksai užklausoms pagal kelionę ir naudotoją
create index on public.kelione (organizatorius_id);
create index on public.rezervacijos_nuoroda (kelione_id);
create index on public.naryste (naudotojas_id);
create index on public.kvietimas (kelione_id);
create index on public.pasiulymas (kelione_id);
create index on public.pasiulymas (sukurta);
create index on public.balsas (naudotojas_id);
create index on public.dienu_plano_irasas (kelione_id, diena, eiles_nr);
create index on public.islaida (kelione_id);
create index on public.islaidos_dalis (naudotojas_id);
create index on public.atsiskaitymas (kelione_id);
create index on public.pokalbio_zinute (kelione_id, issiusta);
