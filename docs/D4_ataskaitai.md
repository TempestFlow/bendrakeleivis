# Medžiaga D4 dokumentui

Šis failas – santrauka, iš kurios užbaigiamas D4 dokumentas („Sistemos realizacija ir testavimas“). Smulkiau – [`README.md`](../README.md), testų rezultatai – [`testu_rezultatai.md`](testu_rezultatai.md), ekrano nuotraukos – [`screenshots/`](screenshots/).

## 1. Kodas ir paleidimas

- **GitHub:** https://github.com/TempestFlow/bendrakeleivis
- Kiekvienas etapas – atskiroje šakoje su PR (`etapas-1-…` – `etapas-10-uzbaigimas`, N2.4). GitHub Actions kiekvienam push ir PR paleidžia `npm run lint` ir `npm test` (N9.3).
- **Sistema veikia ir tikrinama tik kompiuteryje** (vietinė Supabase per Supabase CLI ir Docker). Į Vercel ir Supabase debesį nediegiama, todėl viešos nuorodos nėra.
- Paleidimas kompiuteryje (README „Paleidimas kompiuteryje“):
  ```bash
  npm install
  npx supabase start            # vietinė Supabase (reikia Docker Desktop)
  cp .env.example .env.local    # įrašyti raktus, kuriuos parodo `npx supabase status`
  npm run seed                  # demonstracinės paskyros ir duomenys
  npm run dev                   # http://localhost:3000
  ```
- Demonstracinės paskyros (slaptažodis visoms – `Demo12345`): `jonas@example.com` (organizatorius), `ona@`, `tomas@`, `egle@example.com` (dalyviai), `lina@`, `mantas@`, `ruta@`, `agne@example.com` („Savaitgalis prie jūros“), `admin@example.com` (administratorius), `petras@example.com` (užblokuotas). Kvietimo nuoroda – `/k/7fQ2mX9pLs4dR8vT`.

## 2. Technologijos

| Sritis | Naudota |
|---|---|
| Programa | Next.js 16 (App Router, serverio komponentai ir serverio veiksmai), React 19, TypeScript, Tailwind CSS 4, ESLint |
| Duomenų bazė ir prisijungimas | Supabase: PostgreSQL 17, Auth (el. paštas + slaptažodis, „Google“ OAuth), Realtime, eilučių lygio saugumas (RLS), `pg_cron`, `pg_net`, Vault |
| Žemėlapis | Leaflet + OpenStreetMap plytelės, vietų paieška – Nominatim (per savo serverio maršrutą) |
| El. laiškai | nodemailer per SMTP (vietoje – Mailpit) |
| Testai | Vitest (vienetų ir API), Playwright (naršyklės), @axe-core/playwright (prieinamumas) |

## 3. Kas įgyvendinta

### Dalykiniai reikalavimai (R) ir pagalbinės funkcijos (P)

