# Ekrano nuotraukos D4 dokumentui

`npm run screenshots` – Playwright skriptas, kuris su demonstraciniais duomenimis (`npm run seed`) nufotografuoja langus į `docs/screenshots/`.
Kompiuteris – **1440 × 900**, telefonas – **390 × 844**, `deviceScaleFactor: 2`, be slinkties juostų. **Failų pavadinimai privalomi** – jie jau įrašyti D4 dokumente. Kiekvienas langas turi atrodyti kaip jo maketas (`docs/maketai/`).

| Failas | Langas | Maketas | Kas matoma |
|---|---|---|---|
| `01_prisijungimas.png` | 1 pav. Langas „Prisijungimas ir registracija“ | `09_prisijungimas.png` | Svečias (neprisijungęs), atidaręs kvietimo nuorodą į „Kelionė į Romą“; registracijos formoje parodyta klaida „Šis el. paštas jau užregistruotas“. |
| `02_mano_keliones.png` | 2 pav. Langas „Mano kelionės“ | `10_mano_keliones.png` | Jonas; atidaryta naujos kelionės forma. |
| `03_keliones_apzvalga.png` | 3 pav. Langas „Kelionės apžvalga“ | `11_keliones_apzvalga.png` | Jonas (organizatorius), „Kelionė į Romą“, skirtukas „Apžvalga“. |
| `04_pasiulymai.png` | 4 pav. Langas „Pasiūlymai ir balsavimas“ | `12_pasiulymai.png` | Jonas, skirtukas „Pasiūlymai“; dešinėje – naujo pasiūlymo forma su vietos paieškos rezultatais. |
| `05_dienu_planas.png` | 5 pav. Langas „Dienų planas“ | `13_dienu_planas.png` | Jonas (organizatorius), skirtukas „Dienų planas“; atidarytas vienos veiklos redagavimas. |
| `06_islaidos.png` | 6 pav. Langas „Išlaidos ir skolų suvestinė“ | `14_islaidos.png` | Jonas, skirtukas „Išlaidos“; Tomas jau pažymėjo, kad grąžino 142,00 €. |
| `07_pokalbis.png` | 7 pav. Langas „Grupės pokalbis“ | `15_pokalbis.png` | Jonas, skirtukas „Pokalbis“; viena Eglės žinutė ištrinta. |
| `08_administravimas.png` | 8 pav. Langas „Paskyrų administravimas“ | `16_administravimas.png` | Administratorius; atidarytas blokavimo patvirtinimo langas. |
| `09a_telefonas_pasiulymai.png`, `09b_telefonas_islaidos.png`, `09c_telefonas_nauja_islaida.png` | 9 pav. Sistema telefone: pasiūlymai, išlaidos ir nauja išlaida | `17_telefonas.png` | 390 × 844 px ekranas: a) Jonas – „Pasiūlymai“; b) Eglė – „Išlaidos“ (skolininko vaizdas); c) Eglė – „Nauja išlaida“ (100,00 € trims nariams). |

Jei kuriam vaizdui reikia būsenos, kurios nėra demonstraciniuose duomenyse (pvz., atidaryta forma ar patvirtinimo langas), skriptas ją paruošia pats, o pabaigoje duomenys atkuriami (`npm run seed`).
