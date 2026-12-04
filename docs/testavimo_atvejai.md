# D4 testavimo scenarijai ir atvejai

Tie patys numeriai yra D4 dokumente (2 ir 3 lentelės). **Automatinio testo pavadinimas turi prasidėti TA numeriu**, pvz. `test('TA21 Pasiūlymo priėmimas', ...)`, kad rezultatus būtų galima perkelti į dokumentą.

Būdas: **E2E** – Playwright; **Vienetų** – Vitest (grynosios funkcijos); **API** – supabase-js užklausos tiesiai į vietinę Supabase (RLS, apribojimai); **Rankinis** – automatizuoti neverta, tik pažymėti `docs/testu_rezultatai.md`.

## Scenarijai

| Nr. | Reikalavimas | Scenarijus | Svarba |
|---|---|---|---|
| TS1 | R1.1 | Svečias užsiregistruoja nurodęs vardą, el. paštą ir slaptažodį; registruotis su jau užimtu el. paštu ar trumpesniu nei 8 simbolių slaptažodžiu neleidžiama. | Aukšta |
| TS2 | R1.2 | Naudotojas prisijungia el. paštu ir slaptažodžiu arba „Google“ paskyra; su neteisingais duomenimis ar užblokuota paskyra prisijungti nepavyksta. | Kritinė |
| TS3 | R1.3 | Administratorius peržiūri paskyrų sąrašą ir randa paskyrą pagal vardą ar el. paštą. | Vidutinė |
| TS4 | R1.4 | Administratorius užblokuoja paskyrą, o užblokuotas naudotojas nebegali prisijungti. | Aukšta |
| TS5 | R2.1 | Naudotojas sukuria kelionę su kryptimi ir datomis arba be jų ir tampa jos organizatoriumi; pabaigos data negali būti ankstesnė už pradžios datą. | Aukšta |
| TS6 | R2.2 | Naudotojas mato tik keliones, kuriose jo narystė aktyvi, ir kelionės apžvalgą su nariais. | Aukšta |
| TS7 | R2.3 | Organizatorius užbaigia kelionę (perspėjamas apie neapmokėtas skolas), o užbaigta kelionė lieka tik peržiūrai. | Vidutinė |
| TS8 | R3.1, N12.8 | Organizatorius sukuria kvietimo nuorodą ir išsiunčia ją el. paštu; kvietimo kodas atsitiktinis, ne trumpesnis nei 16 simbolių. | Aukšta |
| TS9 | R3.2 | Naudotojas prisijungia prie kelionės pagal galiojantį kvietimą; nebegaliojantis kvietimas atmetamas. | Aukšta |
| TS10 | R3.3 | Organizatorius pašalina narį; nario, turinčio neapmokėtų skolų, pašalinti negalima. | Vidutinė |
| TS11 | R4.1 | Dalyvis pateikia vietos ar veiklos, krypties ir datų pasiūlymus; kryptį ir datas siūlyti galima, kol jos neišrinktos. | Aukšta |
| TS12 | R4.2, N7.1 | Dalyvis randa vietą žemėlapyje pagal pavadinimą ar adresą; paieška vykdoma tik paspaudus mygtuką. | Vidutinė |
| TS13 | R4.3 | Autorius keičia arba ištrina savo pasiūlymą, kol dėl jo balsuojama; priimto ar atmesto pasiūlymo keisti negalima. | Vidutinė |
| TS14 | R4.4 | Nariai balsuoja „už“ arba „prieš“; kai balsuoja visi, pasiūlymas priimamas, jei „už“ daugiau nei pusė balsų; balso pakeisti negalima. | Kritinė |
| TS15 | R4.5 | Nariai balsuoja už krypties ar datų variantą; laimėjęs variantas įrašomas į kelionę, lygiųjų atveju sprendžia organizatorius. | Aukšta |
| TS16 | R5.1 | Priimtas vietos ar veiklos pasiūlymas automatiškai įtraukiamas į dienų planą. | Aukšta |
| TS17 | R5.2 | Dalyvis peržiūri dienų planą ir vietas žemėlapyje. | Vidutinė |
| TS18 | R5.3 | Organizatorius keičia veiklų tvarką, dieną ir laiką bei šalina veiklas; dalyvis plano keisti negali. | Vidutinė |
| TS19 | R6.1 | Dalyvis užregistruoja išlaidą; ji dalijama lygiai tarp pasirinktų narių iki cento, dalių suma lygi išlaidos sumai, suma turi būti didesnė už 0. | Kritinė |
| TS20 | R6.2 | Išlaidą įvedęs narys ją keičia arba ištrina; kiti nariai šios išlaidos keisti negali. | Vidutinė |
| TS21 | R6.3, N11.5 | Sistema apskaičiuoja narių balansus ir pervedimus, kurių kuo mažiau; balansų suma lygi 0. | Kritinė |
| TS22 | R7.1 | Skolininkas pažymi, kad grąžino skolą ar jos dalį; suma negali viršyti skolos. | Aukšta |
| TS23 | R7.2 | Pinigų gavėjas patvirtina arba atmeta atsiskaitymą; kiti nariai to padaryti negali. | Kritinė |
| TS24 | R8.1 | Nariai rašo ir skaito grupės pokalbio žinutes; tuščia ar ilgesnė nei 1000 simbolių žinutė neišsiunčiama. | Aukšta |
| TS25 | R8.2 | Narys ištrina savo žinutę; kitų narių žinučių ištrinti negalima. | Maža |
| TS26 | P1 | Naudotojas atkuria slaptažodį pagal el. laiške gautą nuorodą, galiojančią 1 valandą. | Vidutinė |
| TS27 | P2 | Naudotojas keičia savo duomenis ir ištrina paskyrą; kelionėse vietoj vardo rodoma „Buvęs narys“. | Vidutinė |
| TS28 | P3 | Nariai gauna pranešimus sistemoje ir el. paštu apie pasiūlymus, balsavimo rezultatus ir atsiskaitymus, o apie žinutes – tik sistemoje. | Vidutinė |
| TS29 | P4 | Nariams, per 48 valandas nebalsavusiems dėl pasiūlymo, išsiunčiamas priminimas. | Maža |
| TS30 | P5 | Organizatorius išsaugo rezervacijų nuorodas, o visi nariai jas mato. | Maža |
| TS31 | N12.3, N12.4 | Ne narys nemato kelionės duomenų, administratorius nemato kelionių ir pokalbių, o dalyvis negali atlikti organizatoriaus veiksmų – net siųsdamas užklausą tiesiai į duomenų bazę. | Kritinė |
| TS32 | N12.5 | Po 5 nesėkmingų bandymų iš eilės prisijungimas sustabdomas 15 minučių. | Aukšta |
| TS33 | N12.6 | Įvestas kenkėjiškas kodas (XSS, SQL injekcija) nevykdomas, duomenys nepažeidžiami. | Aukšta |
| TS34 | N5.1, N5.3 | Puslapis įkeliamas greičiau nei per 3 s, veiksmas atliekamas greičiau nei per 1 s, skolų suvestinė (30 narių, 500 išlaidų) – greičiau nei per 1 s. | Vidutinė |
| TS35 | N5.2 | Kitų narių pakeitimai (žinutės, balsai, išlaidos) matomi per 2 s be puslapio perkrovimo. | Aukšta |
| TS36 | N6.3, N11.4 | Pakartotinis paspaudimas nesukuria dublikato, o duomenų bazės apribojimai atmeta neteisingus duomenis. | Aukšta |
| TS37 | N3.2, N3.4, N14.4 | Sąsaja veikia nuo 360 px pločio ekrano, atitinka WCAG 2.2 AA, mygtukai telefone ne mažesni nei 44 × 44 px. | Vidutinė |
| TS38 | N1.1, N1.4, N4.1–N4.4 | Sąsaja ir pranešimai lietuviški, datos ir sumos rodomos sutartu formatu, klaidos – prie laukų, o prieš negrįžtamus veiksmus prašoma patvirtinimo. | Vidutinė |
| TS39 | N13.4, N7.4 | Žemėlapyje rodoma „© OpenStreetMap contributors“, o neveikiant išorinei paslaugai kitos funkcijos veikia toliau. | Maža |

