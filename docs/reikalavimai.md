# D2 reikalavimai (PS reikalavimų specifikacija, v02)

Numeriais remiasi D4 testavimo scenarijai. Jei kuris nors reikalavimas prieštarauja `CLAUDE.md`, galioja `CLAUDE.md` (jame suderintos D2 ir D3 detalės), bet apie prieštaravimą pasakyk.

## Rolės (CRUD matrica)
C – sukurti, R – peržiūrėti, U – keisti, D – šalinti; „(savo)“ – tik su savo įrašais.

| Užduotis | Svečias | Dalyvis | Organizatorius | Administratorius |
|---|---|---|---|---|
| Savo paskyros kūrimas ir tvarkymas | C | RUD | RUD | – |
| Kelionės kūrimas ir užbaigimas | – | R | CRU | – |
| Narių kvietimas ir narystė | – | CR | CRD | – |
| Pasiūlymų teikimas | – | CR, UD (savo) | CR, UD (savo) | – |
| Balsavimas | – | CR | CR | – |
| Susirašinėjimas grupės pokalbyje | – | CR, D (savo) | CR, D (savo) | – |
| Dienų plano sudarymas | – | R | RUD | – |
| Išlaidų registravimas | – | CR, UD (savo) | CR, UD (savo) | – |
| Skolų suvestinės peržiūra | – | R | R | – |
| Atsiskaitymų žymėjimas ir tvirtinimas | – | CRU | CRU | – |
| Naudotojų paskyrų administravimas | – | – | – | RU |

Pastaba: naujas naudotojas gali sukurti kelionę ir tada tampa jos organizatoriumi.

## Dalykiniai reikalavimai

**1. Naudotojas**
- **R1.1** Sistema turi leisti svečiui užsiregistruoti, nurodžius vardą, el. paštą ir slaptažodį. Įrašoma: vardas, el. paštas, slaptažodžio maiša, registracijos data, būsena „Aktyvi“. El. paštas unikalus; slaptažodis – ne trumpesnis nei 8 simboliai.
- **R1.2** Sistema turi leisti svečiui prisijungti el. paštu ir slaptažodžiu arba „Google“ paskyra. Rezultatas – naudotojas mato savo keliones; neteisingai įvedus duomenis rodomas klaidos pranešimas. Įrašomas paskutinio prisijungimo laikas. Užblokuotos paskyros naudotojas prisijungti negali; pirmą kartą prisijungus su „Google“, paskyra sukuriama automatiškai.
- **R1.3** Sistema turi leisti administratoriui peržiūrėti naudotojų paskyrų sąrašą ir rasti paskyrą pagal vardą ar el. paštą. Sąrašas: vardas, el. paštas, registracijos data, būsena. Administratorius nemato naudotojų kelionių ir pokalbių.
- **R1.4** Sistema turi leisti administratoriui užblokuoti naudotojo paskyrą (su patvirtinimu). Įrašoma būsena „Užblokuota“ ir blokavimo data; naudotojas nebegali prisijungti, jo įrašai kelionėse lieka.

**2. Kelionė**
- **R2.1** Sistema turi leisti naudotojui sukurti kelionę, o kryptį ir datas nurodyti iš karto arba palikti išrinkti balsuojant. Kūrėjas tampa organizatoriumi; būsena „Planuojama“. Pabaigos data ne ankstesnė už pradžios datą.
- **R2.2** Sistema turi leisti naudotojui peržiūrėti kelionių, kuriose jis dalyvauja, sąrašą (pavadinimas, kryptis, datos, būsena) ir kiekvienos kelionės apžvalgą su narių sąrašu. Rodomos tik kelionės, kuriose naudotojo narystė aktyvi.
- **R2.3** Sistema turi leisti organizatoriui užbaigti kelionę. Būsena „Užbaigta“, užbaigimo data; duomenis galima tik peržiūrėti. Jei liko neapmokėtų skolų, organizatorius perspėjamas; kelionė neištrinama.

