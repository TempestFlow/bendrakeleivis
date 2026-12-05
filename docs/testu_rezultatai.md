# Testų rezultatai

Sugeneruota 2026-12-05 07:45 scenarijumi `scripts/testu-rezultatai.ts` (žr. README „Testai ir rezultatai“).
Aplinka: kompiuteris su Windows, Node.js 26.14.0, vietinė Supabase (Supabase CLI, Docker), Chromium (Playwright), gamybinė versija (`next build` + `next start`).
Testavimo atvejai – [`docs/testavimo_atvejai.md`](testavimo_atvejai.md).

## Suvestinė

**Testavimo atvejai TA1–TA57:** sėkmingi 55, nesėkmingi 0, neatlikti 2 (iš 57).

| Automatiniai testai | Sėkmingi | Nesėkmingi | Praleisti | Iš viso | Trukmė |
|---|---|---|---|---|---|
| Vienetų (Vitest) | 82 | 0 | 0 | 82 | 0,1 s |
| API (Vitest) | 57 | 0 | 0 | 57 | 12,8 s |
| Naršyklės (Playwright) | 103 | 0 | 0 | 103 | 181,9 s |
| **Iš viso** | **242** | **0** | **0** | **242** | **194,8 s** |

## Testavimo atvejai

Komentare – kiek automatinių testų kiekvienos rūšies tikrina atvejį ir bendra jų trukmė.

| TA | Būsena | Komentaras |
|---|---|---|
| TA1 – Registracija su teisingais duomenimis | Sėkmingas | Vienetų 1, API 1, E2E 1 · 0,6 s |
| TA2 – Registracija su užimtu el. paštu ir trumpu slaptažodžiu | Sėkmingas | Vienetų 1, E2E 1 · 0,5 s |
| TA3 – Prisijungimas el. paštu | Sėkmingas | Vienetų 1, E2E 2 · 0,7 s |
| TA4 – Neteisingas slaptažodis | Sėkmingas | Vienetų 1, E2E 2 · 0,9 s |
| TA5 – Pirmas prisijungimas su „Google“ | Neatliktas – rankinis | Rankinis – patikrinti su tikra „Google“ paskyra, įjungus OAuth klientą (README „Paskyros ir prisijungimas“). |
| TA6 – Paskyrų paieška | Sėkmingas | API 1, E2E 2 · 1,8 s |
| TA7 – Paskyros blokavimas | Sėkmingas | E2E 1 · 1,1 s |
| TA8 – Kelionė be krypties ir datų | Sėkmingas | Vienetų 1, API 1, E2E 1 · 2,0 s |
| TA9 – Neteisingos datos | Sėkmingas | Vienetų 2, API 1, E2E 1 · 1,6 s |
| TA10 – Kelionių sąrašas ir apžvalga | Sėkmingas | Vienetų 1, E2E 1 · 1,6 s |
| TA11 – Kelionės užbaigimas | Sėkmingas | API 3, E2E 2 · 3,3 s |
| TA12 – Kvietimas el. paštu | Sėkmingas | E2E 1 · 1,8 s |
| TA13 – Kvietimo kodas | Sėkmingas | Vienetų 2, API 1 · 0,0 s |
| TA14 – Prisijungimas pagal kvietimą | Sėkmingas | API 1, E2E 2 · 2,4 s |
| TA15 – Nebegaliojantis kvietimas | Sėkmingas | API 1, E2E 1 · 1,7 s |
| TA16 – Nario šalinimas | Sėkmingas | API 3, E2E 1 · 3,5 s |
| TA17 – Vietos pasiūlymas | Sėkmingas | Vienetų 4, E2E 1 · 3,7 s |
| TA18 – Krypties siūlymas po išrinkimo | Sėkmingas | Vienetų 2, API 2, E2E 1 · 1,9 s |
| TA19 – Vietos paieška | Sėkmingas | Vienetų 2, E2E 1 · 2,8 s |
| TA20 – Pasiūlymo keitimas ir ištrynimas | Sėkmingas | API 1, E2E 1 · 2,4 s |
| TA21 – Pasiūlymo priėmimas | Sėkmingas | Vienetų 4, API 2, E2E 1 · 3,3 s |
| TA22 – Lygūs balsai | Sėkmingas | Vienetų 2, API 1 · 0,1 s |
| TA23 – Pakartotinis balsas | Sėkmingas | API 2, E2E 1 · 2,5 s |
| TA24 – Datų išrinkimas | Sėkmingas | Vienetų 4, API 1, E2E 1 · 2,3 s |
| TA25 – Lygiosios | Sėkmingas | Vienetų 2, API 2, E2E 1 · 3,2 s |
| TA26 – Įtraukimas į dienų planą | Sėkmingas | E2E 1 · 2,2 s |
| TA27 – Plano peržiūra | Sėkmingas | Vienetų 3, E2E 1 · 1,7 s |
| TA28 – Plano keitimas | Sėkmingas | Vienetų 2, API 1, E2E 2 · 5,8 s |
| TA29 – Išlaida visiems nariams | Sėkmingas | Vienetų 1, API 1, E2E 1 · 3,0 s |
| TA30 – Apvalinimas iki cento | Sėkmingas | Vienetų 3, API 1 · 1,2 s |
| TA31 – Neteisinga suma | Sėkmingas | Vienetų 2, E2E 1 · 1,9 s |
| TA32 – Išlaidos keitimas | Sėkmingas | API 2, E2E 2 · 5,3 s |
| TA33 – Skolų suvestinė | Sėkmingas | Vienetų 2, API 2, E2E 1 · 3,5 s |
| TA34 – Dalinis grąžinimas | Sėkmingas | Vienetų 2, API 1, E2E 1 · 3,7 s |
| TA35 – Atsiskaitymo patvirtinimas | Sėkmingas | Vienetų 1, API 1, E2E 1 · 2,6 s |
| TA36 – Svetimas tvirtinimas ir atmetimas | Sėkmingas | Vienetų 1, API 1, E2E 1 · 3,5 s |
| TA37 – Žinutės siuntimas | Sėkmingas | E2E 2 · 4,7 s |
| TA38 – Žinutės ilgis | Sėkmingas | Vienetų 1, API 1, E2E 1 · 1,7 s |
| TA39 – Žinutės ištrynimas | Sėkmingas | API 1, E2E 1 · 2,8 s |
| TA40 – Slaptažodžio atkūrimas | Sėkmingas | Vienetų 1, E2E 1 · 1,4 s · Nuorodos galiojimas 1 val. – Supabase Auth nustatymas `otp_expiry = 3600` (supabase/config.jsonc); valandos laukimas testu netikrinamas. |
| TA41 – Paskyros keitimas ir ištrynimas | Sėkmingas | E2E 2 · 2,3 s |
| TA42 – Pranešimai | Sėkmingas | Vienetų 7, E2E 3 · 10,3 s |
| TA43 – Priminimas po 48 val. | Sėkmingas | Vienetų 5, API 1, E2E 1 · 1,2 s |
| TA44 – Rezervacijos nuoroda | Sėkmingas | Vienetų 1, API 1, E2E 1 · 2,9 s |
| TA45 – Ne nario prieiga | Sėkmingas | API 4, E2E 1 · 1,7 s |
| TA46 – Rolių teisės | Sėkmingas | API 8 · 0,3 s |
| TA47 – Prisijungimo sustabdymas | Sėkmingas | Vienetų 3, E2E 1 · 8,4 s · E2E užraktas sutrumpintas iki 6 s (`LOGIN_LOCK_MINUTES=0.1`); 15 min. trukmė tikrinama vienetų testu. |
| TA48 – XSS ir SQL injekcija | Sėkmingas | Vienetų 3, API 1, E2E 2 · 3,4 s |
| TA49 – Puslapių ir veiksmų greitis | Sėkmingas | E2E 2 · 3,4 s |
| TA50 – Suvestinės greitis | Sėkmingas | Vienetų 1 · 0,0 s |
| TA51 – Realaus laiko atnaujinimai | Sėkmingas | E2E 1 · 4,4 s |
| TA52 – Dvigubas paspaudimas ir apribojimai | Sėkmingas | API 6, E2E 1 · 3,0 s |
| TA53 – Telefono ekranas | Sėkmingas | E2E 8 · 12,5 s |
| TA54 – Prieinamumas | Sėkmingas | E2E 30 · 32,2 s · Automatinė dalis – axe (WCAG 2.2 AA) 14 langų ir darbas vien klaviatūra; ekrano skaitytuvas – rankinis. |
| TA55 – Kalba ir formatai | Neatliktas – rankinis | Rankinis – peržiūrėti visus langus. Automatinė dalis (formatai, lietuviški klaidų pranešimai, kalbos failas) – vienetų testai. Automatiniai testai: Vienetų 13, sėkmingi. |
| TA56 – Pranešimai ir patvirtinimai | Sėkmingas | E2E 4 · 12,0 s |
| TA57 – Žemėlapis ir paslaugos sutrikimas | Sėkmingas | E2E 3 · 7,8 s |