## Atvejai

### TA1 – Registracija su teisingais duomenimis (TS1; E2E)
1. Atidaryti „Registracija“.
2. Įvesti vardą, naują el. paštą ir 8 simbolių slaptažodį, pažymėti sutikimą su privatumo politika.
3. Paspausti „Registruotis“.
- **Laukiamas rezultatas:** Paskyra sukuriama su būsena „Aktyvi“, atidaromas langas „Mano kelionės“.

### TA2 – Registracija su užimtu el. paštu ir trumpu slaptažodžiu (TS1; E2E)
1. Įvesti jau užregistruotą el. paštą ir paspausti „Registruotis“.
2. Įvesti naują el. paštą ir 7 simbolių slaptažodį ir paspausti „Registruotis“.
- **Laukiamas rezultatas:** Paskyra nesukuriama; prie lauko rodoma, ką pataisyti, įvesti duomenys lieka (N4.1).

### TA3 – Prisijungimas el. paštu (TS2; E2E)
1. Atidaryti „Prisijungimas“.
2. Įvesti demonstracinės paskyros (Jonas) el. paštą ir slaptažodį.
3. Paspausti „Prisijungti“.
- **Laukiamas rezultatas:** Atidaromas langas „Mano kelionės“, įrašomas paskutinio prisijungimo laikas.