**3. Narystė ir kvietimas**
- **R3.1** Sistema turi leisti organizatoriui sukurti kvietimo nuorodą ir, nurodžius draugo el. paštą, išsiųsti ją laišku. Įrašoma: kvietimo kodas, el. paštas, galiojimo data. Kvietimas galioja 7 dienas; laišką siunčia el. pašto paslauga.
- **R3.2** Sistema turi leisti naudotojui prisijungti prie kelionės pagal galiojantį kvietimą. Narystė: naudotojas, kelionė, rolė „Dalyvis“, prisijungimo data, būsena „Aktyvi“. Tikrinama, ar kvietimas dar galioja; neprisijungęs lankytojas pirmiausia prisijungia arba užsiregistruoja.
- **R3.3** Sistema turi leisti organizatoriui pašalinti narį iš kelionės (su patvirtinimu). Narystės būsena „Pašalintas“; narys kelionės nebemato. Nario, turinčio neapmokėtų skolų, pašalinti negalima; jo įrašai lieka.

**4. Pasiūlymas ir balsas**
- **R4.1** Sistema turi leisti dalyviui pateikti pasiūlymą: vietą ar veiklą, kelionės kryptį arba datas. Įeiga: tipas, reikšmė, komentaras (nebūtinas); vietai – vieta žemėlapyje ir diena. Pasiūlymas matomas visiems nariams, jiems išsiųstas pranešimas; būsena „Balsuojama“. Kryptį ir datas siūlyti galima, kol jos neišrinktos.
- **R4.2** Sistema turi leisti dalyviui, siūlančiam vietą, rasti ją žemėlapyje pagal pavadinimą ar adresą. Žemėlapyje parodomi rasti variantai, pasirinkta vieta pažymima; įrašomi pavadinimas ir koordinatės. Paiešką atlieka išorinė žemėlapių paslauga (N7.1).
- **R4.3** Sistema turi leisti pasiūlymo autoriui pakeisti arba ištrinti savo pasiūlymą, kol dėl jo balsuojama. Ištrinto būsena „Ištrintas“. Priimto ar atmesto pasiūlymo keisti nebegalima.
- **R4.4** Sistema turi leisti dalyviui balsuoti „už“ arba „prieš“ vietos ar veiklos pasiūlymą. Kai balsuoja visi nariai, pasiūlymas priimamas arba atmetamas. Priimama, jei „už“ daugiau nei pusė balsų; vienas narys – vienas balsas, balso pakeisti negalima.
- **R4.5** Sistema turi leisti dalyviui balsuoti už vieną iš pasiūlytų krypties ar datų variantų, o laimėjusį variantą – įrašyti į kelionę. Laimi daugiausia balsų surinkęs variantas; lygiųjų atveju sprendžia organizatorius.

**5. Dienų plano įrašas**
- **R5.1** Sistema turi automatiškai įtraukti priimtą vietos ar veiklos pasiūlymą į dienų planą – į pasiūlyme nurodytą dieną, sąrašo gale. Veikla atsiranda plane ir žemėlapyje.
- **R5.2** Sistema turi leisti dalyviui peržiūrėti dienų planą: kiekvienos dienos veiklas eilės tvarka ir jų vietas žemėlapyje.
- **R5.3** Sistema turi leisti organizatoriui keisti dienų planą: veiklų tvarką, dieną ir laiką, taip pat šalinti veiklas. Keisti gali tik organizatorius.

