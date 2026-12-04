# Bendrakeleivis – instrukcijos Claude Code

## Kas tai
„Bendrakeleivis“ – lietuviška internetinė sistema draugų grupei, kuri kartu planuoja kelionę: pasiūlymai ir balsavimas, dienų planas su žemėlapiu, bendros išlaidos ir skolų suvestinė, grupės pokalbis. Tai VILNIUS TECH ISPK kompleksinio projekto (grupė PRIf-23/1) 4 dalis: vietoj „Figma“ prototipo programuojame veikiančią sistemą. Analizė ir projektas jau padaryti (D1–D3), todėl **nieko neišgalvok iš naujo – laikykis šio failo ir `docs/`**.

Komanda (Evald German, Naglis Butkevičius, Pijus Zacharka, Romuald Chatkevič) turės kodą paaiškinti dėstytojui, todėl:
- rašyk paprastą, aiškų kodą be perteklinių abstrakcijų;
- sudėtingas vietas (balsavimo rezultatas, išlaidų dalijimas, skolų suvestinė, RLS politikos) komentuok lietuviškai;
- po kiekvieno etapo trumpai lietuviškai paaiškink, ką padarei ir kodėl.

## Šaltiniai (`docs/`)
- `docs/maketai/09_…17_*.png` – D3 maketai: langų išdėstymas ir tekstai. **Prieš kurdamas langą atidaryk jo maketą.** Juodi kvadratėliai su raidėmis (A, B, …) – tik paaiškinimų žymės, jų nerodyk. Rėmeliai su kryželiu – vietos paveikslėliams (užtenka piktogramos ar spalvoto fono).
- `docs/maketai/01_db_modelis.png` – D3 loginis DB modelis; `04–07_*_busenos.png` – būsenų diagramos; `08_sprendimu_medis.png` – balsavimo rezultato taisyklės.
- `docs/maketai/saltiniai/` – maketų HTML/CSS generatorius (tikslūs tekstai ir išdėstymas). Dizainas gali būti gražesnis, bet išdėstymas ir tekstai turi sutapti.
- `docs/reikalavimai.md` – D2 reikalavimai R1.1–R8.2, P1–P5, N1.1–N14.4.
- `docs/testavimo_atvejai.md` – D4 testavimo scenarijai TS1–TS39 ir atvejai TA1–TA57.
- `docs/ekrano_nuotraukos.md` – ekrano nuotraukos D4 dokumentui.

## Technologijos (sutarta D2 – nekeisti)
- **Next.js** (App Router, naujausia stabili versija), **TypeScript**, Node.js LTS, **Tailwind CSS**, ESLint.
- **Supabase**: PostgreSQL (ES regionas), Auth (el. paštas + slaptažodis, „Google“ OAuth), Realtime, eilučių lygio saugumas (RLS). Klientai – `@supabase/ssr` ir `@supabase/supabase-js`. Vietinė aplinka – Supabase CLI (`npx supabase …`, reikia Docker Desktop).
- **Leaflet** (`react-leaflet`, tik kliente, be SSR) su OpenStreetMap plytelėmis; vietų paieška – **Nominatim**.
- **Testai**: Vitest (vienetų ir API), Playwright (E2E), `@axe-core/playwright` (prieinamumas).
- **El. laiškai**: `nodemailer` per SMTP. Vietoje – Supabase CLI pašto dėžutė Mailpit (SMTP `localhost:54325`, naršyklėje `http://localhost:54324`); gamyboje – bet kuri SMTP paslauga.
- Kodas – **GitHub**. **Sistema veikia ir tikrinama tik kompiuteryje** (vietinė Supabase per Supabase CLI). Į Vercel ir Supabase debesį nediegiama, Vercel nustatymų (`vercel.json`, Vercel Cron) nekurti.
- Kitas bibliotekas dėk tik tada, kai jos sutaupo daug kodo (pvz., `zod` formoms, `@dnd-kit` tempimui, `lucide-react` piktogramoms). Visos – su leidžiančiomis licencijomis (N13.5).