### TA4 – Neteisingas slaptažodis (TS2; E2E)
1. Įvesti teisingą el. paštą ir neteisingą slaptažodį.
2. Paspausti „Prisijungti“.
- **Laukiamas rezultatas:** Neprisijungiama; rodoma „Neteisingas el. paštas arba slaptažodis“.

### TA5 – Pirmas prisijungimas su „Google“ (TS2; Rankinis)
1. Paspausti „Prisijungti su „Google“ paskyra“.
2. Pasirinkti sistemoje neregistruotą „Google“ paskyrą.
- **Laukiamas rezultatas:** Paskyra sukuriama automatiškai su „Google“ vardu ir el. paštu, atidaromas langas „Mano kelionės“.

### TA6 – Paskyrų paieška (TS3; E2E)
1. Prisijungti administratoriumi ir atidaryti „Paskyrų administravimas“.
2. Įvesti „ona“ ir paspausti „Ieškoti“.
- **Laukiamas rezultatas:** Rodomos tik paskyros, kurių vardas ar el. paštas turi „ona“: vardas, el. paštas, registracijos data, būsena.

### TA7 – Paskyros blokavimas (TS4; E2E)
1. Administratoriumi prie Manto paskyros paspausti „Blokuoti“ ir patvirtinti.
2. Bandyti prisijungti Manto duomenimis.
- **Laukiamas rezultatas:** Būsena „Užblokuota“, įrašyta blokavimo data; Mantas neprisijungia ir mato, kad paskyra užblokuota.

### TA8 – Kelionė be krypties ir datų (TS5; E2E)
1. „Mano kelionės“ lange paspausti „Nauja kelionė“.
2. Įvesti pavadinimą „Savaitgalis Taline“, kryptį ir datas palikti tuščias.
3. Paspausti „Sukurti“.
- **Laukiamas rezultatas:** Kelionė sukurta su būsena „Planuojama“, kūrėjas – organizatorius, parodoma kvietimo nuoroda; galima siūlyti kryptį ir datas.

### TA9 – Neteisingos datos (TS5; E2E)
1. Kuriant kelionę nurodyti pradžią 2027-06-10 ir pabaigą 2027-06-05.
2. Paspausti „Sukurti“.
- **Laukiamas rezultatas:** Kelionė nesukuriama, prie pabaigos datos rodoma klaida.

### TA10 – Kelionių sąrašas ir apžvalga (TS6; E2E)
1. Prisijungti Eglės paskyra.
2. Atidaryti „Mano kelionės“ ir „Kelionė į Romą“.
- **Laukiamas rezultatas:** Rodomos tik kelionės, kuriose Eglės narystė aktyvi; apžvalgoje matyti visi nariai ir jų balansai.

### TA11 – Kelionės užbaigimas (TS7; E2E)
1. Organizatoriumi „Kelionė į Romą“ apžvalgoje paspausti „Užbaigti kelionę“.
2. Perspėjime apie neapmokėtas skolas patvirtinti.
- **Laukiamas rezultatas:** Rodomas perspėjimas; būsena „Užbaigta“, įrašyta data; pakeitimų mygtukų nelieka, duomenis galima tik peržiūrėti.

### TA12 – Kvietimas el. paštu (TS8; E2E)
1. Organizatoriumi paspausti „Pakviesti“.
2. Įvesti draugo el. paštą ir paspausti „Siųsti“.
- **Laukiamas rezultatas:** Sukurta 7 dienas galiojanti kvietimo nuoroda; per 1 min. gaunamas lietuviškas kvietimo laiškas.