**6. Išlaida ir jos dalys**
- **R6.1** Sistema turi leisti dalyviui užregistruoti išlaidą, nurodant sumą, aprašymą, mokėtoją ir narius, tarp kurių ji dalijama. Įrašoma išlaida (suma, aprašymas, kas mokėjo, kas įvedė, data) ir kiekvieno nario dalis; skolų suvestinė perskaičiuojama. Suma didesnė už 0; dalis = suma / narių skaičius, apvalinama iki cento; dalių suma lygi išlaidos sumai.
- **R6.2** Sistema turi leisti išlaidą įvedusiam dalyviui ją pakeisti arba ištrinti (skolų suvestinė perskaičiuojama). Kiti nariai šios išlaidos keisti ar šalinti negali.
- **R6.3** Sistema turi apskaičiuoti ir parodyti dalyviui skolų suvestinę – narių balansus ir pervedimų sąrašą (kas, kam, kiek). Nesaugoma – skaičiuojama kiekvieną kartą. Balansas = sumokėta − tenkanti dalis + pervesta − gauta (pagal patvirtintus atsiskaitymus); siekiama kuo mažiau pervedimų.

**7. Atsiskaitymas**
- **R7.1** Sistema turi leisti skolininkui pažymėti, kad jis grąžino skolą ar jos dalį. Atsiskaitymas (mokėtojas, gavėjas, suma, data) laukia patvirtinimo, gavėjui išsiųstas pranešimas. Pinigai pervedami banke, už sistemos ribų; suma ne didesnė už skolą.
- **R7.2** Sistema turi leisti pinigų gavėjui patvirtinti arba atmesti pažymėtą atsiskaitymą. Patvirtinus skola sumažėja; atmetus – lieka. Tvirtinti gali tik pinigų gavėjas.

**8. Pokalbio žinutė**
- **R8.1** Sistema turi leisti dalyviui skaityti ir rašyti žinutes kelionės grupės pokalbyje. Iki 1000 simbolių, tuščios žinutės siųsti negalima; nauja žinutė atsiranda be puslapio perkrovimo.
- **R8.2** Sistema turi leisti dalyviui ištrinti savo žinutę (būsena „Ištrinta“). Kitų narių žinučių ištrinti negalima.

## Pagalbinės funkcijos
- **P1** Slaptažodžio atkūrimas: į el. paštą siunčiama nuoroda naujam slaptažodžiui nustatyti, galiojanti 1 valandą.
- **P2** Naudotojas peržiūri ir keičia savo paskyros duomenis (vardą, slaptažodį) bei ištrina paskyrą. Ištrynus el. paštas ir slaptažodžio maiša pašalinami, o kelionėse vietoj vardo rodoma „Buvęs narys“.
- **P3** Pranešimai kelionės nariams sistemoje ir el. paštu apie naujus pasiūlymus, balsavimo rezultatus ir atsiskaitymus; apie naujas pokalbio žinutes – tik sistemoje.
- **P4** Automatinis priminimas el. paštu nariams, kurie per 48 valandas nuo pasiūlymo pateikimo dėl jo nebalsavo.
- **P5** Organizatorius išsaugo kelionėje rezervacijų (apgyvendinimo, transporto) nuorodas su pavadinimais, visi nariai jas mato.

## Nefunkciniai reikalavimai

**Kalba**
- **N1.1** Visa sąsaja ir pranešimai – taisyklinga lietuvių kalba, be angliškų žodžių („Prisijungti“, o ne „Login“).
- **N1.2** El. laiškai (kvietimai, priminimai, pranešimai) – lietuvių kalba.
- **N1.3** Lietuviškos raidės teisingai rodomos, saugomos ir randamos paieškoje (UTF-8); sąrašai rikiuojami pagal lietuvių abėcėlę.
- **N1.4** Datos – MMMM-MM-DD, laikas – 24 val. (14:30), sumos – eurais su dviem skaitmenimis po kablelio (12,50 €).

**Programavimo aplinka**
- **N2.1** „Next.js“ ir „TypeScript“; „Node.js“ LTS.
- **N2.2** Duomenų bazė ir autentifikavimas – „Supabase“ (PostgreSQL).
- **N2.3** Žemėlapis – „Leaflet“ su „OpenStreetMap“ duomenimis.
- **N2.4** Kodas „GitHub“: kiekvienas pakeitimas atskiroje šakoje, į pagrindinę sujungiamas tik kitam komandos nariui peržiūrėjus; stilius tikrinamas „ESLint“.

