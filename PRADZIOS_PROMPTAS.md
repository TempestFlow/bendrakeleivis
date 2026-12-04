# Kaip pradėti su Claude Code

1. Įsidiekite „Node.js“ (LTS), „Git“ ir „Docker Desktop“ (reikia vietinei „Supabase“).
2. Išskleiskite archyvą – gausite aplanką `bendrakeleivis` (tai ir bus projekto aplankas, `CLAUDE.md` – jo šaknyje).
3. Atsidarykite terminalą tame aplanke, paleiskite `claude` ir įklijuokite žemiau esantį promptą.

`CLAUDE.md` Claude Code perskaito automatiškai kiekvieną kartą, todėl kitose sesijose užtenka parašyti, pvz., „Tęsk nuo 4 etapo“.

## Promptas

```
Labas! Šiame aplanke yra mūsų ISPK projekto „Bendrakeleivis“ specifikacija: CLAUDE.md, docs/ (reikalavimai, testavimo atvejai, ekrano nuotraukų sąrašas) ir maketai docs/maketai/*.png.

1. Perskaityk CLAUDE.md ir visus docs/ failus. Peržiūrėk VISUS paveikslėlius docs/maketai/: maketus 09–17, DB modelį 01, būsenų diagramas 04–07 ir sprendimų medį 08.
2. Pateik trumpą įgyvendinimo planą pagal CLAUDE.md etapus ir pasakyk, ką turiu įdiegti ar susikurti (Docker Desktop, Supabase, GitHub saugykla, Vercel, „Google“ OAuth). Jei kas nors specifikacijoje neaišku ar prieštarauja – paklausk prieš pradėdamas.
3. Kai patvirtinsiu, dirbk etapais: po kiekvieno paleisk lint ir testus, padaryk commit ir lietuviškai trumpai paaiškink, ką padarei ir kodėl – turėsiu tai paaiškinti dėstytojui.

Svarbu: DB lentelių ir stulpelių pavadinimai, komandų pavadinimai, testų numeriai (TA1–TA57) ir ekrano nuotraukų failų pavadinimai turi būti tokie, kaip CLAUDE.md ir docs/ – jie jau įrašyti mūsų D4 dokumente.
```

## Kai Claude Code baigs
D4 dokumentui užbaigti reikės šių failų iš projekto aplanko:
- `docs/screenshots/*.png` – ekrano nuotraukos (1–9 pav.);
- `docs/testu_rezultatai.md` – testų būsenos (3 lentelė);
- `docs/D4_ataskaitai.md` – nuorodos, nukrypimai nuo D3, testų suvestinė.