### TA13 – Kvietimo kodas (TS8; Vienetų)
1. Sugeneruoti 1000 kvietimo kodų.
- **Laukiamas rezultatas:** Visi kodai ne trumpesni nei 16 simbolių ir nesikartoja.

### TA14 – Prisijungimas pagal kvietimą (TS9; E2E)
1. Neprisijungus atidaryti kvietimo nuorodą.
2. Užsiregistruoti.
- **Laukiamas rezultatas:** Viršuje matyti, kas ir į kokią kelionę kviečia; užsiregistravęs naudotojas tampa kelionės dalyviu.

### TA15 – Nebegaliojantis kvietimas (TS9; E2E)
1. Kvietimo galiojimo datą nustatyti praėjusiai dienai.
2. Prisijungus atidaryti kvietimo nuorodą.
- **Laukiamas rezultatas:** Prie kelionės neprisijungiama, rodoma „Kvietimas nebegalioja“.

### TA16 – Nario šalinimas (TS10; E2E)
1. Organizatoriumi bandyti pašalinti Tomą (balansas −178,00 €).
2. Pašalinti narį be skolų ir patvirtinti.
- **Laukiamas rezultatas:** Tomo šalinimo mygtukas neaktyvus; narys be skolų pašalinamas (narystė „Pašalintas“) ir kelionės nebemato.

### TA17 – Vietos pasiūlymas (TS11; E2E)
1. Ona atidaro „Pasiūlymai“ ir renkasi „Vieta ar veikla“.
2. Suranda „Trastevere“, pasirenka 2 dieną, įrašo komentarą.
3. Paspaudžia „Pateikti“.
- **Laukiamas rezultatas:** Pasiūlymas su būsena „Balsuojama“ matomas visiems nariams, jiems sukuriamas pranešimas.

### TA18 – Krypties siūlymas po išrinkimo (TS11; E2E)
1. „Kelionė į Romą“ (kryptis išrinkta) atidaryti naujo pasiūlymo formą.
- **Laukiamas rezultatas:** Krypties pasirinkti negalima, rodomas paaiškinimas; datas siūlyti galima.

### TA19 – Vietos paieška (TS12; E2E)
1. Pasiūlymo formoje įvesti „Trastevere“, mygtuko nespausti.
2. Paspausti „Ieškoti“ ir pasirinkti rezultatą.
- **Laukiamas rezultatas:** Rašant užklausos nesiunčiamos; paspaudus rodomi rasti variantai, pasirinkta vieta pažymima žemėlapyje.

### TA20 – Pasiūlymo keitimas ir ištrynimas (TS13; E2E)
1. Autorius pakeičia savo pasiūlymo komentarą.
2. Ištrina pasiūlymą ir patvirtina.
3. Atidaro priimtą pasiūlymą.
- **Laukiamas rezultatas:** Komentaras pakeistas; ištrintas pasiūlymas dingsta (būsena „Ištrintas“); prie priimto pasiūlymo keitimo mygtukų nėra.

### TA21 – Pasiūlymo priėmimas (TS14; E2E)
1. 4 narių kelionėje 3 nariai balsuoja „už“, 1 – „prieš“.
- **Laukiamas rezultatas:** Kai balsuoja visi, pasiūlymas priimamas (3 > 2).

### TA22 – Lygūs balsai (TS14; Vienetų)
1. 4 narių kelionėje 2 nariai balsuoja „už“, 2 – „prieš“.
- **Laukiamas rezultatas:** Pasiūlymas atmetamas, nes „už“ ne daugiau nei pusė balsų.

### TA23 – Pakartotinis balsas (TS14; E2E, API)
1. Jau balsavęs narys bando balsuoti dar kartą sąsajoje.
2. Tą patį bando užklausa tiesiai į duomenų bazę.
- **Laukiamas rezultatas:** Sąsajoje balsavimo mygtukų nebėra; užklausą atmeta duomenų bazės apribojimas.

### TA24 – Datų išrinkimas (TS15; E2E)
1. Pasiūlyti du datų variantus.
2. 3 nariai balsuoja už pirmą, 1 – už antrą.
- **Laukiamas rezultatas:** Balsavus visiems, pirmas variantas įrašomas į kelionę, antras atmetamas; naujų datų siūlyti nebegalima.

### TA25 – Lygiosios (TS15; E2E)
1. Po 2 narius balsuoja už kiekvieną datų variantą.
2. Organizatorius pasirenka vieną variantą.
- **Laukiamas rezultatas:** Organizatoriui parodomas pasirinkimas; pasirinktas variantas įrašomas į kelionę.