**Sąsajos darna**
- **N3.1** Visuose languose vienoda navigacija, spalvos, mygtukų išdėstymas.
- **N3.2** Sąsaja prisitaiko prie telefono ir kompiuterio (nuo 360 px pločio).
- **N3.3** Tie patys veiksmai vadinami vienodai ir žymimi ta pačia piktograma („Ištrinti“ – šiukšliadėže).
- **N3.4** WCAG 2.2 AA: kontrastas ≥ 4,5:1, viskas atliekama klaviatūra, paveikslėliai turi alternatyvųjį tekstą.

**Pranešimai**
- **N4.1** Klaida rodoma prie klaidingo lauko ir nurodo, ką pataisyti („Įveskite sumą, didesnę už 0“); įvesti duomenys neištrinami.
- **N4.2** Prieš negrįžtamus veiksmus (ištrynimą, kelionės užbaigimą) prašoma patvirtinimo.
- **N4.3** Pranešimai trumpi, mandagūs, be techninių terminų ar klaidų kodų („Nepavyko išsaugoti, bandykite dar kartą“, o ne „Error 500“).
- **N4.4** Po sėkmingo veiksmo trumpai parodomas patvirtinimas („Išlaida išsaugota“); informaciniai, įspėjamieji ir klaidų pranešimai skiriasi spalva ir piktograma.

**Veikimas**
- **N5.1** Puslapis įkeliamas < 3 s, įprastas veiksmas (balsas, išlaida) < 1 s.
- **N5.2** Naujos žinutės ir kitų narių pakeitimai matomi per 2 s be perkrovimo.
- **N5.3** Skolų suvestinė < 1 s, kai kelionėje iki 30 narių ir 500 išlaidų.
- **N5.4** Iki 500 vienu metu prisijungusių naudotojų („Supabase“ Pro).

**Duomenų bazė**
- **N6.1** Reliacinė PostgreSQL duomenų bazė ES regione.
- **N6.2** Išlaida ir jos dalys įrašomos vienu veiksmu (transakcija).
- **N6.3** Pirminiai ir išoriniai raktai bei apribojimai: el. paštas unikalus, narys dėl to paties pasiūlymo balsuoja tik kartą, išlaidos suma > 0.
- **N6.4** Paskyros, narystės, pasiūlymai ir žinutės fiziškai neištrinami – keičiama jų būsena.

**Išorinės sistemos**
- **N7.1** Vietų paieška – „Nominatim“ pagal jo taisykles: ne dažniau 1 užklausa/s, tik paspaudus mygtuką (be automatinio užbaigimo), užklausose nurodomas sistemos pavadinimas.
- **N7.2** Laiškai siunčiami per išorinę el. pašto paslaugą ne vėliau kaip per 1 min.
- **N7.3** „Google“ prisijungimas – OAuth 2.0; gaunamas tik vardas ir el. paštas.
- **N7.4** Jei išorinė paslauga nepasiekiama, kitos funkcijos veikia; naudotojui rodomas pranešimas, neišsiųstas laiškas siunčiamas pakartotinai (iki 3 kartų).

**Diegimas**
- **N8.1** „Vercel“ talpinimas, „Supabase“ ES regione, nuosavas .lt domenas.
- **N8.2** Nieko diegti nereikia; dvi naujausios „Chrome“, „Firefox“, „Safari“, „Edge“ versijos kompiuteryje ir telefone; be ryšio neveikia.
- **N8.3** Kiekvienam pakeitimui „Vercel“ sukuria bandomąją versiją; į gamybą patenka tik patikrinta versija.