## Komandos (pavadinimai privalomi – jie įrašyti D4 dokumente)
| Komanda | Paskirtis |
|---|---|
| `npm run dev` | paleidžia sistemą kūrimo režimu (http://localhost:3000) |
| `npm run build` | sukompiliuoja gamybinę versiją |
| `npm run lint` | ESLint |
| `npm test` | vienetų testai (Vitest) |
| `npm run test:api` | API testai: RLS, apribojimai, priminimai (reikia veikiančios vietinės Supabase) |
| `npm run test:e2e` | naršyklės testai (Playwright) |
| `npm run seed` | demonstracinės paskyros ir duomenys (galima leisti kelis kartus – rezultatas tas pats) |
| `npm run screenshots` | ekrano nuotraukos į `docs/screenshots/` |

Paleidimas kompiuteryje (taip parašyta D4): `npm install` → `npx supabase start` → `.env.example` nukopijuoti į `.env.local` ir įrašyti raktus → `npm run seed` → `npm run dev`.

## Aplinkos kintamieji (`.env.example` – be tikrų reikšmių)
- Supabase adresas ir raktai (pavadinimus imk iš dabartinės Supabase dokumentacijos, pvz., `NEXT_PUBLIC_SUPABASE_URL`, viešas raktas `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` arba `…ANON_KEY`, serverio raktas `SUPABASE_SECRET_KEY` arba `…SERVICE_ROLE_KEY`).
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`.
- `NEXT_PUBLIC_SITE_URL` (kvietimo nuorodoms), `CRON_SECRET` (priminimų užduočiai), `PRIMINIMU_URL` (kur `pg_cron` kviečia užduotį; `npm run seed` įrašo į Supabase Vault), `NOMINATIM_USER_AGENT` (pvz., `Bendrakeleivis/1.0 (kontaktinis el. paštas)`).
- Slapti raktai – tik aplinkos kintamuosiuose, niekada kode ar GitHub (N12.7). `.env.local` – `.gitignore`.

## Rolės ir teisės
- **Svečias** – registruojasi, prisijungia, gali atidaryti kvietimo nuorodą.
- **Dalyvis** (`naryste.role = 'dalyvis'`) – mato savo kelionę, siūlo, balsuoja, rašo žinutes, registruoja išlaidas, mato planą ir skolas, atsiskaito. Keisti ir šalinti gali tik savo pasiūlymus (kol balsuojama), savo įvestas išlaidas ir savo žinutes.
- **Organizatorius** (`naryste.role = 'organizatorius'`) – viskas, ką gali dalyvis, ir dar: kuria kelionę, kviečia, šalina narius, tvarko dienų planą ir rezervacijų nuorodas, sprendžia lygiąsias, užbaigia kelionę.
- **Administratorius** (`naudotojas.sistemos_role = 'administratorius'`) – tik paskyrų sąrašas, paieška ir blokavimas. **Kelionių, pokalbių ir kitų kelionės duomenų nemato** – tai turi riboti RLS, ne tik sąsaja.
- Teisės tikrinamos trimis lygiais: sąsaja rodo tik leidžiamus veiksmus → serverio veiksmas tikrina teises → RLS politikos ir Postgres funkcijos duomenų bazėje (N12.3, N12.4).

## Duomenų bazė (pagal D3 loginį modelį – pavadinimai privalomi)
Lentelių ir stulpelių pavadinimai be lietuviškų raidžių, kaip `docs/maketai/01_db_modelis.png`. Migracijos – `supabase/migrations/*.sql`. RLS įjungta **visose** lentelėse.

| Lentelė | Stulpeliai |
|---|---|
| `naudotojas` | `id` (uuid PK = `auth.users.id`), `vardas`, `el_pastas` (unikalus; ištrynus – NULL), `sistemos_role` (`naudotojas`/`administratorius`), `registracijos_data`, `paskutinis_prisijungimas`, `busena` (`aktyvi`/`uzblokuota`/`istrinta`), `blokavimo_data` |
| `kelione` | `id`, `pavadinimas`, `organizatorius_id`, `kryptis` (NULL), `pradzios_data`, `pabaigos_data` (NULL, kol neišrinktos; pabaiga ≥ pradžia), `busena` (`planuojama`/`uzbaigta`), `uzbaigimo_data` |
| `rezervacijos_nuoroda` | `id`, `kelione_id`, `pavadinimas`, `nuoroda` |
| `naryste` | PK (`kelione_id`, `naudotojas_id`), `role` (`organizatorius`/`dalyvis`), `prisijungimo_data`, `busena` (`aktyvi`/`pasalintas`) |
| `kvietimas` | `id`, `kelione_id`, `kodas` (unikalus), `el_pastas` (NULL), `galiojimo_data` |
| `pasiulymas` | `id`, `kelione_id`, `autorius_id`, `tipas` (`vieta`/`kryptis`/`datos`), `reiksme`, `komentaras`, `platuma`, `ilguma`, `diena`, `busena` (`balsuojama`/`priimtas`/`atmestas`/`istrintas`), `sukurta` |
| `balsas` | PK (`pasiulymas_id`, `naudotojas_id`), `reiksme` (`uz`/`pries`) |
| `dienu_plano_irasas` | `id`, `kelione_id`, `pasiulymas_id` (unikalus), `diena`, `eiles_nr`, `vieta`, `laikas` (NULL) |
| `islaida` | `id`, `kelione_id`, `mokejo_id`, `ivede_id`, `suma` numeric(10,2) CHECK > 0, `aprasymas`, `data` |
| `islaidos_dalis` | PK (`islaida_id`, `naudotojas_id`), `suma` numeric(10,2) |
| `atsiskaitymas` | `id`, `kelione_id`, `moketojas_id`, `gavejas_id`, `suma` CHECK > 0, `data`, `busena` (`laukia`/`patvirtintas`/`atmestas`) |
| `pokalbio_zinute` | `id`, `kelione_id`, `autorius_id`, `tekstas` (CHECK 1–1000 simbolių), `issiusta`, `busena` (`matoma`/`istrinta`) |

- `tipas = 'vieta'` reiškia „vieta ar veikla“: `reiksme` – pavadinimas, `diena` privaloma (≥ 1), `platuma`/`ilguma` – jei vieta rasta žemėlapyje. `kryptis`: `reiksme` – miestas. `datos`: `reiksme` – ISO intervalas `YYYY-MM-DD/YYYY-MM-DD`.
- D3 atributas `naudotojas.slaptazodzio_maisa` fiziškai yra `auth.users.encrypted_password` („bcrypt“) – atskiro stulpelio nekurk, bet README tai paminėk.
- Būsenų reikšmės DB – mažosiomis raidėmis be diakritikų; sąsajoje rodomos lietuviškos etiketės iš kalbos failo („Užblokuota“, „Laukia patvirtinimo“ ir t. t.).
- Fiziškai netrinami: paskyros, narystės, pasiūlymai, žinutės – keičiama `busena` (N6.4). Trinami: išlaida su dalimis (R6.2), dienų plano įrašas (R5.3), rezervacijos nuoroda.
- Kelių žingsnių veiksmai – **Postgres funkcijos, kviečiamos per `rpc`** (viena transakcija, teisės tikrinamos viduje pagal `auth.uid()`): balsavimas su rezultato nustatymu, išlaida su dalimis (N6.2), atsiskaitymo pažymėjimas ir tvirtinimas, nario šalinimas, kelionės užbaigimas, prisijungimas pagal kvietimą.
- Narių balansai gali būti SQL vaizdas (`security_invoker = true`), o pervedimų sudarymas – TypeScript funkcija `lib/skolos.ts`.
- **Jei kam nors reikia naujo stulpelio ar lentelės – pirma paklausk.** Jei pridėsi, įrašyk į README skyrių „Nukrypimai nuo D3“ (tai reikės pataisyti D3 dokumente).

## Verslo taisyklės (testai jas tikrina)
1. **Registracija:** vardas, el. paštas (unikalus), slaptažodis ≥ 8 simbolių, sutikimas su privatumo politika (N13.1). Naudotojo įrašą `naudotojas` sukuria DB trigeris, kai atsiranda `auth.users` eilutė (taip pat ir pirmą kartą prisijungus su „Google“ – vardas ir el. paštas iš „Google“).
2. **Prisijungimas:** el. paštu arba „Google“. Užblokuotas (`busena = 'uzblokuota'`) neprisijungia – blokuodamas nustatyk ir Supabase Auth `ban_duration`. Sėkmingai prisijungus atnaujinamas `paskutinis_prisijungimas`.
3. **5 nesėkmingi bandymai iš eilės → 15 min. užraktas** (N12.5). Bandymų skaičių ir užrakto laiką laikyk `auth.users` `app_metadata` (per administratoriaus API), kad nereikėtų keisti D3 modelio. Tikrink serverio veiksme prieš `signInWithPassword`. Testui turi būti galima užraktą sutrumpinti.
4. **Slaptažodžio atkūrimas** – Supabase Auth laiškas, nuoroda galioja 1 val. (`otp_expiry = 3600`).
5. **Paskyros ištrynimas (P2):** tik pats naudotojas, su patvirtinimu: `busena = 'istrinta'`, `vardas = 'Buvęs narys'`, `el_pastas = NULL`, auth paskyra pašalinama. Jo išlaidos, balsai ir žinutės lieka (todėl `naudotojas.id` neturi FK su `ON DELETE CASCADE` į `auth.users`).
6. **Kelionė:** sukūręs naudotojas tampa organizatoriumi. Kryptis ir datos nebūtinos. Sukūrus iškart parodoma kvietimo nuoroda. Užbaigus (`uzbaigta`) viskas tik peržiūrai – jokių pakeitimų, įskaitant pokalbį. Jei kieno nors balansas ≠ 0 – prieš užbaigiant perspėti. Kelionė neištrinama.
7. **Kvietimas:** nuoroda `/k/<kodas>`; kodas – 16 atsitiktinių simbolių `[A-Za-z0-9]` iš kriptografiškai saugaus generatoriaus (N12.8); galioja 7 dienas. Jei nurodytas el. paštas – siunčiamas lietuviškas laiškas. Atidarius neprisijungus – prisijungimo ir registracijos langas su juosta „X kviečia jus į kelionę „…“ (N nariai)“; prisijungęs ar užsiregistravęs naudotojas iškart tampa dalyviu. Pasibaigęs – „Kvietimas nebegalioja“.
8. **Nario šalinimas:** tik organizatorius, su patvirtinimu. Pašalinti galima tik nario, kurio balansas = 0 ir kuris neturi laukiančių atsiskaitymų (nei kaip mokėtojas, nei kaip gavėjas); kitaip mygtukas neaktyvus (komandos sprendimas 2026-12-04 – 11 makete Onos (+62 €) šiukšliadėžė aktyvi, dabar ne). Pašalintas narys kelionės nebemato, jo įrašai lieka.
9. **Pasiūlymai:** vieta ar veikla, kryptis, datos. Kryptį ar datas siūlyti galima, kol jos neišrinktos (jei organizatorius jas nurodė kurdamas – jau išrinktos). Autorius keičia ar trina savo pasiūlymą, kol `busena = 'balsuojama'`. Pateikus – pranešimas nariams.
10. **Balsavimas už vietą ar veiklą:** balsuoja visi aktyvūs nariai (ir autorius); vienas balsas, keisti negalima (PK + UI). Kai balsavo visi: „už“ > pusė visų balsų → `priimtas` ir **automatiškai** įrašomas į dienų planą (nurodytos dienos gale, `eiles_nr = max + 1`, `vieta = reiksme`); kitaip → `atmestas`. Pvz., 3:1 – priimtas, 2:2 – atmestas.
11. **Krypties ir datų balsavimas:** kiekvienas narys balsuoja už **vieną** to tipo variantą (balsas `uz` prie pasirinkto varianto; antrą kartą to paties tipo balsuoti negalima). Kai balsavo visi: daugiausia balsų surinkęs variantas → `priimtas` ir įrašomas į `kelione` (`kryptis` arba `pradzios_data`/`pabaigos_data`), kiti → `atmestas`. Lygiosios → organizatoriui parodomas pasirinkimas tarp lygiųjų variantų (iki tol `balsuojama`).
12. Rezultatas perskaičiuojamas po kiekvieno balso ir pasikeitus aktyvių narių skaičiui (prisijungus ar pašalinus narį).
13. **Dienų planas:** tvarką (tempimu), dieną ir laiką keičia bei veiklas šalina tik organizatorius. Visos dienos viename sąraše su filtru pagal dieną; žemėlapyje tie patys numeriai ir linija lankymo tvarka; skirtingų dienų žymekliai skiriasi.
14. **Išlaida:** suma > 0; mokėtojas – kelionės narys (pagal nutylėjimą pats naudotojas); dalijama lygiai tarp pasirinktų narių (pagal nutylėjimą – visi aktyvūs). Skaičiuok **centais**: dalis = floor(suma / n), likę centai po 1 skiriami pirmiesiems nariams pagal narių sąrašo tvarką (narystės prisijungimo data, tada `id`). Pvz., 100,00 € / 3 = 33,34 + 33,33 + 33,33. Formoje dalys rodomos iš karto. Keisti ir trinti gali tik `ivede_id`.
15. **Balansas** = sumokėta − tenkanti dalis + pervesta − gauta (tik `patvirtintas` atsiskaitymai). Balansų suma visada 0 (N11.5). Suvestinė nesaugoma – skaičiuojama kiekvieną kartą. **Pervedimai:** kol yra skolų, daugiausia skolingas narys moka tam, kuriam turi būti grąžinta daugiausia, suma = mažesnioji iš dviejų. Demonstraciniais duomenimis turi gautis: Jonas +142,00, Ona +62,00, Eglė −26,00, Tomas −178,00; Tomas → Jonas 142,00, Tomas → Ona 36,00, Eglė → Ona 26,00.
16. **Atsiskaitymas:** skolininkas prie siūlomo pervedimo spaudžia „Pažymėti, kad grąžinau“ ir įveda sumą (galima dalis; suma ≤ siūlomas pervedimas minus to paties skolininko ir gavėjo laukiantys atsiskaitymai) → `laukia` + pranešimas gavėjui. Patvirtinti arba atmesti gali **tik gavėjas**. Pinigų sistema neperveda.
17. **Pokalbis:** 1–1000 simbolių, skaitiklis „0 / 1000“; savo žinutės dešinėje, kitų – kairėje su vardu; linija „Naujos žinutės (N)“; naujos žinutės atsiranda be perkrovimo per ≤ 2 s (Realtime); ištrinti galima tik savo – lieka „Žinutė ištrinta“. Tekstas visada rodomas kaip tekstas (jokio `dangerouslySetInnerHTML`).
18. **Pranešimai (P3):** sistemoje – varpelis viršuje ir skaitikliai prie skirtukų (laukiantys balsavimai, laukiantys patvirtinimai, naujos žinutės); el. paštu – nauji pasiūlymai, balsavimo rezultatai, atsiskaitymai (ne žinutės). Sistemos pranešimai skaičiuojami iš esamų duomenų (pranešimų lentelės modelyje nėra); naujų žinučių skaitiklis – pagal paskutinės matytos žinutės laiką naršyklės `localStorage`.
19. **Priminimas (P4):** periodinė užduotis kas valandą (Supabase `pg_cron` + `pg_net`, kviečiantis `/api/cron/priminimai` su `CRON_SECRET`) siunčia laišką nebalsavusiems apie pasiūlymus, kurių `sukurta` buvo prieš 48–49 val. – taip kiekvienas priminimas išsiunčiamas vieną kartą be papildomo stulpelio. Užduotį turi būti galima paleisti ir ranka (testui TA43).
20. **Rezervacijų nuorodos (P5):** prideda ir šalina organizatorius, mato visi nariai.
21. **Vietų paieška (N7.1):** tik paspaudus „Ieškoti“ (jokio automatinio užbaigimo), per savo serverio maršrutą `/api/vietos?q=…` su `User-Agent` antrašte ir riba ≤ 1 užklausa/s. Žemėlapyje visada „© OpenStreetMap contributors“ (N13.4).
22. **Išorinės paslaugos sutrikimas (N7.4):** jei laiško išsiųsti nepavyko, pats veiksmas vis tiek atliekamas, naudotojui parodomas pranešimas, klaida įrašoma į žurnalą, bandoma iš naujo iki 3 kartų.
23. **Dublikatai (N11.4):** mygtukas išjungiamas, kol vyksta užklausa; serveris neleidžia sukurti to paties įrašo du kartus.

## Sąsaja
- Visi tekstai lietuviški, be angliškų žodžių, laikomi `messages/lt.json` (N1.1, N10.3). Datos `2027-06-10`, laikas `14:30`, sumos `12,50 €` (`Intl.NumberFormat('lt-LT', { style: 'currency', currency: 'EUR' })`), neigiamos sumos su „−“. Rikiavimas – `localeCompare(…, 'lt')`.
- Maršrutai: `/prisijungti` (prisijungimas ir registracija viename lange), `/k/[kodas]`, `/keliones` (Mano kelionės), `/keliones/[id]` (Apžvalga), `/keliones/[id]/pasiulymai`, `/keliones/[id]/planas`, `/keliones/[id]/islaidos`, `/keliones/[id]/pokalbis`, `/paskyra` (P2), `/admin/paskyros`, `/privatumas`.
- Viršutinė juosta: „Bendrakeleivis“, „Mano kelionės“, varpelis su skaičiumi, naudotojo meniu (Paskyra, Atsijungti). Kelionės antraštė: pavadinimas, būsena, eilutė „Kryptis: … · datos … · N nariai“, narių inicialai, „+ Pakviesti“. Skirtukai „Apžvalga“, „Pasiūlymai“, „Dienų planas“, „Išlaidos“, „Pokalbis“ su skaitikliais.
- Telefone (< 768 px): skirtukai – apatinė juosta, pagrindinis veiksmas – apvalus „+“ (17 maketas); veikia nuo 360 px be horizontalaus slinkimo; paspaudžiami elementai ≥ 44 × 44 px (N14.4).
- WCAG 2.2 AA: kontrastas ≥ 4,5:1, viskas pasiekiama klaviatūra, `alt` paveikslėliams, `label` laukams.
- Klaida – prie lauko, pasakant, ką pataisyti („Įveskite sumą, didesnę už 0“), įvesti duomenys lieka. Po sėkmės – trumpas patvirtinimas („Išlaida išsaugota“). Prieš negrįžtamus veiksmus – patvirtinimo langas. Jokių „Error 500“ – „Nepavyko išsaugoti, bandykite dar kartą“. Informaciniai, įspėjamieji ir klaidų pranešimai skiriasi spalva ir piktograma.
- Šalinimas visur žymimas šiukšliadėže (N3.3). Rodyk tik tuos veiksmus, kuriuos rolei leidžia teisės.
- Tik būtinieji slapukai (sesija), jokios analitikos (N13.3).
- Nutrūkus ryšiui – pranešimas, atsiradus – duomenys atnaujinami (N11.6).

## Demonstraciniai duomenys (`npm run seed`)
Turi atkurti maketų būseną. Slaptažodis visoms paskyroms vienodas – nurodyk README.
- Paskyros: `jonas@example.com` (Jonas), `ona@example.com` (Ona), `tomas@example.com` (Tomas), `egle@example.com` (Eglė), `admin@example.com` (Administratorius, `sistemos_role = administratorius`), taip pat Lina, Mantas, Rūta, Agnė (`…@example.com`), Petras (užblokuotas 2026-11-01) ir viena ištrinta („Buvęs narys“).
- **„Kelionė į Romą“**: organizatorius Jonas; dalyviai Ona, Tomas, Eglė. Kryptis Roma išrinkta balsuojant (Roma 3, Barselona 1). Datos renkamos: `2027-06-10/2027-06-17` (balsavo Ona, Tomas) ir `2027-07-01/2027-07-08` (Eglė); Jonas dar nebalsavo.
- Vietos: Koliziejus (2 d., siūlo Ona, „Bilietus geriau pirkti iš anksto.“, už – Ona, Tomas), Vatikano muziejai (3 d., siūlo Jonas, už – Jonas, prieš – Tomas). Priimti ir plane: Trevi fontanas (1 d., 09:00, pasiūlė Eglė), Ispaniški laiptai (1 d., 11:00, Tomas), Navonos aikštė (1 d., 15:00, Jonas), Panteonas (2 d., 10:00, Ona). Atmestas: Vakarinė ekskursija motoroleriais (už 1, prieš 3). Koordinatės – tikros.
- Išlaidos: 2026-11-10 „Apgyvendinimas“ 320,00 € (mokėjo Jonas, 4 nariams), 2026-11-12 „Skrydžio bilietai“ 240,00 € (Ona; Jonas, Ona, Tomas), 2026-11-14 „Bilietai į Koliziejų“ 72,00 € (Eglė, 4 nariams). Atsiskaitymas Tomas → Jonas 142,00 € (`laukia`).
- Rezervacijos: „Apgyvendinimas – Via Nazionale 12“ (booking.com/…), „Skrydis Vilnius–Roma“ (ryanair.com/…).
- Pokalbis: Ona 10:42 „Gal 2 dieną einame į Koliziejų? Pridėjau pasiūlymą.“, Tomas 10:45 „Puiku, jau balsavau „už“.“, Jonas 10:47 „Apgyvendinimą užsakiau – nuorodą įdėjau apžvalgoje.“, Eglė 10:50 (ištrinta), Eglė 10:52 „Aš už liepos datas – birželį dirbu.“
- **„Savaitgalis prie jūros“**: organizatorė Lina, nariai Mantas, Rūta, Agnė, Jonas; kryptis ir datos renkamos. **„Kelionė į Rygą“**: užbaigta, Ryga, 2026-08-01–2026-08-03, nariai Jonas ir Ona.

## Testai
- Testų sąrašas – `docs/testavimo_atvejai.md`. **Kiekvieno automatinio testo pavadinimas prasideda TA numeriu** (`test('TA21 Pasiūlymo priėmimas', …)`).
- Vienetų (`tests/unit`): išlaidos dalijimas, balansai, pervedimai, balsavimo rezultatas, kvietimo kodas, formatai, suvestinės greitis (30 narių, 500 išlaidų < 1 s).
- API (`tests/api`): supabase-js su demonstracinėmis paskyromis prieš vietinę Supabase – RLS (ne narys, administratorius), rolių teisės, DB apribojimai, svetimas tvirtinimas, priminimų užduotis.
- E2E (`tests/e2e`): Playwright. Laiškai tikrinami per Mailpit API (`http://localhost:54324`). Vietų paieškos atsakymai imituojami (`page.route` į `/api/vietos`) – iš testų į Nominatim nesikreipiama. Realaus laiko testai – du naršyklės kontekstai.
- Testai neturi priklausyti nuo vykdymo tvarkos: kiekvienas failas atkuria demonstracinius duomenis arba susikuria savo kelionę ir paskyras.
- Baigęs sukurk `docs/testu_rezultatai.md` (TA, būsena, komentaras), rankinius atvejus pažymėk „Neatliktas – rankinis“.
- GitHub Actions: `npm run lint` ir `npm test` kiekvienam push ir PR (N9.3).

## Ekrano nuotraukos
`npm run screenshots` – pagal `docs/ekrano_nuotraukos.md` (failų pavadinimai privalomi).

## Darbo eiga
Dirbk etapais. Po kiekvieno: `npm run lint`, testai, commit (žinutė lietuviškai), trumpa santrauka lietuviškai. Jei naudojame GitHub – kiekvienas etapas atskiroje šakoje su PR (N2.4).
0. Peržiūrėk maketus ir `docs/`, pateik planą ir pasakyk, ką turiu įdiegti ar susikurti.
1. Karkasas: Next.js + TypeScript + Tailwind + ESLint, kalbos failas, bendras išdėstymas (viršutinė juosta, kelionės antraštė, skirtukai, telefono apatinė juosta), Supabase klientai, `.env.example`, README. (Jei `create-next-app` nesutinka su netuščiu aplanku – sukurk laikiname aplanke ir perkelk.)
2. Duomenų bazė: migracijos, apribojimai, RLS, Postgres funkcijos, trigeris, `npm run seed`, API testai RLS.
3. Paskyros: registracija, prisijungimas („Google“ – kai sukonfigūruosime), užraktas, slaptažodžio atkūrimas, paskyros puslapis, administravimas.
4. Kelionės: „Mano kelionės“, kūrimas, apžvalga, kvietimai, rezervacijos, narių šalinimas, užbaigimas.
5. Pasiūlymai ir balsavimas: vietos paieška ir žemėlapis, krypties ir datų apklausos, lygiosios.
6. Dienų planas.
7. Išlaidos, suvestinė, atsiskaitymai.
8. Pokalbis, realaus laiko atnaujinimai, pranešimai, el. laiškai, priminimų užduotis.
9. Telefono vaizdas, prieinamumas, pranešimai ir patvirtinimai, greitis.
10. Visi testai, `docs/testu_rezultatai.md`, `npm run screenshots`, GitHub Actions, README su paleidimu kompiuteryje ir `docs/D4_ataskaitai.md` (be Vercel nuorodos).

## Ko nedaryti
- Nekurk funkcijų, kurios sąmoningai atmestos D3: atstumų ir kelionės laiko skaičiavimo, nelygaus išlaidų dalijimo, balsavimo už kelis variantus, asmeninių žinučių „vienas su vienu“, mokėjimų.
- Nekeisk DB pavadinimų, komandų pavadinimų ir verslo taisyklių be klausimo.
- Nenaudok Nominatim automatinio užbaigimo ir nesikreipk į jį iš testų.
- Nedėk slaptų raktų į kodą ar GitHub; nesiųsk tikrų laiškų iš testų.

## Kai baigsi
Sukurk `docs/D4_ataskaitai.md`: GitHub nuoroda, kas įgyvendinta (pagal R ir P), nukrypimai nuo D3, testų suvestinė (sėkmingi, nesėkmingi, neatlikti), ekrano nuotraukų sąrašas. Iš jo bus užbaigtas D4 dokumentas.
