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
| Talpinimas | tik kompiuteryje (vietinė Supabase per Supabase CLI), kodas – GitHub |

## Paleidimas kompiuteryje

Reikia: **Node.js LTS** (≥ 24), **Git**, **Docker Desktop** (vietinei Supabase).

```bash
npm install
npx supabase start            # paleidžia vietinę Supabase (Docker)
cp .env.example .env.local    # ir įrašykite raktus, kuriuos parodo `npx supabase status`
npm run seed                  # demonstracinės paskyros ir duomenys
npm run dev                   # http://localhost:3000
```

Atsiradus naujoms migracijoms (pvz., po `git pull`), duomenų bazę atnaujina `npx supabase migration up` (arba `npx supabase db reset` – iš naujo, tada vėl `npm run seed`).

Vietinės Supabase adresai: API `http://127.0.0.1:54321`, valdymo pultas `http://127.0.0.1:54323`, pašto dėžutė Mailpit `http://localhost:54324`.

## Komandos

| Komanda | Paskirtis |
|---|---|
| `npm run dev` | paleidžia sistemą kūrimo režimu (http://localhost:3000) |
| `npm run build` | sukompiliuoja gamybinę versiją |
| `npm run lint` | ESLint |
| `npm test` | vienetų testai (Vitest) |
| `npm run test:api` | API testai: RLS, apribojimai, priminimai (reikia veikiančios vietinės Supabase) |
| `npm run test:e2e` | naršyklės testai (Playwright; patys sukompiliuoja ir paleidžia sistemą prievaduose 3100 ir 3101) |
| `npm run seed` | demonstracinės paskyros ir duomenys (galima leisti kelis kartus – rezultatas tas pats) |
| `npm run screenshots` | ekrano nuotraukos į `docs/screenshots/` (Playwright; pats sukompiliuoja ir paleidžia sistemą prievade 3100, demonstracinius duomenis atkuria prieš ir po) |

Kiekvieno automatinio testo pavadinimas prasideda TA numeriu iš `docs/testavimo_atvejai.md` (pvz., `TA55 Suma eurais…`). Daugiau – skyriuje „Testai ir rezultatai“.

## Aplinkos kintamieji

Visi išvardyti [`.env.example`](.env.example). Slapti raktai laikomi tik `.env.local` – į GitHub jie nepatenka (N12.7).

| Kintamasis | Paskirtis |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase adresas ir viešas raktas (naršyklei) |
| `SUPABASE_SECRET_KEY` | slaptas serverio raktas (apeina RLS – tik serveryje) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | el. laiškų siuntimas |
| `NEXT_PUBLIC_SITE_URL` | svetainės adresas kvietimų nuorodoms |
| `CRON_SECRET` | priminimų užduoties apsauga (`/api/cron/priminimai`) |
| `PRIMINIMU_URL` | kur duomenų bazės `pg_cron` kviečia priminimų užduotį (numatyta `http://host.docker.internal:3000/api/cron/priminimai`) |
| `NOMINATIM_USER_AGENT` | programos pavadinimas ir kontaktas Nominatim užklausoms |
| `LOGIN_LOCK_MINUTES` | užrakto po 5 nesėkmingų prisijungimų trukmė (numatyta 15) |

## Projekto struktūra

```
app/                    puslapiai (Next.js App Router)
  prisijungti/, k/      prisijungimas, registracija, kvietimo nuoroda
  keliones/             „Mano kelionės“ ir nauja kelionė
  keliones/[id]/        kelionės išdėstymas (antraštė, skirtukai) ir apžvalga
  keliones/[id]/pasiulymai/  pasiūlymai, balsavimas, krypties ir datų apklausos
  keliones/[id]/planas/      dienų planas su žemėlapiu ir tempimu
  api/vietos/           vietų paieška per Nominatim (serverio maršrutas)
  paskyra/, admin/      paskyra ir paskyrų administravimas
  auth/                 Supabase Auth grįžimo maršrutai
  privatumas/           privatumo politika
components/
  isdestymas/           viršutinė juosta, kelionės antraštė, skirtukai, telefono apatinė juosta
  zemelapis/            žemėlapis (Leaflet, tik naršyklėje)
  ui/                   mygtukai, laukai, pranešimai, patvirtinimo langas, ženkleliai
lib/
  supabase/             Supabase klientai: serverio, naršyklės ir administratoriaus
  veiksmai/             serverio veiksmai (Server Actions)
  schemos/              formų patikra (zod)
  keliones.ts           naudotojo kelionių duomenys puslapiams
  demesys.ts            „Reikia jūsų dėmesio“, varpelis ir skirtukų skaitikliai
  balsavimas.ts         balsavimo rezultatai sąsajai (tos pačios taisyklės kaip DB funkcijose)
  vietos.ts             Nominatim atsakymo pavertimas
  planas.ts             dienų plano grupavimas, dienų skaičius, žymeklių stiliai
  pastas.ts, laiskai.ts el. laiškų siuntimas (nodemailer) ir lietuviški laiškai
  formatai.ts           datos, laikas, sumos lietuviškai
  i18n.ts               t() – tekstai iš kalbos failo
  nukreipimas.ts        saugus grįžimo adresas po prisijungimo (tik savo svetainės kelias)
messages/lt.json        visi sąsajos tekstai (N10.3)
scripts/
  seed.ts               `npm run seed`
  demo/                 demonstracinių duomenų konstantos (fiksuoti UUID) ir kūrimas
  nuotraukos/           `npm run screenshots` – ekrano nuotraukos D4 dokumentui
  testu-rezultatai.ts   visi testai → docs/testu_rezultatai.md
supabase/
  config.jsonc          vietinės Supabase nustatymai (Supabase CLI 3)
  migrations/           lentelės, teisės (RLS), funkcijos ir trigeriai
tests/unit, tests/api, tests/e2e
docs/                   D2–D4 medžiaga: reikalavimai, testavimo atvejai, maketai, screenshots/, testu_rezultatai.md, D4_ataskaitai.md
```

## Kaip sistema sutvarkyta (trumpai)

- **Duomenys skaitomi serveryje** (serverio komponentai) per Supabase klientą su prisijungusio naudotojo sesija, todėl kiekvienai užklausai galioja RLS politikos.
- **Keitimai** – serverio veiksmai (Server Actions): jie patikrina teises ir kviečia duomenų bazę. Kelių žingsnių veiksmai (balsavimas, išlaida su dalimis ir kt.) – Postgres funkcijos, vykdomos vienoje transakcijoje.
- **Teisės tikrinamos trimis lygiais:** sąsaja rodo tik leidžiamus veiksmus → serverio veiksmas → RLS ir funkcijos duomenų bazėje.
- **Tekstai** – tik `messages/lt.json`; `t("skirtukai.dienuPlanas")`. TypeScript patikrina, kad raktas egzistuoja. Daugiskaita: `t("kelione.nariai", { n: 4 })` → „4 nariai“.
- **Formatai** – `lib/formatai.ts`: `suma(12.5)` → „12,50 €“, `data(…)` → „2027-06-10“, laikas – Lietuvos laiku („14:30“).
- Next.js **Cache Components** neįjungti: beveik visi puslapiai priklauso nuo naudotojo, todėl paprasčiau juos generuoti kiekvienai užklausai.

## Paskyros ir prisijungimas

- **Registracija ir prisijungimas** – `/prisijungti` (vienas langas, 09 maketas), serverio veiksmai `lib/veiksmai/paskyros.ts`. Sesija laikoma tik būtinuosiuose slapukuose; `proxy.ts` ją atnaujina ir neprisijungusį naudotoją iš `/keliones`, `/paskyra`, `/admin` nukreipia prisijungti (po prisijungimo grąžina atgal).
- **Užraktas po 5 nesėkmingų bandymų (N12.5).** Bandymų skaičius ir užrakto pabaiga laikomi Supabase Auth paskyros `app_metadata` (`nesekmingi_bandymai`, `uzrakinta_iki`) – jas keičia tik serveris, todėl D3 modelio keisti nereikėjo. Logika – `lib/uzraktas.ts`. Trukmė – `LOGIN_LOCK_MINUTES` (E2E testuose 0,1 min.).
- **Užblokuota paskyra** – `naudotojas.busena = 'uzblokuota'` ir Supabase Auth draudimas (`ban_duration`). Jei sesija dar galioja, kitas puslapio atidarymas naudotoją atjungia (`/auth/atsijungti`).
- **Slaptažodžio atkūrimas (P1)** – Supabase Auth laiškas pagal lietuvišką šabloną `supabase/templates/atkurimas.html`; nuoroda veda į `/auth/patvirtinti` ir galioja 1 val. (`otp_expiry = 3600`). Vietoje laiškai – Mailpit (http://localhost:54324).
- **„Google“ prisijungimas** įjungiamas `supabase/config.jsonc` (`auth.external.google.enabled = true`) ir aplinkos kintamaisiais `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID`, `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` („Google Cloud“ OAuth kliento duomenys; grįžimo adresas `http://127.0.0.1:54321/auth/v1/callback`). Kol neįjungta, mygtukas parodo pranešimą „Prisijungimas su „Google“ šiuo metu neveikia“. Pirmą kartą prisijungus paskyrą su „Google“ vardu ir el. paštu sukuria DB trigeris (TA5 – rankinis).
- **Paskyros ištrynimas (P2)** – `/paskyra`: būsena „istrinta“, vardas „Buvęs narys“, el. paštas pašalinamas, Auth paskyra ištrinama; išlaidos, balsai ir žinutės lieka.
- **Administravimas** – `/admin/paskyros` (16 maketas): skaitikliai, paieška tik paspaudus „Ieškoti“ (tekstas ekranuojamas – `lib/paieska.ts`), filtrai, puslapiai po 20, blokavimas su patvirtinimu.

## Kelionės

- **„Mano kelionės“** (`/keliones`, 10 maketas) – planuojamos ir užbaigtos kelionės, prisijungimas įvedus kvietimo kodą (arba įklijavus visą nuorodą), „Nauja kelionė“ (`/keliones?nauja=1`).
- **Apžvalga** (`/keliones/[id]`, 11 maketas): „Reikia jūsų dėmesio“, „Kas jau nuspręsta“, rezervacijos (P5), nariai su balansais ir šalinimu, kvietimai, kelionės užbaigimas. Antraštė ir skirtukai – bendrame `app/keliones/[id]/layout.tsx`.
- **Pranešimai sistemoje** (varpelis, skirtukų skaitikliai, „Reikia jūsų dėmesio“) skaičiuojami iš esamų duomenų (`lib/demesys.ts`): laukiantys balsavimai, lygiosios (organizatoriui), laukiantys atsiskaitymų patvirtinimai. Naujų žinučių skaitiklis – pagal paskutinės matytos žinutės laiką naršyklės `localStorage` (žr. „Pokalbis“).
- **Kvietimo laiškas** siunčiamas per SMTP (`lib/pastas.ts`, `nodemailer`). Nepavykus bandoma iki 3 kartų, klaida rašoma į žurnalą, o kvietimas vis tiek sukuriamas – organizatorius mato įspėjimą su nuoroda, kurią gali nusiųsti pats (N7.4). Vietoje laiškai – Mailpit (http://localhost:54324).

## Pasiūlymai ir balsavimas

- **Langas „Pasiūlymai“** (`/keliones/[id]/pasiulymai`, 12 maketas; telefone – 17 maketas a). Jame matomos krypties ir datų apklausos (kol neišrinktos), išrinktos kryptis ir datos, vietos ir veiklos su filtrais „Visi / Laukia mano balso / Priimti / Atmesti“ ir naujo pasiūlymo forma.
- **Balsavimas** – tik per DB funkciją `balsuoti`. Ji įrašo balsą ir iškart perskaičiuoja rezultatą:
  - vieta priimama, kai „už“ > pusė balsų, ir įrašoma į dienų planą;
  - krypties ar datų laimėtojas įrašomas į kelionę.
- **Lygiosios** – jas sprendžia tik organizatorius (`pasirinkti_lygiuju_varianta`). `lib/balsavimas.ts` kartoja tas pačias taisykles TypeScript kalba, kad langas galėtų parodyti būseną; tos taisyklės patikrinamos vienetų testais.
- **Keitimas ir trynimas.** Pasiūlymą keičia ar „ištrina“ (`busena = 'istrintas'`) tik autorius, kol dėl jo balsuojama (RLS).
- **Vietų paieška** (`/api/vietos?q=…`, N7.1):
  - vykdoma tik paspaudus „Ieškoti“, užklausą siunčia mūsų serveris su `User-Agent` iš `NOMINATIM_USER_AGENT`;
  - galioja tik prisijungusiems;
  - riba – ne daugiau kaip 1 užklausa per sekundę; vienodi atsakymai saugomi atmintyje (100 užklausų). Riba ir podėlis veikia viename serverio procese.
  - Jei paieška neveikia, pavadinimą galima įvesti ranka – pasiūlymas pateikiamas be koordinačių (N7.4).
- **Žemėlapis** – grynas `leaflet` su OpenStreetMap plytelėmis ir priskyrimu „© OpenStreetMap contributors“ (N13.4).
- **El. laiškai** apie naujus pasiūlymus ir balsavimo rezultatus – žr. „Pranešimai ir el. laiškai“.

## Dienų planas

- **Langas** `/keliones/[id]/planas` (13 maketas). Visos dienos rodomos viename sąraše su filtru „Visos dienos / 1 diena / …“ (`?diena=N`).
- **Žemėlapis** rodo tuos pačius numerius ir liniją lankymo tvarka – kiekvienai dienai atskirai. Dienos skiriasi žymekliais: nelyginės – pilnas apskritimas, lyginės – tuščiaviduris, be to, skirtingomis spalvomis. Legenda rodoma virš žemėlapio.
- **Priimtas pasiūlymas** į plano dienos galą įrašomas automatiškai (DB funkcija, R5.1).
- **Keisti gali tik organizatorius** (R5.3; tikrina ir RLS, ir `perrikiuoti_plana`):
  - tvarką keičia tempdamas (`@dnd-kit`, MIT) – pele, pirštu arba klaviatūra (Tarpas → rodyklės → Tarpas), su lietuviškais pranešimais ekrano skaitytuvams;
  - redagavimo formoje (pieštukas) keičia dieną, laiką ir tvarką mygtukais „Aukštyn“ / „Žemyn“;
  - šalina šiukšliadėže, su patvirtinimu – pasiūlymas lieka „priimtas“.
- **Numeriai.** Rodomas numeris = vieta dienos sąraše. Ištrynus įrašą, DB `eiles_nr` gali turėti tarpų – tvarka nuo to nesikeičia.

## Išlaidos ir atsiskaitymai

- **Langas** `/keliones/[id]/islaidos` (14 maketas; telefone – 17 maketas b, c):
  - viršuje suvestinė: visos išlaidos, kiek sumokėjote, jūsų dalis ir „Jums turi grąžinti“ / „Jūs turite grąžinti“;
  - kairėje – išlaidos pagal datą; dešinėje – balansai ir „Kaip atsiskaityti“.
- **Skaičiuojama centais** (sveikaisiais skaičiais), kad neliktų apvalinimo klaidų. Grynosios funkcijos:
  - `lib/islaidos.ts` – lygus dalijimas: `floor(suma / n)`, o likę centai po 1 tenka pirmiesiems narių sąrašo tvarka (100,00 € / 3 = 33,34 + 33,33 + 33,33). Ta pati taisyklė – DB funkcijoje `issaugoti_islaida`, todėl formoje dalys rodomos iš karto ir sutampa su išsaugotomis;
  - `lib/skolos.ts` – balansai (sumokėta − dalis + pervesta − gauta, tik patvirtinti atsiskaitymai), pervedimai (daugiausia skolingas moka tam, kuriam daugiausia turi būti grąžinta) ir riba „Pažymėti, kad grąžinau“.
- **Suvestinė nesaugoma** – skaičiuojama kiekvieną kartą atidarius langą (R6.3). API testas tikrina, kad TypeScript rezultatas sutampa su DB vaizdu `nariu_balansai`.
- **Išlaida** – nauja (`?nauja=1`) arba keičiama (`?keisti=<id>`) toje pačioje formoje. Keisti ir trinti gali tik ją įvedęs narys (RLS ir `issaugoti_islaida`). Ištrynimas – su patvirtinimo langu.
- **Atsiskaitymas:**
  - skolininkas prie savo pervedimo spaudžia „Pažymėti, kad grąžinau“ ir įveda sumą (pagal nutylėjimą – visa likusi);
  - gavėjas mato kortelę su „Patvirtinti“ ir „Atmesti“, skirtuko „Išlaidos“ skaitiklį, pranešimą varpelyje ir gauna el. laišką;
  - patvirtinus ar atmetus el. laišką gauna mokėtojas.

## Pokalbis

- **Langas** `/keliones/[id]/pokalbis` (15 maketas): kairėje – žinutės ir siuntimo laukas, dešinėje (tik kompiuteryje) – „Reikia jūsų dėmesio“, dvi artimiausios veiklos ir nariai.
- Savo žinutės – dešinėje („Jūs · 10:47“) su šiukšliadėže, kitų – kairėje su inicialu ir vardu. Dienos žymė – „Šiandien“, „Vakar“ arba data.
- Laukas – iki 1000 simbolių (`maxLength`), skaitiklis „0 / 1000“; tuščios žinutės išsiųsti negalima. Enter – siųsti, Shift + Enter – nauja eilutė.
- Ištrynus žinutę eilutė lieka su būsena `istrinta` (N6.4), visi mato „Žinutė ištrinta“. Puslapis ištrintos žinutės teksto nerodo, bet DB jis lieka (žr. „Žinomi apribojimai“).
- Tekstas visada rodomas kaip tekstas – React jį ekranuoja (jokio `dangerouslySetInnerHTML`, TA48).
- **Naujos žinutės.** Pranešimų lentelės modelyje nėra, todėl laikas, iki kurio žinutės perskaitytos, saugomas naršyklės `localStorage` (`bendrakeleivis.matyta.<kelionės id>`, `lib/zinutes.ts`). Iš jo skaičiuojami skirtuko „Pokalbis“ skaitiklis, eilutė „2 naujos žinutės“ kortelėje „Mano kelionės“ ir pokalbio linija „Naujos žinutės (N)“. Atidarius pokalbį visos žinutės pažymimos perskaitytomis.

## Realaus laiko atnaujinimai

- `components/isdestymas/RealausLaikoAtnaujinimas.tsx` (kelionės išdėstyme) prenumeruoja Supabase Realtime šios kelionės lentelių pakeitimus: žinutes, pasiūlymus, balsus, planą, išlaidas, atsiskaitymus, narius, rezervacijas ir pačią kelionę.
- Gavus įvykį iškviečiamas `router.refresh()` – serveris iš naujo paima duomenis, ir atsinaujina bet kuris atidarytas langas (skaitikliai, varpelis, balsai, išlaidos, žinutės). Formose įvesti duomenys išlieka. Keli įvykiai iš eilės sujungiami į vieną atnaujinimą (150 ms).
- Realtime taiko RLS, todėl naudotojas gauna tik tų kelionių pakeitimus, kurias pats mato.
- **Ištrynimai.** Kai lentelėje įjungta RLS, Supabase Realtime ištrynimo (DELETE) įvykyje perduoda tik pirminį raktą, todėl jo negalima filtruoti pagal `kelione_id`. Lentelėms, kuriose eilutės tikrai trinamos (`islaida`, `dienu_plano_irasas`, `rezervacijos_nuoroda`), prenumeruojami visi ištrynimai be filtro – įvykyje yra tik id, o atnaujinti duomenys vis tiek imami per RLS (TA51).
- Nutrūkus interneto ryšiui viršuje rodomas įspėjimas; ryšiui atsiradus duomenys atnaujinami ir rodoma „Ryšys atkurtas“ (N11.6). Tai daro `components/isdestymas/RysioBusena.tsx` šakniniame išdėstyme, todėl veikia visuose languose.

## Pranešimai ir el. laiškai

- **Sistemoje** (P3): varpelis ir skirtukų skaitikliai skaičiuojami iš esamų duomenų (`lib/demesys.ts`), naujų žinučių – iš `localStorage`. Žinutės varpelyje neskaičiuojamos (kaip maketuose, kur varpelis rodo 3).
- **El. paštu** (`lib/pranesimai.ts`, šablonai – `lib/laiskai.ts`):
  - naujas pasiūlymas – kitiems aktyviems nariams;
  - balsavimo rezultatai – visiems nariams. Rezultatą nustato DB, todėl veiksmas prieš save įsimena balsuojamus pasiūlymus, o po jo praneša apie tuos, kurie tapo „priimtas“ ar „atmestas“. Taip pranešama ir tada, kai balsavimą užbaigia nario pašalinimas, paskyros blokavimas ar ištrynimas, varianto ištrynimas ar lygiųjų pasirinkimas;
  - atsiskaitymai – gavėjui (pažymėta) ir mokėtojui (patvirtinta / atmesta);
  - žinutėms laiškų nėra.
- Laiškų gavėjų el. paštų kiti nariai per RLS nemato, todėl jie imami serverio klientu – tik aktyvūs nariai su aktyvia paskyra.
- **Nepavykus išsiųsti** (N7.4): `lib/pastas.ts` bando iki 3 kartų ir rašo klaidą į žurnalą, veiksmas lieka atliktas, o naudotojas mato įspėjimą „Veiksmas atliktas, bet el. laiškų išsiųsti nepavyko…“.

## Priminimų užduotis (P4)

- Migracija `…_priminimai.sql` įjungia `pg_cron` ir `pg_net` ir sukuria užduotį `priminimai` (`0 * * * *` – kas valandą). Ji kviečia `public.paleisti_priminimus()`, o ši – HTTP POST į `/api/cron/priminimai` su antrašte `Authorization: Bearer <CRON_SECRET>`.
- Adresas ir raktas migracijoje nesaugomi: `npm run seed` juos įrašo į Supabase Vault (užšifruotą paslapčių saugyklą) iš `.env.local` (`CRON_SECRET`, `PRIMINIMU_URL`). Iš Docker konteinerio `localhost` yra pats konteineris, todėl numatytasis adresas – `http://host.docker.internal:3000/…`.
- Maršrutas (`lib/priminimai.ts`) paima vis dar balsuojamus pasiūlymus, sukurtus prieš 48–49 val., ir nebalsavusiems nariams siunčia po vieną laišką kiekvienai kelionei. Krypčiai ir datoms „nebalsavęs“ – nebalsavęs už nė vieną variantą.
- **Paleisti ranka** (TA43):
  ```bash
  curl -X POST -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/priminimai
  # arba duomenų bazėje (per pg_net, kaip pg_cron):
  docker exec supabase_db_bendrakeleivis psql -U postgres -c "select public.paleisti_priminimus();"
  ```
  Atsakymas – `{"issiusta": N}`; be teisingo rakto – 401. Laiškus galima pamatyti Mailpit (http://localhost:54324).

## Telefonas, prieinamumas ir greitis

- **Telefonas** (< 768 px, 17 maketas): skirtukai – apatinė juosta, pagrindinis veiksmas – apvalus „+“, formos atsidaro visame lange („× Nauja išlaida · Išsaugoti“). Langai veikia nuo 360 px be horizontalaus slinkimo.
- **Paspaudžiami elementai ≥ 44 × 44 px** (N14.4). E2E pagalbinė funkcija `perMaziElementai` (`tests/e2e/pagalba.ts`) 360 px ekrane matuoja visus matomus mygtukus, nuorodas, laukus, žymimuosius langelius (kartu su etikete) ir žemėlapio mastelio mygtukus. Išimtis, kaip WCAG 2.5.8, – nuorodos sakinio viduje. Testai taip pat tikrina, kad paslinkus iki apačios apvalus „+“ neuždengia turinio.
- **WCAG 2.2 AA** (TA54): `tests/e2e/prieinamumas.spec.ts` paleidžia „axe“ (`@axe-core/playwright`, žymės `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`) 14 langų kompiuterio ir telefono pločiu ir atidarytame patvirtinimo lange. Taip pat išlaida įvedama vien klaviatūra: Tab iki „Pereiti prie turinio“ ir „Nauja išlaida“, Enter, fokusas iškart sumoje, Space nuima narį, Enter išsaugo.
- **Patvirtinimo langas** – naršyklės `<dialog>`: fokusas lange, pradžioje ant „Atšaukti“, Esc = „Atšaukti“, uždarius fokusas grįžta į mygtuką, kuris jį atidarė (TA56).
- **Greitis** (TA49, `tests/e2e/greitis.spec.ts`, gamybinė versija, vietinė Supabase). Langas – nuo perėjimo iki matomo turinio (riba 3 s), veiksmas – nuo paspaudimo iki pranešimo (riba 1 s). Matavimas 2026-12-04:

  | Langas ar veiksmas | Laikas |
  |---|---|
  | Mano kelionės | 142 ms |
  | Apžvalga | 254 ms |
  | Pasiūlymai | 243 ms |
  | Dienų planas | 234 ms |
  | Išlaidos | 265 ms |
  | Pokalbis | 272 ms |
  | Balsas | 237 ms |
  | Išlaidos išsaugojimas | 221 ms |

- **El. pašto sutrikimas** (TA57): `npm run test:e2e` paleidžia antrą tos pačios versijos serverį prievade 3101 su `SMTP_PORT=9` (uždarytas prievadas). Kvietimo laiško išsiųsti nepavyksta (3 bandymai, klaida žurnale), bet kvietimas sukuriamas, rodomas įspėjimas su nuoroda, sistema veikia toliau.

## Testai ir rezultatai

| Rūšis | Kur | Kaip paleisti | Ką tikrina |
|---|---|---|---|
| Vienetų (Vitest) | `tests/unit` | `npm test` | grynąsias funkcijas: išlaidos dalijimą centais, balansus ir pervedimus, balsavimo rezultatą, kvietimo kodą, formatus, užraktą, grįžimo adresą, kalbos failą, suvestinės greitį (30 narių, 500 išlaidų) |
| API (Vitest + supabase-js) | `tests/api` | `npm run test:api` | RLS (ne narys, administratorius), rolių teises, DB apribojimus ir unikalumą, Postgres funkcijas, priminimų užduotį – tiesiai prieš vietinę Supabase |
| Naršyklės (Playwright) | `tests/e2e` | `npm run test:e2e` | visus langus kaip naudotojas: formas, klaidas, realaus laiko atnaujinimus (du naršyklės kontekstai), laiškus (Mailpit), prieinamumą (axe), telefono vaizdą, greitį |

- API ir naršyklės testams reikia veikiančios vietinės Supabase (`npx supabase start`) ir `.env.local`. Kiekvienas testų failas pats atkuria demonstracinius duomenis, todėl testai nepriklauso nuo vykdymo tvarkos. Po jų duomenys vėl demonstraciniai.
- Testai nesikreipia į Nominatim (`/api/vietos` atsakymai imituojami) ir nesiunčia tikrų laiškų (tik į Mailpit).
- **Rezultatų failas** `docs/testu_rezultatai.md` (D4 dokumentui) sukuriamas taip:
  ```bash
  npx tsx --env-file-if-exists=.env.local scripts/testu-rezultatai.ts                 # paleidžia visus testus (~6 min.)
  npx tsx --env-file-if-exists=.env.local scripts/testu-rezultatai.ts --be-paleidimo  # tik perrašo failą iš paskutinių JSON ataskaitų
  ```
  Scenarijus paleidžia vienetų, API ir naršyklės testus su JSON ataskaitomis (`.testu-rezultatai/`), testus priskiria TA pagal pavadinimo pradžią ir surašo lentelę „TA | Būsena | Komentaras“ visiems TA1–TA57. Rankiniai atvejai (TA5, TA55) pažymimi „Neatliktas – rankinis“.
- **Ekrano nuotraukos** – `npm run screenshots` (`scripts/nuotraukos/nuotraukos.ts`, `playwright.nuotraukos.config.ts`) pagal `docs/ekrano_nuotraukos.md`: kompiuteris 1440 × 900 (visas puslapis), telefonas 390 × 844, `deviceScaleFactor: 2`. Formas ir patvirtinimo langus scenarijus užpildo pats; žemėlapio plytelės – tikros OpenStreetMap (reikia interneto). Pokalbio dienos žymė rodo „Šiandien“, jei duomenys atkurti po 11 val. (žr. 11 sprendimą), kitaip – „Vakar“.
- **GitHub Actions** (`.github/workflows/ci.yml`, N9.3): kiekvienam push ir PR – `npm ci`, `npm run lint`, `npm test`. API ir naršyklės testams reikia Docker su vietine Supabase, todėl jie leidžiami kompiuteryje.
- D4 ataskaitos medžiaga – [`docs/D4_ataskaitai.md`](docs/D4_ataskaitai.md).

## Duomenų bazė

Lentelės ir stulpeliai – tiksliai pagal D3 loginį modelį. Migracijos (`supabase/migrations/`):

1. **`…_lenteles.sql`** – 12 lentelių, būsenų reikšmės (`CHECK`), sumos > 0, žinutė 1–1000 simbolių, unikalus el. paštas ir kvietimo kodas, datų intervalo patikra ir kt.
2. **`…_teises.sql`** – eilučių lygio saugumas (RLS) **visose** lentelėse ir stulpelių teisės. Kelionės duomenis mato tik aktyvūs jos nariai, todėl administratorius jų nemato. Tiesiogiai keisti galima tik paprastus dalykus (savo vardą, savo pasiūlymą, kol balsuojama, savo žinutės ištrynimą, organizatoriui – planą, kvietimus ir rezervacijas), ir tik leidžiamus stulpelius – pvz., niekas negali pats nustatyti pasiūlymui būsenos „priimtas“. Trigeris `tikrinti_neuzbaigta` neleidžia nieko keisti užbaigtoje kelionėje.
3. **`…_funkcijos.sql`** – vaizdas `nariu_balansai` ir funkcijos, kviečiamos per `supabase.rpc()`. Kiekviena vykdoma vienoje transakcijoje ir pati tikrina teises pagal `auth.uid()`:

| Funkcija | Ką daro |
|---|---|
| `sukurti_kelione` | sukuria kelionę, kūrėjas – organizatorius (administratoriui – ne) |
| `kvietimo_informacija` | kvietimo juostos duomenys (ir neprisijungusiam) |
| `prisijungti_pagal_kvietima` | naudotojas tampa dalyviu; pašalintas narys grįžta tik pagal naują asmeninį kvietimą |
| `balsuoti` | įrašo balsą ir, jei balsavo visi, nustato rezultatą (vieta → dienų planas, kryptis/datos → kelionė) |
| `pasirinkti_lygiuju_varianta` | organizatorius sprendžia lygiąsias |
| `perrikiuoti_plana` | dienų plano tvarka (tempimas) |
| `issaugoti_islaida` | nauja arba pakeista išlaida su dalimis (centais) |
| `pazymeti_atsiskaityma`, `atsakyti_i_atsiskaityma` | „Pažymėti, kad grąžinau“; patvirtinti ar atmesti (tik gavėjas) |
| `pasalinti_nari` | tik organizatorius; tik atsiskaičiusio nario (balansas 0, nėra laukiančių atsiskaitymų) |
| `uzbaigti_kelione` | kelionė tampa tik peržiūrai |
| `pazymeti_prisijungima` | atnaujina paskutinio prisijungimo laiką |
| `paleisti_priminimus`, `nustatyti_priminimus` | priminimų užduotis (`…_priminimai.sql`): kvietimas per `pg_net` ir adreso bei rakto įrašymas į Vault – tik serverio raktui |

4. **`…_priminimai.sql`** – priminimų užduotis (žr. „Priminimų užduotis“).
5. **`…_pataisymai.sql`** – pataisymai po 1–9 etapų patikros: administratorius negali būti kelionės nariu, pašalinto nario grįžimas tik pagal naują asmeninį kvietimą, unikalūs indeksai dvigubam pateikimui, krypties ilgis ≤ 100, žinutė ne vien iš tarpų, kelionės užraktas perskaičiuojant balsavimus, atsiskaitymo id iš formos, `PUBLIC` teisės vykdyti būsimas funkcijas atšaukimas. Ankstesnės migracijos nekeistos, kad jau sukurtos DB atsinaujintų per `npx supabase migration up`.

Trigeriai: `sukurti_naudotoja` (atsiradus `auth.users` eilutei sukuriamas `naudotojas`), balsavimų perskaičiavimas pasikeitus nariams ar paskyros būsenai, krypties ir datų siūlymo draudimas po išrinkimo.

### Demonstracinės paskyros (`npm run seed`)

Slaptažodis visoms: **`Demo12345`**.

| El. paštas | Kas |
|---|---|
| `jonas@example.com` | Jonas – „Kelionės į Romą“ organizatorius |
| `ona@example.com`, `tomas@example.com`, `egle@example.com` | Romos kelionės dalyviai |
| `lina@example.com` | „Savaitgalio prie jūros“ organizatorė; `mantas@`, `ruta@`, `agne@example.com` – dalyviai |
| `admin@example.com` | administratorius |
| `petras@example.com` | užblokuotas (prisijungti negali) |

Taip pat yra viena ištrinta paskyra („Buvęs narys“) ir užbaigta „Kelionė į Rygą“ (Jonas, Ona). Kvietimo į Romą nuoroda – `/k/7fQ2mX9pLs4dR8vT`.

## Sprendimai, kurių specifikacija tiesiogiai nenurodo

1. Demonstracinių paskyrų el. paštai – `@example.com` (kaip `CLAUDE.md`), nors maketuose rodoma `@pastas.lt`.
2. Registruojantis el. pašto patvirtinti nereikia – iškart atidaromas langas „Mano kelionės“ (TA1).
3. Balsuoja aktyvūs nariai su aktyvia paskyra; užblokavus ar ištrynus paskyrą balsavimai perskaičiuojami. Pašalinto nario balsai nebeskaičiuojami.
4. Bendra kvietimo nuoroda – `kvietimas` be el. pašto; „Siųsti“ sukuria atskirą kvietimą su el. paštu. Kvietimu galima naudotis kelis kartus, kol jis galioja.
5. Jei naršyklė dar neturi įrašo apie perskaitytas žinutes, „matytomis“ laikomos žinutės iki paskutinės savo žinutės (arba prisijungimo prie kelionės).
6. Pašalinti galima tik visiškai atsiskaičiusį narį: balansas 0,00 € ir nėra laukiančių atsiskaitymų, kuriuose jis mokėtojas ar gavėjas (komandos sprendimas 2026-12-04). Taip pašalintas narys nelieka su nepatvirtintais pinigais.
7. Duomenų kopija paprašius (N13.2) – aprašyta privatumo politikoje, atskiros funkcijos nėra.
8. Pašalintas narys pats grįžti negali – nei pagal bendrą nuorodą, nei pagal senesnį kvietimą. Grįžta tik tada, kai organizatorius jį pakviečia iš naujo jo el. paštu (kvietimas sukurtas po to, kai jis buvo prisijungęs); kitaip rodoma „Jūs buvote pašalintas iš šios kelionės…“ (komandos sprendimas 2026-12-05).
9. Atsiskaitymo suma duomenų bazėje ribojama mažesniąja iš dviejų: skolininko likusia skola ir gavėjui likusia grąžinti suma (atėmus laukiančius atsiskaitymus). Tikslią ribą pagal siūlomą pervedimą (`lib/skolos.ts`) tikrina serverio veiksmas.
10. „Ištrinta“ žinutė duomenų bazėje lieka (keičiama tik būsena, N6.4), sąsaja vietoje jos rodo „Žinutė ištrinta“.
11. Demonstraciniai pokalbio ir naujausio pasiūlymo laikai – šiandien 10:40–10:52 (jei `npm run seed` leidžiamas iki 11 val. – vakar), kad jie nebūtų ateityje.
12. Paskyros ištrinti negalima, kol naudotojas organizuoja dar neužbaigtą kelionę (kitaip kelionė liktų be organizatoriaus) – mygtukas neaktyvus, šalia paaiškinimas.
13. Prisijungimo bandymai skaičiuojami tik egzistuojančioms paskyroms; neegzistuojančiam el. paštui rodoma ta pati klaida „Neteisingas el. paštas arba slaptažodis“, o slaptažodžio atkūrimas visada atsako neutraliai – taip neatskleidžiama, ar paskyra yra.
14. Užblokuotos paskyros atblokuoti negalima (07 būsenų diagrama), administratorius negali užblokuoti savęs.
15. Dvigubo pateikimo apsauga kuriant kelionę (N11.4): tas pats organizatorius negali turėti dviejų planuojamų kelionių tuo pačiu pavadinimu (didžiosios ir mažosios raidės nesvarbios). Tai užtikrina DB unikalus indeksas, todėl ir dvi vienu metu atėjusios užklausos sukuria vieną kelionę.
16. Kvietimas el. paštu: jei tam adresui jau yra galiojantis kvietimas, laiškas siunčiamas su juo (naujas įrašas nekuriamas); jau aktyvaus nario el. paštu kviesti neleidžiama. Pašalintam šios kelionės nariui visada kuriamas naujas kvietimas (tik pagal jį jis gali grįžti, žr. 8).
17. Kelionės datos formoje įvedamos tekstu formatu MMMM-MM-DD (kaip makete), o ne naršyklės kalendoriumi, kurio formatas priklauso nuo naršyklės kalbos.
18. Bendra kvietimo nuoroda sukuriama kartu su kelione; jai nustojus galioti organizatorius apžvalgoje spaudžia „Sukurti naują nuorodą“.
19. Žemėlapiui naudojamas grynas `leaflet` (BSD-2 licencija) su savo nedideliu React komponentu, o ne `react-leaflet`: šios bibliotekos licencija (Hippocratic-2.1) nėra leidžianti, todėl prieštarautų N13.5.
20. Dvigubo pateikimo apsauga pasiūlymams (N11.4): to paties tipo balsuojamo pasiūlymo su ta pačia reikšme (didžiosios raidės ir tarpai kraštuose nesvarbūs; vietai – ir ta pačia diena) antrą kartą pateikti negalima. Tą patį daro DB unikalus indeksas, taip pat ir rezervacijos nuorodai (ta pati nuoroda toje pačioje kelionėje).
21. Kol kelionės datos neišrinktos, vietos pasiūlymui galima pasirinkti 1–14 dieną; išrinkus – tiek dienų, kiek trunka kelionė.
22. Krypties ar datų variantą jo autorius gali ištrinti, kol vyksta apklausa; už jį balsavę nariai tada gali balsuoti iš naujo už kitą variantą.
23. Dienų plane tempiama tik dienos viduje. Kitą dieną organizatorius nustato redagavimo formoje – įrašas atsiduria naujos dienos gale.
24. Šalia tempimo yra mygtukai „Aukštyn“ / „Žemyn“: WCAG 2.2 SC 2.5.7 reikalauja, kad tempimą būtų galima pakeisti vienu paspaudimu.
25. Laikas plane įvedamas tekstu formatu VV:MM (kaip datos – nepriklauso nuo naršyklės kalbos).
26. Plane rodoma tiek dienų, kiek trunka kelionė. Kol datos neišrinktos – iki didžiausios dienos, nurodytos plane ar vietų pasiūlymuose (Romai – 3).
27. Dvigubo pateikimo apsauga išlaidoms (N11.4). Ta pati suma ir aprašymas gali būti dvi tikros išlaidos (pvz., dvi kavos), todėl dublikato pagal reikšmes netikriname. Vietoj to forma naujai išlaidai vieną kartą sugeneruoja id, o `issaugoti_islaida` sukuria išlaidą su tuo id arba, jei ji jau yra, ją perrašo. Antras paspaudimas antros išlaidos nesukuria.
28. Atsiskaitymo patvirtinimas ir atmetimas – su patvirtinimo langu, nes abu negrįžtami (06 būsenų diagrama).
29. Jei du nariai turi vienodus balansus, pervedimų tvarką lemia narių sąrašo tvarka (prisijungimo data, tada id) – rezultatas visada tas pats.
30. Išlaidos data įvedama tekstu formatu MMMM-MM-DD (kaip kelionės datos). Pagal nutylėjimą – šiandiena Lietuvos laiku.
31. Jei išlaida pakeičiama ar ištrinama jau pažymėjus atsiskaitymą, laukiantis atsiskaitymas lieka. Gavėjas jį gali patvirtinti arba atmesti. Pervedimų sąraše tokia pora rodoma ir tada, kai siūlomo pervedimo nebėra.
32. Formoje mokėtoju ir dalyviais galima pasirinkti tik aktyvius narius. Keičiant seną išlaidą, joje buvę jau pašalinti nariai lieka sąraše.
33. Dvigubo pateikimo apsauga žinutėms (N11.4): žinutės id sugeneruoja naršyklė. Jei ta pati užklausa ateina du kartus, DB atmeta antrą (pirminis raktas), o serveris tai laiko sėkme. Tam `authenticated` rolei leista įrašyti stulpelį `pokalbio_zinute.id`.
34. Realaus laiko atnaujinimai – `router.refresh()` (serverio duomenys iš naujo), o ne kiekvieno lango atskiras būsenos tvarkymas: mažiau kodo ir visi skaitikliai visada teisingi.
35. Linija „Naujos žinutės (N)“ nustatoma atidarius pokalbį ir nesikeičia, kol langas atidarytas. Tuo metu atėjusios žinutės laikomos perskaitytomis.
36. Laiškai keliems gavėjams siunčiami lygiagrečiai. Jei nepavyko bent vienam, rodomas vienas įspėjimas. Administratoriui blokuojant paskyrą laiškų klaida nerodoma, tik įrašoma į žurnalą.
37. Priminimų langas skaičiuojamas nuo pilnos valandos (užduotis 14:00:07 ima pasiūlymus, sukurtus [12:00; 13:00) prieš dvi paras). Kas valandą vykdoma užduotis kiekvieną pasiūlymą paima lygiai vieną kartą – nereikia stulpelio „priminta“. Ranka toje pačioje valandoje paleista užduotis tuos pačius priminimus išsiųstų dar kartą.
38. Prisijungus prie kelionės per kvietimą balsavimo rezultatas nesikeičia (atsiranda naujas balsuotojas), todėl tada laiškų apie rezultatus nėra.
39. Balsuojama be patvirtinimo lango, nors balso pakeisti negalima: 12 ir 17 maketuose „Už“, „Prieš“ ir „Balsuoti“ veikia iš karto, o mygtukų užrašai aiškiai pasako pasirinkimą. Patvirtinimo langas yra visur, kur kas nors ištrinama, šalinama, blokuojama, užbaigiama ar patvirtinama.
40. Atidarius naujos išlaidos ar kelionės formą fokusas iškart pereina į pirmą lauką (forma rodoma tik ją atidarius). Pasiūlymų formoje to nėra – kompiuteryje ji matoma visada.
41. Žemėlapio mastelio mygtukai – lietuviški („Priartinti“, „Nutolinti“) ir 44 × 44 px; „Leaflet“ numatytieji buvo angliški ir 30 × 30 px.
42. Administratorius nėra ir negali būti kelionės narys: jis negali sukurti kelionės ir prisijungti pagal kvietimą (atidarius kvietimo nuorodą – grąžinamas į administravimą su paaiškinimu). DB funkcijos `yra_narys`, `yra_organizatorius` ir `balsuotojai` papildomai tikrina `sistemos_role = 'naudotojas'`, todėl net atsiradus narystei kelionės duomenų jis nematytų ir nebūtų skaičiuojamas balsuotoju.
43. Dvigubo pateikimo apsauga atsiskaitymui (N11.4): kaip išlaidai – forma vieną kartą sugeneruoja id, o `pazymeti_atsiskaityma` antrą kartą su tuo pačiu id naujo įrašo nekuria ir grąžina tą patį.
44. Krypties pasiūlymas – iki 100 simbolių (tiek telpa `kelione.kryptis`), kad laimėjęs variantas visada tilptų į kelionę.
45. Grįžimo adresas po prisijungimo (`?grizti=`, `?next=`) priimamas tik kaip savo svetainės kelias (`lib/nukreipimas.ts`) – `//kitas.lt`, `/\kitas.lt` ir pilni adresai atmetami (apsauga nuo atviro nukreipimo).
46. Slaptažodžio keitimas paskyros lange tikrina dabartinį slaptažodį su tuo pačiu 5 bandymų užraktu kaip prisijungimas (N12.5).
47. Formų taisyklių pranešimai, kuriems neparašėme savo teksto, rodomi lietuviškai (`z.config(z.locales.lt())`, `lib/schemos/zod.ts`). Netikėta klaida net ir pačiame išdėstyme rodoma lietuviškai (`app/global-error.tsx`).
48. Sąrašai, rikiuojami pagal pavadinimą (rezervacijos, išlaidos tą pačią dieną, organizuojamos kelionės), rikiuojami `localeCompare(…, "lt")`, ne DB tvarka.
49. React 19 po formos veiksmo pats iškviečia `form.reset()`: teksto laukai išlieka, bet žymimieji langeliai, radijo mygtukai ir sąrašai grįžtų į pradines reikšmes (pvz., po klaidos vėl pažymėtų nuimtą narį, nors dalys skaičiuojamos be jo). Formose su tokiais laukais (registracija, išlaida, pasiūlymas) šis atstatymas atšaukiamas (`onReset` → `preventDefault`), laukai valomi per būseną (N4.1, TA2, TA31).
50. Vietų ir veiklų kortelės rikiuojamos nuo naujausios (kaip 12 makete), o priimtų ir atmestų suvestinė – pateikimo tvarka.
51. „Nauja kelionė“ kompiuteryje matoma ir atidarius formą (kaip 10 makete).

## Nukrypimai nuo D3

- **Nario šalinimas (11 maketas, verslo taisyklė 8).** Makete Onos (+62,00 €) šalinimo mygtukas aktyvus – šalinti buvo draudžiama tik skolingo nario (balansas < 0). Komanda 2026-12-04 nusprendė griežčiau: šalinti galima tik nario, kurio balansas 0,00 € ir kuris neturi laukiančių atsiskaitymų. Todėl Onos mygtukas neaktyvus. D3 maketą ir aprašymą reikia pataisyti.
- D3 atributas `naudotojas.slaptazodzio_maisa` fiziškai yra `auth.users.encrypted_password` („bcrypt“ maiša, kurią tvarko Supabase Auth) – atskiro stulpelio nėra.

## Žinomi apribojimai

- Pašalinto nario balansas gali tapti ne 0 tik tada, kai po šalinimo pakeičiama ar ištrinama išlaida, kurioje jis dalyvavo. Toks balansas rodomas suvestinėje su žyme „(pašalintas)“, kad balansų suma liktų 0.
- Maketų skaičiai, priklausantys nuo duomenų, nuotraukose gali skirtis: administravimo skaitikliai rodo tikrą paskyrų skaičių.
- **Atsiskaitymo riba DB.** `pazymeti_atsiskaityma` sumą riboja mažesniąja iš skolininko likusios skolos ir gavėjui likusios grąžinti sumos. Tikslią ribą – siūlomą pervedimą (godusis algoritmas, `lib/skolos.ts`) – tikrina serverio veiksmas. Kartoti tą algoritmą SQL kalboje būtų per sudėtinga.
- **Ištrintos žinutės tekstas.** D3 modelyje žinutė netrinama (keičiama tik `busena`, N6.4), todėl tekstas DB lieka ir kelionės narys jį galėtų perskaityti tiesiogiai per API (ne per sąsają).
- **Nominatim riba ir podėlis** (1 užklausa/s, 100 atsakymų) saugomi serverio proceso atmintyje. Kompiuteryje veikia vienas procesas, todėl to pakanka; keliems procesams reikėtų bendros saugyklos.