| Reikalavimas | Kur įgyvendinta | Testavimo atvejai |
|---|---|---|
| R1.1 Registracija | `/prisijungti` (registracijos forma), serverio veiksmas `registruotis`, DB trigeris `sukurti_naudotoja` | TA1, TA2 |
| R1.2 Prisijungimas (el. paštu, „Google“) | `/prisijungti`, `/auth/callback`, `pazymeti_prisijungima`; užblokuotam – Auth `ban_duration` | TA3, TA4, TA5 (rankinis), TA46 |
| R1.3 Paskyrų sąrašas ir paieška | `/admin/paskyros` | TA6, TA46 |
| R1.4 Paskyros blokavimas | `/admin/paskyros` (su patvirtinimu) | TA7, TA56 |
| R2.1 Kelionės kūrimas | „Mano kelionės“ → „Nauja kelionė“, `sukurti_kelione` | TA8, TA9 |
| R2.2 Kelionių sąrašas ir apžvalga | `/keliones`, `/keliones/[id]` | TA10, TA45 |
| R2.3 Kelionės užbaigimas | apžvalga, `uzbaigti_kelione`, trigeris `tikrinti_neuzbaigta` (užbaigta – tik peržiūrai) | TA11 |
| R3.1 Kvietimas (nuoroda ir el. laiškas) | apžvalga „Pakviesti draugą“, `lib/kvietimoKodas.ts` (16 simbolių, kriptografinis generatorius), laiškas per SMTP | TA12, TA13, TA57 |
| R3.2 Prisijungimas pagal kvietimą | `/k/[kodas]`, `prisijungti_pagal_kvietima` | TA14, TA15 |
| R3.3 Nario šalinimas | apžvalga „Nariai“, `pasalinti_nari` | TA16 |
| R4.1 Pasiūlymas (vieta ar veikla, kryptis, datos) | `/keliones/[id]/pasiulymai` | TA17, TA18 |
| R4.2 Vietos paieška žemėlapyje | `/api/vietos` (Nominatim, tik paspaudus „Ieškoti“), Leaflet žemėlapis | TA19 |
| R4.3 Pasiūlymo keitimas ir ištrynimas | pasiūlymų langas (autorius, kol balsuojama; RLS) | TA20 |
| R4.4 Balsavimas už vietą ar veiklą | `balsuoti` (rezultatas nustatomas DB, viena transakcija) | TA21, TA22, TA23 |
| R4.5 Krypties ir datų balsavimas, lygiosios | `balsuoti`, `pasirinkti_lygiuju_varianta` | TA24, TA25 |
| R5.1 Priimtas pasiūlymas – į dienų planą | `balsuoti` (įrašo plano dienos gale) | TA26 |
| R5.2 Dienų plano peržiūra | `/keliones/[id]/planas` (sąrašas, filtras, žemėlapis su numeriais ir linija) | TA27 |
| R5.3 Dienų plano keitimas | tempimas (`@dnd-kit`), redagavimo forma, `perrikiuoti_plana`, RLS (tik organizatorius) | TA28 |
| R6.1 Išlaida | `/keliones/[id]/islaidos`, `issaugoti_islaida` (dalys centais, viena transakcija), `lib/islaidos.ts` | TA29, TA30, TA31 |
| R6.2 Išlaidos keitimas ir ištrynimas | tik įvedęs narys (RLS ir `issaugoti_islaida`) | TA32 |
| R6.3 Skolų suvestinė | `lib/skolos.ts` (balansai ir pervedimai), DB vaizdas `nariu_balansai` | TA33, TA50 |
| R7.1 „Pažymėti, kad grąžinau“ | `pazymeti_atsiskaityma` | TA34 |
| R7.2 Atsiskaitymo patvirtinimas ir atmetimas | `atsakyti_i_atsiskaityma` (tik gavėjas) | TA35, TA36 |
| R8.1 Grupės pokalbis | `/keliones/[id]/pokalbis`, Supabase Realtime | TA37, TA38 |
| R8.2 Žinutės ištrynimas | tik savo; lieka „Žinutė ištrinta“ | TA39 |
| P1 Slaptažodžio atkūrimas | `/prisijungti/atkurti`, `/auth/patvirtinti`, lietuviškas laiško šablonas, nuoroda galioja 1 val. | TA40 |
| P2 Paskyros duomenys ir ištrynimas | `/paskyra` (vardas, slaptažodis, ištrynimas – „Buvęs narys“) | TA41 |
| P3 Pranešimai sistemoje ir el. paštu | varpelis ir skaitikliai (`lib/demesys.ts`), laiškai (`lib/pranesimai.ts`) | TA42 |
| P4 Priminimas po 48 val. | `pg_cron` kas valandą → `/api/cron/priminimai` | TA43 |
| P5 Rezervacijų nuorodos | apžvalga „Rezervacijos“ | TA44 |

Visi R ir P reikalavimai įgyvendinti. Rankiniu būdu dar reikia patikrinti „Google“ prisijungimą (TA5), kai bus sukurtas OAuth klientas.

### Nefunkciniai reikalavimai

**Įgyvendinti ir patikrinti testais:**
- N1.1–N1.4 kalba ir formatai (`messages/lt.json`, `lib/formatai.ts`, rikiavimas `localeCompare(…, "lt")`);
- N3.1–N3.4 vienoda sąsaja, telefonas nuo 360 px, WCAG 2.2 AA (axe – TA54, TA53);
- N4.1–N4.4 klaidos prie laukų, patvirtinimo langai, trumpi pranešimai (TA56);
- N5.1–N5.3 greitis (TA49, TA50);
- N6.2–N6.4 transakcijos, apribojimai, būsenos vietoj trynimo;
- N7.1 Nominatim taisyklės, N7.4 išorinės paslaugos sutrikimas (TA57);
- N11.4–N11.6 dvigubas paspaudimas (TA52), balansų suma 0 (TA33), ryšio nutrūkimas (TA57);
- N12.2–N12.8 saugumas (RLS – TA45, TA46; užraktas – TA47; XSS ir SQL injekcija – TA48; kvietimo kodas – TA13);
- N13.1–N13.6 privatumo politika, paskyros ištrynimas, tik būtinieji slapukai, „© OpenStreetMap contributors“, leidžiančios licencijos, jokių mokėjimų;
- N14.2–N14.4 iš anksto užpildytos reikšmės, ≥ 44 × 44 px.