**Palaikymas**
- **N9.1** Klaidos registruojamos „GitHub Issues“ su svarba (kritinė, aukšta, vidutinė, maža).
- **N9.2** Kritinė klaida ištaisoma per 24 val., kitos – kitoje versijoje.
- **N9.3** Nauja versija įdiegiama automatiškai, kai pakeitimai sujungiami į pagrindinę šaką ir praeina automatiniai testai.
- **N9.4** Serverio ir duomenų bazės klaidos registruojamos žurnale (7 d.).
- **N9.5** README aprašo paleidimą ir diegimą; sudėtingos vietos (skolų skaičiavimas, balsavimas) pakomentuotos.

**Tiražuojamumas**
- **N10.1** Kiekviena kelionė – atskira erdvė su savo nariais ir duomenimis.
- **N10.2** Augant naudotojų skaičiui pakanka didinti „Vercel“ ir „Supabase“ planus.
- **N10.3** Sąsajos tekstai – atskirame kalbos faile.
- **N10.4** Pagal README sistemą galima įdiegti iš naujo per < 1 val.

**Patikimumas**
- **N11.1** Pasiekiamumas ≥ 99 % per mėnesį.
- **N11.2** Atsarginė kopija kasdien, saugoma 7 d.
- **N11.3** Atkūrimas per 4 val., prarandama ne daugiau kaip paros duomenys.
- **N11.4** Pakartotinai paspaudus mygtuką tas pats įrašas antrą kartą nesukuriamas.
- **N11.5** Automatiniai testai tikrina, kad narių balansų suma = 0, o išlaidos dalių suma = išlaidos sumai.
- **N11.6** Nutrūkus ryšiui naudotojas informuojamas, atsiradus – duomenys atnaujinami automatiškai.

**Saugumas**
- **N12.1** Tik HTTPS.
- **N12.2** Slaptažodžiai – tik „bcrypt“ maiša.
- **N12.3** Naudotojas mato tik savo kelionių duomenis; tai tikrina duomenų bazė (RLS), ne tik sąsaja.
- **N12.4** Veiksmai leidžiami tik pagal rolės teises (pvz., planą keičia tik organizatorius, atsiskaitymą tvirtina tik gavėjas).
- **N12.5** Po 5 nesėkmingų bandymų iš eilės prisijungimas sustabdomas 15 min.
- **N12.6** Visi įvesti duomenys tikrinami serveryje (SQL injekcijos, XSS).
- **N12.7** Slapti raktai – aplinkos kintamuosiuose, ne kode ar „GitHub“.
- **N12.8** Kvietimo kodas atsitiktinis, ne trumpesnis nei 16 simbolių.

**Teisiniai**
- **N13.1** BDAR: renkami tik būtini duomenys (vardas, el. paštas); registruojantis sutinkama su privatumo politika.
- **N13.2** Naudotojas gali ištrinti paskyrą; paprašęs per 1 mėn. gauna savo duomenų kopiją.
- **N13.3** Tik prisijungimui būtini slapukai (be sutikimo); kitiems būtų prašoma sutikimo.
- **N13.4** Žemėlapyje rodoma „© OpenStreetMap contributors“.
- **N13.5** Tik atvirojo kodo bibliotekos su leidžiančiomis licencijomis.
- **N13.6** Sistema pinigų neperveda ir banko ar kortelių duomenų nerenka.

**Naudojamumas**
- **N14.1** Naujas naudotojas be instrukcijos per 3 min. sukuria kelionę ir pakviečia draugą.
- **N14.2** Pagrindiniai veiksmai (pasiūlyti, balsuoti, įvesti išlaidą, parašyti žinutę) – ne daugiau kaip 3 paspaudimai iš kelionės lango.
- **N14.3** Formose įprastos reikšmės įrašytos iš anksto (išlaidą mokėjo pats naudotojas, dalijama visiems nariams).
- **N14.4** Telefone mygtukai ir nuorodos ≥ 44 × 44 px.