### TA26 – Įtraukimas į dienų planą (TS16; E2E)
1. Priimamas pasiūlymas „Trastevere“ (2 diena).
2. Atidaryti „Dienų planas“.
- **Laukiamas rezultatas:** Veikla atsiranda 2 dienos sąrašo gale ir žemėlapyje su tuo pačiu numeriu.

### TA27 – Plano peržiūra (TS17; E2E)
1. Dalyvis atidaro „Dienų planas“.
2. Pasirenka filtrą „1 diena“.
- **Laukiamas rezultatas:** Rodomos 1 dienos veiklos eilės tvarka; žemėlapyje tos pačios vietos sunumeruotos ir sujungtos linija.

### TA28 – Plano keitimas (TS18; E2E)
1. Organizatorius tempdamas sukeičia dvi veiklas.
2. Vienai nustato 3 dieną ir laiką 10:00, kitą ištrina.
3. Dalyvis atidaro planą.
- **Laukiamas rezultatas:** Pakeitimai išsaugoti ir matomi dalyviui; dalyvio lange keitimo ir šalinimo mygtukų nėra.

### TA29 – Išlaida visiems nariams (TS19; E2E)
1. „Išlaidos“ lange paspausti „Nauja išlaida“.
2. Įvesti 72,00 € ir aprašymą „Vakarienė“, kitus laukus palikti numatytuosius.
3. Paspausti „Išsaugoti“.
- **Laukiamas rezultatas:** Išlaida matoma sąraše, kiekvienam iš 4 narių tenka 18,00 €, suvestinė perskaičiuota, rodoma „Išlaida išsaugota“.

### TA30 – Apvalinimas iki cento (TS19; Vienetų)
1. Padalyti 100,00 € išlaidą 3 nariams.
- **Laukiamas rezultatas:** Dalys 33,34 €, 33,33 € ir 33,33 €; dalių suma 100,00 €.

### TA31 – Neteisinga suma (TS19; E2E)
1. Įvesti sumą 0 ir paspausti „Išsaugoti“.
2. Įvesti −5 ir paspausti „Išsaugoti“.
- **Laukiamas rezultatas:** Išlaida neišsaugoma, prie sumos lauko rodoma „Įveskite sumą, didesnę už 0“.

### TA32 – Išlaidos keitimas (TS20; E2E, API)
1. Ona pakeičia savo išlaidos sumą iš 240,00 € į 270,00 €.
2. Tomas bando pakeisti Onos išlaidą užklausa tiesiai į duomenų bazę.
- **Laukiamas rezultatas:** Onos pakeitimas išsaugotas, suvestinė perskaičiuota; Tomui keitimo mygtukų nėra, jo užklausa atmetama.

### TA33 – Skolų suvestinė (TS21; Vienetų, E2E)
1. Įkelti demonstracinius duomenis (išlaidos 320,00 €, 240,00 €, 72,00 €).
2. Atidaryti „Išlaidos“.
- **Laukiamas rezultatas:** Balansai: Jonas +142,00 €, Ona +62,00 €, Eglė −26,00 €, Tomas −178,00 €; pervedimai: Tomas → Jonas 142,00 €, Tomas → Ona 36,00 €, Eglė → Ona 26,00 €; balansų suma 0.

### TA34 – Dalinis grąžinimas (TS22; E2E)
1. Eglė prie pervedimo „Eglė → Ona 26,00 €“ paspaudžia „Pažymėti, kad grąžinau“ ir įveda 10,00 €.
2. Bando pažymėti dar 20,00 €.
- **Laukiamas rezultatas:** Sukuriamas atsiskaitymas „Laukia patvirtinimo“ (10,00 €), Onai – pranešimas; daugiau nei likę 16,00 € pažymėti neleidžiama.

### TA35 – Atsiskaitymo patvirtinimas (TS23; E2E)
1. Jonas patvirtina Tomo pažymėtą atsiskaitymą (142,00 €).
- **Laukiamas rezultatas:** Būsena „Patvirtintas“; Tomo balansas −36,00 €, Jono 0,00 €.

### TA36 – Svetimas tvirtinimas ir atmetimas (TS23; E2E, API)
1. Jonas bando patvirtinti Eglės atsiskaitymą Onai užklausa tiesiai į duomenų bazę.
2. Ona atmeta Eglės atsiskaitymą.
- **Laukiamas rezultatas:** Jono užklausa atmetama; atmestas atsiskaitymas skolos nekeičia (Eglė −26,00 €).