**Netaikoma, nes sistema veikia tik kompiuteryje** (aprašyta README, D4 pažymėti kaip „netikrinta – nėra diegimo“):
- N5.4 – 500 vienu metu prisijungusių naudotojų („Supabase Pro“);
- N6.1 – ES regionas: vietinė DB kompiuteryje;
- N8.1, N8.3 – „Vercel“ talpinimas, bandomosios versijos, .lt domenas;
- N9.3 – automatinis diegimas: GitHub Actions paleidžia testus, bet nediegia;
- N10.2 – planų didinimas;
- N11.1–N11.3 – pasiekiamumas, atsarginės kopijos, atkūrimas;
- N12.1 – HTTPS: vietoje `http://localhost`.

**Organizaciniai** (ne kodo savybės):
- N2.4 – kito komandos nario peržiūra prieš sujungiant;
- N9.1, N9.2 – klaidų registravimas „GitHub Issues“;
- N14.1 – naujas naudotojas be instrukcijos per 3 min. – tikrinama su naudotoju.

N8.2 automatiškai patikrinta tik su Chromium (Playwright).

## 4. Nukrypimai nuo D3

Šias vietas reikia pataisyti D3 dokumente:

1. **Nario šalinimas** (11 maketas, R3.3). Makete Onos (+62,00 €) šalinimo mygtukas aktyvus. Komanda 2026-12-04 nusprendė griežčiau: šalinti galima tik nario, kurio balansas 0,00 € ir kuris neturi laukiančių atsiskaitymų. Todėl Onos mygtukas neaktyvus.
2. **Pašalinto nario grįžimas** (komandos sprendimas 2026-12-05). Pašalintas narys pats grįžti negali. Grįžta tik pagal naują asmeninį kvietimą jo el. paštu, sukurtą po pašalinimo.
3. **Administratorius nėra kelionės narys.** Jis negali kurti kelionių ir prisijungti pagal kvietimą. Kelionių duomenų nemato – tai užtikrina RLS.
4. **`naudotojas.slaptazodzio_maisa`** fiziškai yra `auth.users.encrypted_password` („bcrypt“, tvarko Supabase Auth). Atskiro stulpelio nėra.
5. **Nesėkmingų prisijungimų skaitiklis ir užrakto laikas** (N12.5) laikomi Supabase Auth `app_metadata`. Naujų stulpelių nėra.
6. **Nauji tik apribojimai ir indeksai**, ne stulpeliai ar lentelės:
   - krypties pasiūlymas ≤ 100 simbolių;
   - žinutė ne vien iš tarpų;
   - unikalūs indeksai dvigubam pateikimui: kelionė (organizatorius + pavadinimas), balsuojamas pasiūlymas, rezervacijos nuoroda.
7. **Diegimas.** D2 numatė „Vercel“ ir „Supabase“ debesį (N8.1). Sistema veikia tik kompiuteryje (komandos sprendimas).
8. **Žemėlapio biblioteka** (D2 technologijų sąrašas) – grynas `leaflet` (BSD-2) su savo nedideliu React komponentu, be `react-leaflet`, nes šios licencija (Hippocratic-2.1) nėra leidžianti (N13.5).

Kiti specifikacijos tiesiogiai nenurodyti sprendimai (51) išvardyti README skyriuje „Sprendimai, kurių specifikacija tiesiogiai nenurodo“.

## 5. Testavimo rezultatai

Testai paleisti 2026-12-05 (Windows, Node.js 26, vietinė Supabase, Chromium, gamybinė versija).

| Testavimo atvejai (TA1–TA57) | Kiekis |
|---|---|
| Sėkmingi | 55 |
| Nesėkmingi | 0 |
| Neatlikti – rankiniai | 2 (TA5 „Google“ prisijungimas – reikia OAuth kliento; TA55 kalba ir formatai – visų langų peržiūra, automatinė dalis sėkminga) |

| Automatiniai testai | Sėkmingi | Nesėkmingi | Iš viso | Trukmė |
|---|---|---|---|---|
| Vienetų (Vitest, `npm test`) | 82 | 0 | 82 | 0,1 s |
| API (Vitest + vietinė Supabase, `npm run test:api`) | 57 | 0 | 57 | 12,8 s |
| Naršyklės (Playwright, `npm run test:e2e`) | 103 | 0 | 103 | 181,9 s |
| **Iš viso** | **242** | **0** | **242** | **194,8 s** |