## Visi automatiniai testai

| Testas | Rūšis | Failas | Būsena | Trukmė |
|---|---|---|---|---|
| TA21 3:1 – pasiūlymas priimamas (3 > 2) | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA22 2:2 – pasiūlymas atmetamas (už ne daugiau nei pusė) | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA22 Balsavo ne visi – balsavimas tęsiasi | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA21 Koliziejus: už Ona ir Tomas, nebalsavo Jonas ir Eglė | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA21 Pašalinto nario balsas nebeskaičiuojamas, kol balsuojama | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA24 3 už pirmą, 1 už antrą – laimi pirmas | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA25 2:2 – lygiosios tarp abiejų variantų | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA24 Balsavo 3 iš 4 – apklausa vyksta | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA24 Demonstracinės datos Jonui: balsavo 3 iš 4, Jonas dar nebalsavo | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA18 Kryptis Roma – išrinkta balsuojant (3 iš 4 balsų) | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA21 Filtrai Jonui: Visi 7, Laukia mano balso 1, Priimti 4, Atmesti 1 | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA43 Priminimas nebalsavusiems – po 48 val. | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA17 Dienų pasirinkimas: kelionės trukmė arba 14, kol datos neišrinktos | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA17 Vieta su koordinatėmis ir komentaru | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA17 Vieta be koordinačių (paieška neveikė) – leidžiama | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA17 Vietai privalomi pavadinimas ir diena – klaidos prie laukų | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA24 Datos: ISO intervalas, pabaiga ne ankstesnė už pradžią | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA18 Kryptis: miestas privalomas, koordinatės neįrašomos | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA19 Per trumpa ar tuščia užklausa nesiunčiama | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA19 Nominatim atsakymas paverčiamas, netinkami įrašai praleidžiami | Vienetų | `tests/unit/balsavimas.test.ts` | Sėkmingas | 0,0 s |
| TA55 Suma eurais su dviem skaitmenimis po kablelio: 12,50 € | Vienetų | `tests/unit/formatai.test.ts` | Sėkmingas | 0,0 s |
| TA55 Neigiama suma rodoma su „−“, o nulis – be ženklo | Vienetų | `tests/unit/formatai.test.ts` | Sėkmingas | 0,0 s |
| TA55 Balansas su ženklu: +142,00 €, −178,00 €, 0,00 € | Vienetų | `tests/unit/formatai.test.ts` | Sėkmingas | 0,0 s |
| TA55 Tūkstančiai atskiriami tarpu: 1 248,00 € | Vienetų | `tests/unit/formatai.test.ts` | Sėkmingas | 0,0 s |
| TA55 Data rodoma MMMM-MM-DD formatu | Vienetų | `tests/unit/formatai.test.ts` | Sėkmingas | 0,0 s |
| TA55 Laikas 24 val. formatu Lietuvos laiku (žiemą UTC+2, vasarą UTC+3) | Vienetų | `tests/unit/formatai.test.ts` | Sėkmingas | 0,0 s |
| TA55 Data nepasislenka per vidurnaktį dėl laiko zonos | Vienetų | `tests/unit/formatai.test.ts` | Sėkmingas | 0,0 s |
| TA55 Sąrašai rikiuojami pagal lietuvių abėcėlę (N1.3) | Vienetų | `tests/unit/formatai.test.ts` | Sėkmingas | 0,0 s |
| TA55 Inicialas – pirmoji vardo raidė, ir lietuviška | Vienetų | `tests/unit/formatai.test.ts` | Sėkmingas | 0,0 s |
| TA30 Apvalinimas iki cento: 100,00 € / 3 = 33,34 + 33,33 + 33,33 | Vienetų | `tests/unit/islaidos.test.ts` | Sėkmingas | 0,0 s |
| TA30 Dalių suma visada lygi išlaidos sumai (N11.5) | Vienetų | `tests/unit/islaidos.test.ts` | Sėkmingas | 0,0 s |
| TA30 Narių sąrašo tvarka – prisijungimo data, tada id | Vienetų | `tests/unit/islaidos.test.ts` | Sėkmingas | 0,0 s |
| TA31 Suma iš formos: kablelis, taškas, ne daugiau 2 skaitmenų po kablelio | Vienetų | `tests/unit/islaidos.test.ts` | Sėkmingas | 0,0 s |
| TA31 Formos patikra: suma turi būti didesnė už 0 | Vienetų | `tests/unit/islaidos.test.ts` | Sėkmingas | 0,0 s |
| TA29 „Jūsų dalis“, „Paskolinote“, „Nedalyvaujate“ (14 maketas) | Vienetų | `tests/unit/islaidos.test.ts` | Sėkmingas | 0,0 s |
| TA33 Demonstracinių duomenų balansai ir pervedimai | Vienetų | `tests/unit/islaidos.test.ts` | Sėkmingas | 0,0 s |
| TA35 Patvirtintas atsiskaitymas keičia balansus: Tomas −36,00, Jonas 0,00 | Vienetų | `tests/unit/islaidos.test.ts` | Sėkmingas | 0,0 s |
| TA36 Atmestas atsiskaitymas skolos nekeičia | Vienetų | `tests/unit/islaidos.test.ts` | Sėkmingas | 0,0 s |
| TA33 Lygios sumos – pirmesnis narių sąrašo tvarka | Vienetų | `tests/unit/islaidos.test.ts` | Sėkmingas | 0,0 s |
| TA34 Dalinis grąžinimas: Eglė pažymėjo 10,00 €, liko 16,00 € | Vienetų | `tests/unit/islaidos.test.ts` | Sėkmingas | 0,0 s |
| TA50 Suvestinės greitis: 30 narių, 500 išlaidų – greičiau nei per 1 s | Vienetų | `tests/unit/islaidos.test.ts` | Sėkmingas | 0,0 s |
| TA55 Tekstas randamas pagal raktą ir įstatomi parametrai | Vienetų | `tests/unit/kalba.test.ts` | Sėkmingas | 0,0 s |
| TA55 Lietuviškos daugiskaitos formos: 1 narys, 4 nariai, 10 narių, 21 narys | Vienetų | `tests/unit/kalba.test.ts` | Sėkmingas | 0,0 s |
| TA55 Nežinomas raktas – aiški klaida, o ne tuščias tekstas | Vienetų | `tests/unit/kalba.test.ts` | Sėkmingas | 0,0 s |
| TA13 1000 kvietimo kodų – po 16 simbolių [A-Za-z0-9] ir nesikartoja | Vienetų | `tests/unit/keliones.test.ts` | Sėkmingas | 0,0 s |
| TA13 Kodas atpažįstamas ir iš visos kvietimo nuorodos | Vienetų | `tests/unit/keliones.test.ts` | Sėkmingas | 0,0 s |
| TA8 Kryptis ir datos nebūtinos | Vienetų | `tests/unit/keliones.test.ts` | Sėkmingas | 0,0 s |
| TA9 Pabaiga ankstesnė už pradžią – klaida prie pabaigos datos | Vienetų | `tests/unit/keliones.test.ts` | Sėkmingas | 0,0 s |
| TA9 Viena data, neegzistuojanti data ir tuščias pavadinimas atmetami | Vienetų | `tests/unit/keliones.test.ts` | Sėkmingas | 0,0 s |
| TA44 Priimamos tik http(s) nuorodos | Vienetų | `tests/unit/keliones.test.ts` | Sėkmingas | 0,0 s |
| TA48 Kvietimo laiške kelionės pavadinimas ir vardas ekranuojami | Vienetų | `tests/unit/keliones.test.ts` | Sėkmingas | 0,0 s |
| TA42 Jonui: datų balsavimas (3 iš 4), Koliziejus ir Tomo grąžinimas – kaip 11 makete | Vienetų | `tests/unit/keliones.test.ts` | Sėkmingas | 0,0 s |
| TA42 Tomas jau balsavo visur (ir „prieš“ Vatikaną) – jo dėmesio nereikia | Vienetų | `tests/unit/keliones.test.ts` | Sėkmingas | 0,0 s |
| TA25 Balsavus visiems ir esant lygiosioms organizatoriui rodoma „pasirinkite“ | Vienetų | `tests/unit/keliones.test.ts` | Sėkmingas | 0,0 s |
| TA42 Užblokuoto ir pašalinto nario balso nelaukiama; užbaigtoje kelionėje dėmesio nereikia | Vienetų | `tests/unit/keliones.test.ts` | Sėkmingas | 0,0 s |
| TA10 „Kas jau nuspręsta“: Roma 3 · Barselona 1 | Vienetų | `tests/unit/keliones.test.ts` | Sėkmingas | 0,0 s |
| TA47 Penktas nesėkmingas bandymas iš eilės užrakina 15 min. | Vienetų | `tests/unit/paskyros.test.ts` | Sėkmingas | 0,0 s |
| TA47 Užrakto laikas skaičiuojamas minutėmis ir pasibaigia | Vienetų | `tests/unit/paskyros.test.ts` | Sėkmingas | 0,0 s |
| TA47 Užrakto trukmę galima sutrumpinti testams, numatyta – 15 min. | Vienetų | `tests/unit/paskyros.test.ts` | Sėkmingas | 0,0 s |
| TA1 Teisingi duomenys priimami, el. paštas – mažosiomis raidėmis | Vienetų | `tests/unit/paskyros.test.ts` | Sėkmingas | 0,0 s |
| TA2 7 simbolių slaptažodis, tuščias vardas, blogas el. paštas ir be sutikimo – klaidos prie laukų | Vienetų | `tests/unit/paskyros.test.ts` | Sėkmingas | 0,0 s |
| TA40 Naujas slaptažodis turi sutapti su pakartotu | Vienetų | `tests/unit/paskyros.test.ts` | Sėkmingas | 0,0 s |
| TA48 Paieškos tekstas ekranuojamas: kabutės, kableliai, % ir _ nieko nereiškia | Vienetų | `tests/unit/paskyros.test.ts` | Sėkmingas | 0,0 s |
| TA4 Supabase klaidos rodomos lietuviškai, nežinoma – bendru tekstu | Vienetų | `tests/unit/paskyros.test.ts` | Sėkmingas | 0,0 s |
| TA3 Po prisijungimo grąžinama tik į savo svetainės puslapį | Vienetų | `tests/unit/paskyros.test.ts` | Sėkmingas | 0,0 s |
| TA55 Zod klaidos be mūsų teksto vis tiek lietuviškos | Vienetų | `tests/unit/paskyros.test.ts` | Sėkmingas | 0,0 s |
| TA27 Romai – 3 dienos: plane 1–2 diena, Vatikano muziejai siūlomi 3 dienai | Vienetų | `tests/unit/planas.test.ts` | Sėkmingas | 0,0 s |
| TA27 Įrašai sugrupuojami pagal dieną lankymo tvarka, tuščia diena irgi rodoma | Vienetų | `tests/unit/planas.test.ts` | Sėkmingas | 0,0 s |
| TA28 Perkėlimas sąraše (tempimas ir „Aukštyn“/„Žemyn“) | Vienetų | `tests/unit/planas.test.ts` | Sėkmingas | 0,0 s |
| TA28 Laikas VV:MM ir diena iš galimų | Vienetų | `tests/unit/planas.test.ts` | Sėkmingas | 0,0 s |
| TA27 Skirtingų dienų žymekliai skiriasi (pilnas / tuščiaviduris ir spalva) | Vienetų | `tests/unit/planas.test.ts` | Sėkmingas | 0,0 s |
| TA43 Langas – prieš 48–49 val., skaičiuojant nuo pilnos valandos | Vienetų | `tests/unit/priminimai.test.ts` | Sėkmingas | 0,0 s |
| TA43 Vieta: priminimas tik nebalsavusiems nariams | Vienetų | `tests/unit/priminimai.test.ts` | Sėkmingas | 0,0 s |
| TA43 Kryptis ir datos: balsavęs už bet kurį to tipo variantą priminimo negauna | Vienetų | `tests/unit/priminimai.test.ts` | Sėkmingas | 0,0 s |
| TA43 Visi balsavę – laiškų nėra | Vienetų | `tests/unit/priminimai.test.ts` | Sėkmingas | 0,0 s |
| TA42 Be naršyklės įrašo naujomis laikomos žinutės po paskutinės savo žinutės (15 maketas – 2) | Vienetų | `tests/unit/zinutes.test.ts` | Sėkmingas | 0,0 s |
| TA42 Naršyklėje įsimintas „matyta iki“ laikas | Vienetų | `tests/unit/zinutes.test.ts` | Sėkmingas | 0,0 s |
| TA42 Naujai prisijungusiam senos žinutės nėra naujos; neteisingas įrašas ignoruojamas | Vienetų | `tests/unit/zinutes.test.ts` | Sėkmingas | 0,0 s |
| TA38 Tuščios ar per ilgos žinutės išsiųsti negalima | Vienetų | `tests/unit/zinutes.test.ts` | Sėkmingas | 0,0 s |
| TA42 Laiškas apie naują pasiūlymą: tema, aprašymas ir nuoroda balsuoti | Vienetų | `tests/unit/zinutes.test.ts` | Sėkmingas | 0,0 s |
| TA48 Laiškuose naudotojų tekstai ekranuojami | Vienetų | `tests/unit/zinutes.test.ts` | Sėkmingas | 0,0 s |
| TA34 Atsiskaitymo laiškai: gavėjui – patvirtinti, mokėtojui – rezultatas | Vienetų | `tests/unit/zinutes.test.ts` | Sėkmingas | 0,0 s |
| TA23 Pakartotinį balsą atmeta duomenų bazė | API | `tests/api/apribojimai.test.ts` | Sėkmingas | 0,1 s |
| TA23 Krypties ar datų apklausoje balsuojama tik už vieną variantą | API | `tests/api/apribojimai.test.ts` | Sėkmingas | 0,0 s |
| TA52 Duomenų bazė atmeta išlaidą su suma 0 | API | `tests/api/apribojimai.test.ts` | Sėkmingas | 0,1 s |
| TA52 Antros paskyros su tuo pačiu el. paštu sukurti negalima | API | `tests/api/apribojimai.test.ts` | Sėkmingas | 0,0 s |
| TA52 Kitos neteisingos reikšmės atmetamos (tuščia žinutė, 1001 simbolis, vieta be dienos) | API | `tests/api/apribojimai.test.ts` | Sėkmingas | 0,0 s |
| TA38 Duomenų bazė atmeta žinutę vien iš tarpų | API | `tests/api/apribojimai.test.ts` | Sėkmingas | 0,0 s |
| TA18 Duomenų bazė atmeta ilgesnę nei 100 simbolių kryptį (ji netilptų į kelionę) | API | `tests/api/apribojimai.test.ts` | Sėkmingas | 0,2 s |
| TA52 Lygiagrečiai pateiktas tas pats pasiūlymas, rezervacija ir atsiskaitymas sukuriami vieną kartą | API | `tests/api/apribojimai.test.ts` | Sėkmingas | 0,1 s |
| TA18 Kryptį siūlyti po išrinkimo neleidžiama | API | `tests/api/apribojimai.test.ts` | Sėkmingas | 0,0 s |
| TA20 Pasiūlymą keičia ir ištrina tik autorius, kol balsuojama | API | `tests/api/apribojimai.test.ts` | Sėkmingas | 0,1 s |
| TA32 Tomas negali pakeisti Onos išlaidos, Ona – gali | API | `tests/api/apribojimai.test.ts` | Sėkmingas | 0,0 s |
| TA21 3:1 – pasiūlymas priimamas ir įrašomas dienos gale | API | `tests/api/balsavimas.test.ts` | Sėkmingas | 0,4 s |
| TA22 2:2 – pasiūlymas atmetamas ir į planą nepatenka | API | `tests/api/balsavimas.test.ts` | Sėkmingas | 0,1 s |
| TA21 Pašalinus nebalsavusį narį rezultatas perskaičiuojamas | API | `tests/api/balsavimas.test.ts` | Sėkmingas | 0,1 s |
| TA24 Datų išrinkimas: 3 už pirmą, 1 už antrą | API | `tests/api/balsavimas.test.ts` | Sėkmingas | 0,1 s |
| TA25 Lygiosios: sprendžia tik organizatorius | API | `tests/api/balsavimas.test.ts` | Sėkmingas | 0,1 s |
| TA25 Užsiblokavus balsavusiam nariui rezultatas perskaičiuojamas | API | `tests/api/balsavimas.test.ts` | Sėkmingas | 0,3 s |
| TA33 Demonstracinių duomenų balansai: +142, +62, −26, −178, suma 0 | API | `tests/api/islaidos.test.ts` | Sėkmingas | 1,0 s |
| TA33 Suvestinė TypeScript'e (lib/skolos.ts) sutampa su DB vaizdu nariu_balansai | API | `tests/api/islaidos.test.ts` | Sėkmingas | 0,9 s |
| TA30 100,00 € / 3 = 33,34 + 33,33 + 33,33 (likęs centas – anksčiausiai prisijungusiam) | API | `tests/api/islaidos.test.ts` | Sėkmingas | 1,2 s |
| TA29 Išlaidos negalima dalyti su ne nariu | API | `tests/api/islaidos.test.ts` | Sėkmingas | 0,9 s |
| TA34 Dalinis grąžinimas: daugiau nei likusi skola pažymėti neleidžiama | API | `tests/api/islaidos.test.ts` | Sėkmingas | 0,9 s |
| TA36 Svetimo atsiskaitymo patvirtinti negalima; atmestas skolos nekeičia | API | `tests/api/islaidos.test.ts` | Sėkmingas | 1,1 s |
| TA35 Jonas patvirtina Tomo atsiskaitymą: Tomas −36,00, Jonas 0,00 | API | `tests/api/islaidos.test.ts` | Sėkmingas | 0,9 s |
| TA32 Ona keičia savo išlaidą, Tomas jos keisti ir ištrinti negali | API | `tests/api/islaidos.test.ts` | Sėkmingas | 1,0 s |
| TA52 Suma 0 atmetama, o dvigubas išsaugojimas su tuo pačiu id sukuria vieną išlaidą | API | `tests/api/islaidos.test.ts` | Sėkmingas | 1,0 s |
| TA9 Pabaigos data negali būti ankstesnė už pradžią | API | `tests/api/keliones.test.ts` | Sėkmingas | 0,1 s |
| TA8 Sukūręs kelionę naudotojas tampa organizatoriumi | API | `tests/api/keliones.test.ts` | Sėkmingas | 0,1 s |
| TA14 Prisijungęs pagal kvietimą naudotojas tampa dalyviu | API | `tests/api/keliones.test.ts` | Sėkmingas | 0,1 s |
| TA15 Pasibaigęs kvietimas nebegalioja | API | `tests/api/keliones.test.ts` | Sėkmingas | 0,1 s |
| TA13 Kvietimo kodas turi būti 16 raidžių ir skaitmenų | API | `tests/api/keliones.test.ts` | Sėkmingas | 0,0 s |
| TA16 Pašalinti galima tik atsiskaičiusį narį (balansas 0,00 €) | API | `tests/api/keliones.test.ts` | Sėkmingas | 0,0 s |
| TA16 Nario su laukiančiu atsiskaitymu pašalinti negalima, net jei balansas 0,00 € | API | `tests/api/keliones.test.ts` | Sėkmingas | 0,2 s |
| TA16 Pašalintas narys negrįžta pagal bendrą nuorodą, grįžta tik pagal naują asmeninį kvietimą | API | `tests/api/keliones.test.ts` | Sėkmingas | 0,2 s |
| TA28 Organizatorius keičia tvarką, dieną ir laiką bei šalina veiklą | API | `tests/api/keliones.test.ts` | Sėkmingas | 0,0 s |
| TA11 Užbaigtoje kelionėje nieko keisti negalima, įskaitant pokalbį | API | `tests/api/keliones.test.ts` | Sėkmingas | 0,0 s |
| TA11 Kelionę užbaigia tik organizatorius | API | `tests/api/keliones.test.ts` | Sėkmingas | 0,0 s |
| TA1 Registruojantis sukuriamas naudotojo įrašas su vardu | API | `tests/api/keliones.test.ts` | Sėkmingas | 0,1 s |
| TA6 Paieška „ona“ randa tik paskyras, kurių vardas ar el. paštas turi „ona“ | API | `tests/api/paieska.test.ts` | Sėkmingas | 0,1 s |
| TA48 SQL injekcija ir specialūs simboliai paieškoje nieko nesugadina | API | `tests/api/paieska.test.ts` | Sėkmingas | 0,0 s |
| TA39 Ištrinti galima tik savo žinutę; eilutė lieka su būsena „istrinta“ | API | `tests/api/pokalbis.test.ts` | Sėkmingas | 0,1 s |
| TA52 Žinutė su tuo pačiu id antrą kartą nesukuriama; kito vardu rašyti negalima | API | `tests/api/pokalbis.test.ts` | Sėkmingas | 0,1 s |
| TA45 Administratorius ir ne narys žinučių nemato ir rašyti negali | API | `tests/api/pokalbis.test.ts` | Sėkmingas | 0,2 s |
| TA11 Užbaigtoje kelionėje rašyti ir trinti žinučių negalima | API | `tests/api/pokalbis.test.ts` | Sėkmingas | 0,0 s |
| TA43 Pasiūlymas, sukurtas prieš 48,5 val. → priminimas tik nebalsavusiems | API | `tests/api/pokalbis.test.ts` | Sėkmingas | 0,3 s |
| TA45 Ne narys per API negauna kelionės ir jos išlaidų | API | `tests/api/rls.test.ts` | Sėkmingas | 0,1 s |
| TA45 Neprisijungęs lankytojas lentelių nemato, bet gauna kvietimo juostos informaciją | API | `tests/api/rls.test.ts` | Sėkmingas | 0,0 s |
| TA45 Naudotojas mato tik bendrų kelionių narius | API | `tests/api/rls.test.ts` | Sėkmingas | 0,0 s |
| TA46 Dalyvis per API negali keisti dienų plano | API | `tests/api/rls.test.ts` | Sėkmingas | 0,1 s |
| TA46 Dalyvis per API negali pašalinti nario | API | `tests/api/rls.test.ts` | Sėkmingas | 0,0 s |
| TA44 Dalyvis mato rezervacijų nuorodas, bet negali jų pridėti ar pašalinti | API | `tests/api/rls.test.ts` | Sėkmingas | 0,1 s |
| TA46 Dalyvis nemato kvietimų ir negali jų kurti ar užbaigti kelionės | API | `tests/api/rls.test.ts` | Sėkmingas | 0,0 s |
| TA46 Administratorius negauna kelionių ir pokalbių duomenų | API | `tests/api/rls.test.ts` | Sėkmingas | 0,1 s |
| TA46 Administratorius negali sukurti kelionės ir prisijungti pagal kvietimą | API | `tests/api/rls.test.ts` | Sėkmingas | 0,0 s |
| TA46 Naudotojas negali sau suteikti administratoriaus rolės ar keisti būsenos | API | `tests/api/rls.test.ts` | Sėkmingas | 0,0 s |
| TA46 Narys negali pats pakeisti pasiūlymo būsenos į „priimtas“ | API | `tests/api/rls.test.ts` | Sėkmingas | 0,1 s |
| TA46 Užblokuotas naudotojas negali prisijungti | API | `tests/api/rls.test.ts` | Sėkmingas | 0,0 s |
| TA6 Paskyrų paieška | E2E | `tests/e2e/administravimas.spec.ts` | Sėkmingas | 1,1 s |
| TA6 Paskyrų sąrašas – tik administratoriui | E2E | `tests/e2e/administravimas.spec.ts` | Sėkmingas | 0,6 s |
| TA7 Paskyros blokavimas | E2E | `tests/e2e/administravimas.spec.ts` | Sėkmingas | 1,1 s |
| TA49 Pagrindiniai langai įkeliami greičiau nei per 3 s | E2E | `tests/e2e/greitis.spec.ts` | Sėkmingas | 1,9 s |
| TA49 Balsas ir išlaida išsaugomi greičiau nei per 1 s | E2E | `tests/e2e/greitis.spec.ts` | Sėkmingas | 1,5 s |
| TA29 Išlaida visiems nariams: po 18,00 € kiekvienam, suvestinė perskaičiuota | E2E | `tests/e2e/islaidos.spec.ts` | Sėkmingas | 2,0 s |
| TA31 Neteisinga suma: 0 ir −5 neišsaugomi, klaida prie lauko | E2E | `tests/e2e/islaidos.spec.ts` | Sėkmingas | 1,9 s |
| TA32 Išlaidos keitimas: Ona keičia savo išlaidą, Tomas keitimo mygtukų nemato | E2E | `tests/e2e/islaidos.spec.ts` | Sėkmingas | 2,6 s |
| TA32 Išlaidą įvedęs narys ją ištrina (su patvirtinimu) | E2E | `tests/e2e/islaidos.spec.ts` | Sėkmingas | 1,7 s |
| TA33 Skolų suvestinė: balansai ir pervedimai pagal demonstracinius duomenis | E2E | `tests/e2e/islaidos.spec.ts` | Sėkmingas | 1,6 s |
| TA34 Dalinis grąžinimas: 10,00 € pažymima, daugiau nei likę 16,00 € – ne | E2E | `tests/e2e/islaidos.spec.ts` | Sėkmingas | 2,8 s |
| TA35 Atsiskaitymo patvirtinimas: Tomas −36,00 €, Jonas 0,00 € | E2E | `tests/e2e/islaidos.spec.ts` | Sėkmingas | 1,7 s |
| TA36 Ona atmeta Eglės atsiskaitymą – skola nesikeičia; kiti atsakyti negali | E2E | `tests/e2e/islaidos.spec.ts` | Sėkmingas | 2,4 s |
| TA52 Dvigubas „Išsaugoti“ paspaudimas sukuria tik vieną išlaidą | E2E | `tests/e2e/islaidos.spec.ts` | Sėkmingas | 1,7 s |
| TA53 Išlaidos telefone: skolininko vaizdas ir nauja išlaida per „+“ (17 maketas b, c) | E2E | `tests/e2e/islaidos.spec.ts` | Sėkmingas | 1,7 s |
| TA8 Kelionė be krypties ir datų | E2E | `tests/e2e/keliones.spec.ts` | Sėkmingas | 2,0 s |
| TA48 Kelionės pavadinimas su SQL injekcijos tekstu išsaugomas ir rodomas kaip tekstas | E2E | `tests/e2e/keliones.spec.ts` | Sėkmingas | 1,7 s |
| TA9 Neteisingos datos | E2E | `tests/e2e/keliones.spec.ts` | Sėkmingas | 1,5 s |
| TA10 Kelionių sąrašas ir apžvalga | E2E | `tests/e2e/keliones.spec.ts` | Sėkmingas | 1,6 s |
| TA42 Varpelis, skirtukų skaitikliai ir „Reikia jūsų dėmesio“ skaičiuojami iš duomenų | E2E | `tests/e2e/keliones.spec.ts` | Sėkmingas | 1,5 s |
| TA12 Kvietimas el. paštu | E2E | `tests/e2e/keliones.spec.ts` | Sėkmingas | 1,8 s |
| TA16 Nario šalinimas | E2E | `tests/e2e/keliones.spec.ts` | Sėkmingas | 3,1 s |
| TA44 Rezervacijos nuoroda | E2E | `tests/e2e/keliones.spec.ts` | Sėkmingas | 2,8 s |
| TA11 Kelionės užbaigimas (TA56 – atšaukus niekas nepasikeičia) | E2E | `tests/e2e/keliones.spec.ts` | Sėkmingas | 1,9 s |
| TA45 Ne nario prieiga | E2E | `tests/e2e/keliones.spec.ts` | Sėkmingas | 1,4 s |
| TA14 Prisijungimas įvedus kvietimo kodą „Mano kelionės“ lange | E2E | `tests/e2e/keliones.spec.ts` | Sėkmingas | 1,7 s |
| TA17 Vietos pasiūlymas matomas nariams ir jiems pranešama | E2E | `tests/e2e/pasiulymai.spec.ts` | Sėkmingas | 3,7 s |
| TA18 Kryptis išrinkta – jos siūlyti negalima, datas – galima | E2E | `tests/e2e/pasiulymai.spec.ts` | Sėkmingas | 1,7 s |
| TA19 Vietos paieška tik paspaudus mygtuką, vieta pažymima žemėlapyje | E2E | `tests/e2e/pasiulymai.spec.ts` | Sėkmingas | 2,8 s |
| TA20 Autorius keičia ir ištrina savo pasiūlymą; priimto keisti negalima | E2E | `tests/e2e/pasiulymai.spec.ts` | Sėkmingas | 2,3 s |
| TA21 3:1 – pasiūlymas priimamas ir įrašomas į dienų planą | E2E | `tests/e2e/pasiulymai.spec.ts` | Sėkmingas | 2,9 s |
| TA23 Jau balsavęs narys balsavimo mygtukų nemato | E2E | `tests/e2e/pasiulymai.spec.ts` | Sėkmingas | 2,4 s |
| TA24 Datų išrinkimas: 3 už pirmą, 1 už antrą | E2E | `tests/e2e/pasiulymai.spec.ts` | Sėkmingas | 2,2 s |
| TA25 Lygiosios: pasirinkimą mato ir atlieka tik organizatorius | E2E | `tests/e2e/pasiulymai.spec.ts` | Sėkmingas | 2,8 s |
| TA1 Registracija su teisingais duomenimis | E2E | `tests/e2e/paskyros.spec.ts` | Sėkmingas | 0,5 s |
| TA2 Registracija su užimtu el. paštu ir trumpu slaptažodžiu | E2E | `tests/e2e/paskyros.spec.ts` | Sėkmingas | 0,5 s |
| TA3 Prisijungimas el. paštu | E2E | `tests/e2e/paskyros.spec.ts` | Sėkmingas | 0,5 s |
| TA4 Neteisingas slaptažodis | E2E | `tests/e2e/paskyros.spec.ts` | Sėkmingas | 0,4 s |
| TA3 Kol „Google“ prisijungimas neįjungtas – aiškus pranešimas, ne klaida | E2E | `tests/e2e/paskyros.spec.ts` | Sėkmingas | 0,3 s |
| TA47 Prisijungimo sustabdymas po 5 nesėkmingų bandymų | E2E | `tests/e2e/paskyros.spec.ts` | Sėkmingas | 8,4 s |
| TA4 Neprisijungęs naudotojas iš apsaugoto puslapio nukreipiamas prisijungti ir grąžinamas atgal | E2E | `tests/e2e/paskyros.spec.ts` | Sėkmingas | 0,5 s |
| TA40 Slaptažodžio atkūrimas | E2E | `tests/e2e/paskyros.spec.ts` | Sėkmingas | 1,4 s |
| TA41 Paskyros keitimas ir ištrynimas | E2E | `tests/e2e/paskyros.spec.ts` | Sėkmingas | 1,7 s |
| TA41 Organizatorius negali ištrinti paskyros, kol kelionė neužbaigta | E2E | `tests/e2e/paskyros.spec.ts` | Sėkmingas | 0,6 s |
| TA14 Prisijungimas pagal kvietimą | E2E | `tests/e2e/paskyros.spec.ts` | Sėkmingas | 0,6 s |
| TA15 Nebegaliojantis kvietimas | E2E | `tests/e2e/paskyros.spec.ts` | Sėkmingas | 1,6 s |
| TA26 Priimtas pasiūlymas atsiranda dienos gale ir žemėlapyje su tuo pačiu numeriu | E2E | `tests/e2e/planas.spec.ts` | Sėkmingas | 2,2 s |
| TA27 Dalyvis mato vienos dienos planą ir žemėlapį | E2E | `tests/e2e/planas.spec.ts` | Sėkmingas | 1,7 s |
| TA28 Organizatorius tempia, keičia dieną ir laiką, šalina; dalyvis mato pakeitimus | E2E | `tests/e2e/planas.spec.ts` | Sėkmingas | 3,5 s |
| TA28 Tvarka keičiama klaviatūra ir mygtukais „Aukštyn“/„Žemyn“ | E2E | `tests/e2e/planas.spec.ts` | Sėkmingas | 2,3 s |
| TA37 Žinutė per 2 s atsiranda kito nario lange be perkrovimo | E2E | `tests/e2e/pokalbis.spec.ts` | Sėkmingas | 3,0 s |
| TA37 Linija „Naujos žinutės (2)“ ir išdėstymas kaip 15 makete | E2E | `tests/e2e/pokalbis.spec.ts` | Sėkmingas | 1,7 s |
| TA38 Tuščios žinutės išsiųsti negalima, daugiau nei 1000 simbolių įvesti neleidžiama | E2E | `tests/e2e/pokalbis.spec.ts` | Sėkmingas | 1,7 s |
| TA39 Ištrinti galima tik savo žinutę – lieka „Žinutė ištrinta“ | E2E | `tests/e2e/pokalbis.spec.ts` | Sėkmingas | 2,7 s |
| TA48 Žinutė su <script> rodoma kaip tekstas, scenarijus nevykdomas | E2E | `tests/e2e/pokalbis.spec.ts` | Sėkmingas | 1,7 s |
| TA11 Užbaigtoje kelionėje pokalbį galima tik skaityti | E2E | `tests/e2e/pokalbis.spec.ts` | Sėkmingas | 1,4 s |
| TA56 Po išsaugojimo – trumpas patvirtinimas | E2E | `tests/e2e/pranesimai-patvirtinimai.spec.ts` | Sėkmingas | 7,1 s |
| TA56 Išlaidos ištrynimas: prašoma patvirtinimo, atšaukus niekas nepasikeičia | E2E | `tests/e2e/pranesimai-patvirtinimai.spec.ts` | Sėkmingas | 1,6 s |
| TA56 Paskyros blokavimas: prašoma patvirtinimo, atšaukus niekas nepasikeičia | E2E | `tests/e2e/pranesimai-patvirtinimai.spec.ts` | Sėkmingas | 1,4 s |
| TA57 Žemėlapyje visada matyti „© OpenStreetMap contributors“ | E2E | `tests/e2e/pranesimai-patvirtinimai.spec.ts` | Sėkmingas | 2,1 s |
| TA57 Nutrūkus ryšiui – įspėjimas visuose languose, atsiradus – „Ryšys atkurtas“ | E2E | `tests/e2e/pranesimai-patvirtinimai.spec.ts` | Sėkmingas | 1,5 s |
| TA57 Laiško išsiųsti nepavyksta, bet kvietimas sukuriamas ir sistema veikia toliau | E2E | `tests/e2e/pranesimai-patvirtinimai.spec.ts` | Sėkmingas | 4,2 s |
| TA42 Apie pasiūlymą – pranešimas sistemoje ir el. laiškas, apie žinutę – tik sistemoje | E2E | `tests/e2e/pranesimai.spec.ts` | Sėkmingas | 5,2 s |
| TA42 Balsavimo rezultatas ir atsiskaitymai – el. laiškais | E2E | `tests/e2e/pranesimai.spec.ts` | Sėkmingas | 3,6 s |
| TA51 Balsai ir išlaida kitoje naršyklėje atsinaujina per 2 s be perkrovimo | E2E | `tests/e2e/pranesimai.spec.ts` | Sėkmingas | 4,4 s |
| TA43 Priminimų užduotis: be rakto – 401, su raktu – laiškas tik nebalsavusiam | E2E | `tests/e2e/pranesimai.spec.ts` | Sėkmingas | 1,0 s |
| TA54 Patvirtinimo langas ir pranešimai – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,1 s |
| TA54 Išlaidą galima įvesti vien klaviatūra | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,6 s |
| TA54 Prisijungimas (kompiuteris) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 0,7 s |
| TA54 Kvietimas (kompiuteris) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 0,7 s |
| TA54 Privatumo politika (kompiuteris) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 0,6 s |
| TA54 Mano kelionės (kompiuteris) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,0 s |
| TA54 Nauja kelionė (kompiuteris) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,2 s |
| TA54 Apžvalga (kompiuteris) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,3 s |
| TA54 Pasiūlymai (kompiuteris) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,4 s |
| TA54 Dienų planas (kompiuteris) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,5 s |
| TA54 Išlaidos (kompiuteris) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,2 s |
| TA54 Nauja išlaida (kompiuteris) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,2 s |
| TA54 Pokalbis (kompiuteris) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,2 s |
| TA54 Užbaigta kelionė (kompiuteris) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,1 s |
| TA54 Paskyra (kompiuteris) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,1 s |
| TA54 Paskyrų administravimas (kompiuteris) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,1 s |
| TA54 Prisijungimas (telefonas) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 0,6 s |
| TA54 Kvietimas (telefonas) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 0,6 s |
| TA54 Privatumo politika (telefonas) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 0,6 s |
| TA54 Mano kelionės (telefonas) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,1 s |
| TA54 Nauja kelionė (telefonas) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,1 s |
| TA54 Apžvalga (telefonas) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,2 s |
| TA54 Pasiūlymai (telefonas) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,2 s |
| TA54 Dienų planas (telefonas) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,5 s |
| TA54 Išlaidos (telefonas) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,1 s |
| TA54 Nauja išlaida (telefonas) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,1 s |
| TA54 Pokalbis (telefonas) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,1 s |
| TA54 Užbaigta kelionė (telefonas) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,1 s |
| TA54 Paskyra (telefonas) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,1 s |
| TA54 Paskyrų administravimas (telefonas) – „axe“ pažeidimų nerasta | E2E | `tests/e2e/prieinamumas.spec.ts` | Sėkmingas | 1,1 s |
| TA53 Privatumo politika 360 px ekrane be horizontalaus slinkimo | E2E | `tests/e2e/telefonas.spec.ts` | Sėkmingas | 0,3 s |
| TA53 Prisijungimas, „Mano kelionės“, nauja kelionė ir apžvalga 360 px ekrane | E2E | `tests/e2e/telefonas.spec.ts` | Sėkmingas | 1,9 s |
| TA53 Pasiūlymai 360 px ekrane: forma atsidaro per „+“ | E2E | `tests/e2e/telefonas.spec.ts` | Sėkmingas | 1,9 s |
| TA53 Dienų planas 360 px ekrane | E2E | `tests/e2e/telefonas.spec.ts` | Sėkmingas | 1,5 s |
| TA53 Pokalbis 360 px ekrane: žinutės, laukas ir „Siųsti“ telpa, ilgas žodis nelaužo išdėstymo | E2E | `tests/e2e/telefonas.spec.ts` | Sėkmingas | 1,6 s |
| TA53 Išlaidos 360 px ekrane: skolininko vaizdas ir nauja išlaida kaip 17 makete | E2E | `tests/e2e/telefonas.spec.ts` | Sėkmingas | 1,6 s |
| TA53 Paskyra, kvietimas ir paskyrų administravimas 360 px ekrane | E2E | `tests/e2e/telefonas.spec.ts` | Sėkmingas | 1,9 s |
