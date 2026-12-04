# Bendrakeleivis

Lietuviška internetinė sistema draugų grupei, kuri kartu planuoja kelionę: pasiūlymai ir balsavimas, dienų planas su žemėlapiu, bendros išlaidos ir skolų suvestinė, grupės pokalbis.

VILNIUS TECH, ISPK kompleksinis projektas, grupė PRIf-23/1 – 4 dalis (D4). Komanda: Evald German, Naglis Butkevičius, Pijus Zacharka, Romuald Chatkevič.

Specifikacija: [`CLAUDE.md`](CLAUDE.md), [`docs/reikalavimai.md`](docs/reikalavimai.md), [`docs/testavimo_atvejai.md`](docs/testavimo_atvejai.md), maketai [`docs/maketai/`](docs/maketai/).

## Technologijos

| Sritis | Kas naudojama |
|---|---|
| Programa | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, ESLint |
| Duomenų bazė ir prisijungimas | Supabase: PostgreSQL (ES regionas), Auth (el. paštas + slaptažodis, „Google“), Realtime, eilučių lygio saugumas (RLS) |
| Žemėlapis | Leaflet + OpenStreetMap, vietų paieška – Nominatim |
| Laiškai | nodemailer per SMTP (vietoje – Mailpit) |
| Testai | Vitest (vienetų ir API), Playwright (naršyklės), axe (prieinamumas) |
| Talpinimas | Vercel, kodas – GitHub |

## Paleidimas kompiuteryje

Reikia: **Node.js LTS** (≥ 24), **Git**, **Docker Desktop** (vietinei Supabase).

```bash
npm install
npx supabase start            # paleidžia vietinę Supabase (Docker)
cp .env.example .env.local    # ir įrašykite raktus, kuriuos parodo `npx supabase status`
npm run seed                  # demonstracinės paskyros ir duomenys
npm run dev                   # http://localhost:3000
```

Vietinės Supabase adresai: API `http://127.0.0.1:54321`, valdymo pultas `http://127.0.0.1:54323`, pašto dėžutė Mailpit `http://localhost:54324`.

## Komandos