Pastabos:
- TA40 – nuorodos galiojimas 1 val. nustatytas Supabase Auth (`otp_expiry = 3600`), valandos laukimas netikrinamas.
- TA47 – naršyklės teste užraktas sutrumpintas iki 6 s, 15 min. trukmė tikrinama vienetų testu.
- TA54 – automatinė dalis (axe, WCAG 2.2 AA – 14 langų kompiuteryje ir telefone, darbas vien klaviatūra); ekrano skaitytuvu tikrinama rankiniu būdu.
- GitHub Actions kiekvienam push ir PR paleidžia `npm run lint` ir `npm test`.

Visa lentelė (TA, būsena, komentaras) ir kiekvieno automatinio testo rezultatas – [`testu_rezultatai.md`](testu_rezultatai.md). Rezultatų failą sukuria `npx tsx --env-file-if-exists=.env.local scripts/testu-rezultatai.ts`.

## 6. Ekrano nuotraukos

`npm run screenshots` → `docs/screenshots/` (kompiuteris 1440 × 900, telefonas 390 × 844, `deviceScaleFactor: 2`).

| Paveikslas | Failas | Maketas | Kas matoma |
|---|---|---|---|
| 1 pav. Langas „Prisijungimas ir registracija“ | `01_prisijungimas.png` | 09 | svečias atidarė kvietimo nuorodą; registracijos klaida „Šis el. paštas jau užregistruotas“ |
| 2 pav. Langas „Mano kelionės“ | `02_mano_keliones.png` | 10 | Jonas, atidaryta naujos kelionės forma |
| 3 pav. Langas „Kelionės apžvalga“ | `03_keliones_apzvalga.png` | 11 | Jonas (organizatorius), „Kelionė į Romą“ |
| 4 pav. Langas „Pasiūlymai ir balsavimas“ | `04_pasiulymai.png` | 12 | naujo pasiūlymo forma su vietos paieškos rezultatais |
| 5 pav. Langas „Dienų planas“ | `05_dienu_planas.png` | 13 | atidarytas „Navonos aikštė“ redagavimas, žemėlapis |
| 6 pav. Langas „Išlaidos ir skolų suvestinė“ | `06_islaidos.png` | 14 | Tomas pažymėjo, kad grąžino 142,00 € |
| 7 pav. Langas „Grupės pokalbis“ | `07_pokalbis.png` | 15 | linija „Naujos žinutės (2)“, ištrinta Eglės žinutė |
| 8 pav. Langas „Paskyrų administravimas“ | `08_administravimas.png` | 16 | atidarytas blokavimo patvirtinimo langas |
| 9 pav. Sistema telefone | `09a_telefonas_pasiulymai.png`, `09b_telefonas_islaidos.png`, `09c_telefonas_nauja_islaida.png` | 17 | a) Jonas – „Pasiūlymai“; b) Eglė – „Išlaidos“; c) Eglė – „Nauja išlaida“ (100,00 € trims nariams) |

Nuotraukose skaičiai priklauso nuo demonstracinių duomenų ir gali skirtis nuo maketų. Pavyzdžiui:
- administravimo skaitikliai rodo tikrą paskyrų skaičių;
- datos ir laikai skaičiuojami nuo nuotraukų darymo dienos;
- pokalbio dienos žymė – „Šiandien“ arba „Vakar“.

## 7. Bibliotekos ir licencijos (N13.5)

| Biblioteka | Licencija | Paskirtis |
|---|---|---|
| next, react, react-dom | MIT | programa |
| @supabase/supabase-js, @supabase/ssr, supabase (CLI) | MIT | duomenų bazė, prisijungimas, vietinė aplinka |
| tailwindcss, @tailwindcss/turbopack | MIT | stiliai |
| leaflet | BSD-2-Clause | žemėlapis |
| @dnd-kit/core, @dnd-kit/sortable, @dnd-kit/utilities | MIT | tempimas dienų plane |
| lucide-react | ISC | piktogramos |
| zod | MIT | formų patikra |
| nodemailer | MIT-0 | el. laiškai |
| server-only | MIT | serverio modulių apsauga |
| vitest, tsx, eslint, eslint-config-next, @types/* | MIT | testai ir įrankiai |
| typescript, @playwright/test | Apache-2.0 | kalba, naršyklės testai |
| @axe-core/playwright | MPL-2.0 | prieinamumo testai (tik kūrimo priklausomybė) |

Visos licencijos leidžiančios. Viena pastaba: `sharp` (paveikslėlių apdorojimas, Next.js netiesioginė priklausomybė) Windows dvejetainis paketas `@img/sharp-win32-x64` turi `Apache-2.0 AND LGPL-3.0-or-later` licenciją (dinamiškai susiejama libvips biblioteka). LGPL leidžia ją naudoti nepakeistą. Žemėlapio duomenys – © OpenStreetMap contributors (ODbL), priskyrimas rodomas žemėlapyje (N13.4).