### TA37 – Žinutės siuntimas (TS24; E2E)
1. Dviejose naršyklėse prisijungti Onos ir Jono paskyromis.
2. Ona išsiunčia žinutę.
- **Laukiamas rezultatas:** Žinutė per 2 s atsiranda Jono lange be puslapio perkrovimo.

### TA38 – Žinutės ilgis (TS24; E2E)
1. Bandyti išsiųsti tuščią žinutę.
2. Įvesti 1001 simbolį.
- **Laukiamas rezultatas:** Tuščios žinutės išsiųsti negalima; daugiau nei 1000 simbolių įvesti neleidžiama, matomas simbolių skaitiklis.

### TA39 – Žinutės ištrynimas (TS25; E2E)
1. Ona ištrina savo žinutę.
2. Ona bando ištrinti Jono žinutę.
- **Laukiamas rezultatas:** Onos žinutė pakeičiama užrašu „Žinutė ištrinta“; prie Jono žinutės šalinimo mygtuko nėra.

### TA40 – Slaptažodžio atkūrimas (TS26; E2E)
1. Paspausti „Pamiršote slaptažodį?“ ir įvesti el. paštą.
2. Atidaryti nuorodą iš laiško ir nustatyti naują slaptažodį.
3. Prisijungti nauju slaptažodžiu.
- **Laukiamas rezultatas:** Laiškas gaunamas per 1 min.; prisijungiama nauju slaptažodžiu; po 1 val. nuoroda nebegalioja.

### TA41 – Paskyros keitimas ir ištrynimas (TS27; E2E)
1. Lange „Paskyra“ pakeisti vardą.
2. Ištrinti paskyrą ir patvirtinti.
3. Kitas narys atidaro bendrą kelionę.
- **Laukiamas rezultatas:** Vardas pakeistas; ištrynus būsena „Ištrinta“, el. paštas pašalintas, kelionėje rodoma „Buvęs narys“, išlaidos išlieka.

### TA42 – Pranešimai (TS28; E2E)
1. Ona pateikia pasiūlymą ir parašo žinutę.
2. Jonas atidaro pranešimus ir pašto dėžutę.
- **Laukiamas rezultatas:** Apie pasiūlymą Jonas gauna pranešimą sistemoje ir el. laišką, apie žinutę – tik pranešimą sistemoje.

### TA43 – Priminimas po 48 val. (TS29; API)
1. Pasiūlymo sukūrimo laiką nustatyti prieš 48,5 val.
2. Paleisti priminimų užduotį.
- **Laukiamas rezultatas:** Priminimas išsiunčiamas tik nebalsavusiems nariams.

### TA44 – Rezervacijos nuoroda (TS30; E2E)
1. Organizatorius apžvalgoje prideda „Kelionės draudimas“ su nuoroda.
2. Dalyvis atidaro apžvalgą.
- **Laukiamas rezultatas:** Nuoroda išsaugota ir matoma visiems nariams; dalyvis pridėjimo ir šalinimo mygtukų nemato.

### TA45 – Ne nario prieiga (TS31; E2E, API)
1. Prisijungti paskyra, kuri nėra „Kelionė į Romą“ narė, ir atidaryti tos kelionės adresą.
2. Užklausti kelionės išlaidų tiesiai per „Supabase“ API.
- **Laukiamas rezultatas:** Rodoma „Kelionė nerasta“; API grąžina tuščią sąrašą (eilučių lygio saugumas).

### TA46 – Rolių teisės (TS31; API)
1. Dalyvis per API bando keisti dienų planą ir pašalinti narį.
2. Administratorius bando gauti kelionių ir pokalbių duomenis.
- **Laukiamas rezultatas:** Visos užklausos atmetamos arba grąžina tuščią rezultatą.

### TA47 – Prisijungimo sustabdymas (TS32; E2E)
1. 5 kartus iš eilės įvesti neteisingą slaptažodį.
2. Įvesti teisingą slaptažodį.
3. Pasibaigus 15 min. užraktui, bandyti dar kartą.
- **Laukiamas rezultatas:** Po 5 bandymų rodoma, kad prisijungimas sustabdytas 15 min.; teisingas slaptažodis neįleidžia; po 15 min. prisijungiama.