| Komanda | Paskirtis |
|---|---|
| `npm run dev` | paleidžia sistemą kūrimo režimu (http://localhost:3000) |
| `npm run build` | sukompiliuoja gamybinę versiją |
| `npm run lint` | ESLint |
| `npm test` | vienetų testai (Vitest) |
| `npm run test:api` | API testai: RLS, apribojimai, priminimai (reikia veikiančios vietinės Supabase) – *nuo 2 etapo* |
| `npm run test:e2e` | naršyklės testai (Playwright; patys sukompiliuoja ir paleidžia sistemą prievade 3100) |
| `npm run seed` | demonstracinės paskyros ir duomenys (galima leisti kelis kartus – rezultatas tas pats) – *nuo 2 etapo* |
| `npm run screenshots` | ekrano nuotraukos į `docs/screenshots/` – *10 etape* |

Kiekvieno automatinio testo pavadinimas prasideda TA numeriu iš `docs/testavimo_atvejai.md` (pvz., `TA55 Suma eurais…`).

## Aplinkos kintamieji

Visi išvardyti [`.env.example`](.env.example). Slapti raktai laikomi tik `.env.local` (vietoje) ir Vercel nustatymuose (gamyboje) – į GitHub jie nepatenka (N12.7).

| Kintamasis | Paskirtis |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase adresas ir viešas raktas (naršyklei) |
| `SUPABASE_SECRET_KEY` | slaptas serverio raktas (apeina RLS – tik serveryje) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | el. laiškų siuntimas |
| `NEXT_PUBLIC_SITE_URL` | svetainės adresas kvietimų nuorodoms |
| `CRON_SECRET` | priminimų užduoties apsauga |
| `NOMINATIM_USER_AGENT` | programos pavadinimas ir kontaktas Nominatim užklausoms |
| `LOGIN_LOCK_MINUTES` | užrakto po 5 nesėkmingų prisijungimų trukmė (numatyta 15) |

## Projekto struktūra

```
app/                    puslapiai (Next.js App Router)
  kurimas/isdestymas/   bendrų komponentų peržiūra – tik kūrimo režimu
  privatumas/           privatumo politika
components/
  isdestymas/           viršutinė juosta, kelionės antraštė, skirtukai, telefono apatinė juosta
  ui/                   mygtukai, laukai, pranešimai, patvirtinimo langas, ženkleliai
lib/
  supabase/             Supabase klientai: serverio, naršyklės ir administratoriaus
  veiksmai/             serverio veiksmai (Server Actions)
  formatai.ts           datos, laikas, sumos lietuviškai
  i18n.ts               t() – tekstai iš kalbos failo
messages/lt.json        visi sąsajos tekstai (N10.3)
supabase/               migracijos ir vietinės Supabase nustatymai – nuo 2 etapo
tests/unit, tests/api, tests/e2e
```

## Kaip sistema sutvarkyta (trumpai)

- **Duomenys skaitomi serveryje** (serverio komponentai) per Supabase klientą su prisijungusio naudotojo sesija, todėl kiekvienai užklausai galioja RLS politikos.
- **Keitimai** – serverio veiksmai (Server Actions): jie patikrina teises ir kviečia duomenų bazę. Kelių žingsnių veiksmai (balsavimas, išlaida su dalimis ir kt.) – Postgres funkcijos, vykdomos vienoje transakcijoje.
- **Teisės tikrinamos trimis lygiais:** sąsaja rodo tik leidžiamus veiksmus → serverio veiksmas → RLS ir funkcijos duomenų bazėje.
- **Tekstai** – tik `messages/lt.json`; `t("skirtukai.dienuPlanas")`. TypeScript patikrina, kad raktas egzistuoja. Daugiskaita: `t("kelione.nariai", { n: 4 })` → „4 nariai“.
- **Formatai** – `lib/formatai.ts`: `suma(12.5)` → „12,50 €“, `data(…)` → „2027-06-10“, laikas – Lietuvos laiku („14:30“).
- Next.js **Cache Components** neįjungti: beveik visi puslapiai priklauso nuo naudotojo, todėl paprasčiau juos generuoti kiekvienai užklausai.

## Sprendimai, kurių specifikacija tiesiogiai nenurodo

1. Demonstracinių paskyrų el. paštai – `@example.com` (kaip `CLAUDE.md`), nors maketuose rodoma `@pastas.lt`.
2. Registruojantis el. pašto patvirtinti nereikia – iškart atidaromas langas „Mano kelionės“ (TA1).
3. Balsuoja aktyvūs nariai su aktyvia paskyra; užblokavus ar ištrynus paskyrą balsavimai perskaičiuojami. Pašalinto nario balsai nebeskaičiuojami.
4. Bendra kvietimo nuoroda – `kvietimas` be el. pašto; „Siųsti“ sukuria atskirą kvietimą su el. paštu. Kvietimu galima naudotis kelis kartus, kol jis galioja.
5. Jei naršyklė dar neturi įrašo apie perskaitytas žinutes, „matytomis“ laikomos žinutės iki paskutinės savo žinutės (arba prisijungimo prie kelionės).
6. Nario, kurio balansas teigiamas (jam skolingi), pašalinti galima (kaip 11 makete) – jo balansas lieka suvestinėje su žyme „(pašalintas)“, kad balansų suma liktų 0.
7. Duomenų kopija paprašius (N13.2) – aprašyta privatumo politikoje, atskiros funkcijos nėra.

## Nukrypimai nuo D3

- D3 atributas `naudotojas.slaptazodzio_maisa` fiziškai yra `auth.users.encrypted_password` („bcrypt“ maiša, kurią tvarko Supabase Auth) – atskiro stulpelio nėra.

## Žinomi apribojimai

- Pašalintas narys kelionės nebemato, todėl negali patvirtinti jam grąžintų pinigų (tvirtina tik gavėjas).
- Maketų skaičiai, priklausantys nuo duomenų, nuotraukose gali skirtis: varpelis Jonui rodys 4 (jis laukiamas balsuoti ir kelionėje „Savaitgalis prie jūros“), administravimo skaitikliai – tikras paskyrų skaičius.

## Diegimas

Aprašymas (Supabase debesis, Vercel, „Google“ OAuth, SMTP, priminimų užduotis) bus papildytas 10 etape.