### TA48 – XSS ir SQL injekcija (TS33; E2E)
1. Pokalbyje išsiųsti <script>alert(1)</script>.
2. Kelionės pavadinime ir paieškoje įvesti ' OR 1=1; --
- **Laukiamas rezultatas:** Tekstas rodomas kaip paprastas tekstas, scenarijus nevykdomas; duomenys nepažeidžiami.

### TA49 – Puslapių ir veiksmų greitis (TS34; E2E)
1. Išmatuoti pagrindinių langų įkėlimo laiką.
2. Išmatuoti balso ir išlaidos išsaugojimo laiką.
- **Laukiamas rezultatas:** Puslapiai įkeliami greičiau nei per 3 s, veiksmai atliekami greičiau nei per 1 s.

### TA50 – Suvestinės greitis (TS34; Vienetų)
1. Sugeneruoti 30 narių ir 500 išlaidų.
2. Apskaičiuoti skolų suvestinę.
- **Laukiamas rezultatas:** Suvestinė apskaičiuojama greičiau nei per 1 s.

### TA51 – Realaus laiko atnaujinimai (TS35; E2E)
1. Dviejose naršyklėse atidaryti tą pačią kelionę.
2. Vienoje balsuoti ir įvesti išlaidą.
- **Laukiamas rezultatas:** Kitoje naršyklėje balsų skaičius ir išlaida atsinaujina per 2 s be perkrovimo.

### TA52 – Dvigubas paspaudimas ir apribojimai (TS36; E2E, API)
1. Išlaidos formoje du kartus greitai paspausti „Išsaugoti“.
2. Per API įrašyti išlaidą su suma 0 ir antrą paskyrą su tuo pačiu el. paštu.
- **Laukiamas rezultatas:** Sukuriama tik viena išlaida; duomenų bazė atmeta sumą 0 ir pasikartojantį el. paštą.

### TA53 – Telefono ekranas (TS37; E2E)
1. Atidaryti pagrindinius langus 360 px pločio ekrane.
2. Išmatuoti mygtukų dydį.
- **Laukiamas rezultatas:** Nėra horizontalaus slinkimo, skirtukai – apatinėje juostoje, mygtukai ne mažesni nei 44 × 44 px.

### TA54 – Prieinamumas (TS37; E2E, rankinis)
1. Pagrindiniuose languose paleisti „axe“ patikrą.
2. Išlaidą įvesti naudojant tik klaviatūrą.
- **Laukiamas rezultatas:** WCAG 2.2 AA pažeidimų nerasta (kontrastas ≥ 4,5:1); visus veiksmus galima atlikti klaviatūra.

### TA55 – Kalba ir formatai (TS38; Rankinis)
1. Peržiūrėti visus langus ir el. laiškus.
2. Patikrinti datas, laiką ir sumas.
- **Laukiamas rezultatas:** Visi tekstai lietuviški; datos „2027-06-10“, laikas „14:30“, sumos „12,50 €“.

### TA56 – Pranešimai ir patvirtinimai (TS38; E2E)
1. Išsaugoti išlaidą.
2. Bandyti ištrinti išlaidą, užbaigti kelionę ir užblokuoti paskyrą, tada atšaukti.
- **Laukiamas rezultatas:** Po išsaugojimo rodomas patvirtinimas; prieš kiekvieną negrįžtamą veiksmą prašoma patvirtinimo, atšaukus niekas nepasikeičia.

### TA57 – Žemėlapis ir paslaugos sutrikimas (TS39; E2E)
1. Atidaryti dienų planą.
2. Išjungti el. pašto paslaugą ir išsiųsti kvietimą.
- **Laukiamas rezultatas:** Žemėlapyje matyti „© OpenStreetMap contributors“; laiško išsiųsti nepavyksta, bet rodomas pranešimas, kvietimo nuoroda sukuriama, sistema veikia toliau.

## Rezultatų failas

Paleidęs visus testus sukurk `docs/testu_rezultatai.md`:

| TA | Būsena | Komentaras |
|---|---|---|
| TA1 | Sėkmingas | E2E, 1,2 s |
| TA5 | Neatliktas | Rankinis – patikrinti su tikra „Google“ paskyra |

Būsena: **Sėkmingas**, **Nesėkmingas** (komentare – kas nepavyko ir ar ištaisyta) arba **Neatliktas** (rankiniai). Šis failas bus perkeltas į D4 dokumento 3 lentelę.
