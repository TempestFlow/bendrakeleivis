// „Reikia jūsų dėmesio“, varpelis ir skirtukų skaitikliai (P3, verslo taisyklė 18).
// Pranešimų lentelės modelyje nėra – viskas skaičiuojama iš esamų duomenų:
//   – laukiantys balsavimai (krypties ir datų apklausos, vietų pasiūlymai, už kuriuos dar nebalsuota);
//   – organizatoriui – lygiosios, kurias reikia išspręsti;
//   – atsiskaitymai, kuriuos naudotojas (gavėjas) turi patvirtinti.
// Čia tik grynosios funkcijos – duomenis paima lib/keliones.ts.

export type Apklausa = "kryptis" | "datos";

export type KelionesEilute = {
  id: string;
  pavadinimas: string;
  organizatoriusId: string;
  kryptis: string | null;
  pradziosData: string | null;
  pabaigosData: string | null;
  busena: "planuojama" | "uzbaigta";
  uzbaigimoData: string | null;
};

export type NarioEilute = {
  naudotojasId: string;
  vardas: string;
  role: "organizatorius" | "dalyvis";
  narystesBusena: "aktyvi" | "pasalintas";
  paskyrosBusena: "aktyvi" | "uzblokuota" | "istrinta";
  prisijungimoData: string;
};

export type PasiulymoEilute = {
  id: string;
  tipas: "vieta" | "kryptis" | "datos";
  reiksme: string;
  busena: "balsuojama" | "priimtas" | "atmestas" | "istrintas";
  autoriusId: string;
  sukurta: string;
  komentaras: string | null;
  /** Vietai: diena (≥ 1) ir koordinatės, jei vieta rasta žemėlapyje. */
  diena: number | null;
  platuma: number | null;
  ilguma: number | null;
  balsai: { naudotojasId: string; reiksme: "uz" | "pries" }[];
};

export type AtsiskaitymoEilute = {
  id: string;
  moketojasId: string;
  gavejasId: string;
  suma: number;
  busena: "laukia" | "patvirtintas" | "atmestas";
};

export type DemesioIrasas =
  | { tipas: "apklausa"; apklausa: Apklausa; balsavo: number; is: number }
  | { tipas: "lygiosios"; apklausa: Apklausa }
  | { tipas: "vieta"; pasiulymasId: string; pavadinimas: string; autorius: string }
  | { tipas: "atsiskaitymas"; atsiskaitymasId: string; moketojas: string; suma: number };

/** Aktyvūs nariai narių sąrašo tvarka: prisijungimo data, tada id (kaip ir išlaidų dalijime). */
export function aktyvusNariai(nariai: NarioEilute[]): NarioEilute[] {
  return nariai
    .filter((n) => n.narystesBusena === "aktyvi")
    .sort((a, b) => a.prisijungimoData.localeCompare(b.prisijungimoData) || a.naudotojasId.localeCompare(b.naudotojasId));
}

/**
 * Kas balsuoja: aktyvūs nariai su aktyvia paskyra (tas pats, kaip DB funkcija balsuotojai()).
 * Užblokuoto ar ištrinto nario balso nelaukiama.
 */
export function balsuotojai(nariai: NarioEilute[]): Set<string> {
  return new Set(nariai.filter((n) => n.narystesBusena === "aktyvi" && n.paskyrosBusena === "aktyvi").map((n) => n.naudotojasId));
}

/** Ar krypties / datų dar neišrinkta (jei organizatorius nurodė kurdamas – jau išrinkta). */
export function arIsrinkta(kelione: KelionesEilute, apklausa: Apklausa): boolean {
  return apklausa === "kryptis" ? kelione.kryptis !== null : kelione.pradziosData !== null;
}

/**
 * Vykstančios krypties ar datų apklausos būsena: kiek balsuotojų jau balsavo (už bet kurį
 * variantą – kiekvienas balsuoja už vieną) ir ar balsavo konkretus naudotojas.
 * Jei apklausa nevyksta (išrinkta arba variantų nėra) – null.
 */
export function apklausosBusena(
  kelione: KelionesEilute,
  apklausa: Apklausa,
  pasiulymai: PasiulymoEilute[],
  kasBalsuoja: Set<string>,
): { balsavo: Set<string>; is: number } | null {
  if (arIsrinkta(kelione, apklausa)) return null;
  const variantai = pasiulymai.filter((p) => p.tipas === apklausa && p.busena === "balsuojama");
  if (variantai.length === 0) return null;
  const balsavo = new Set(variantai.flatMap((p) => p.balsai.map((b) => b.naudotojasId)).filter((id) => kasBalsuoja.has(id)));
  return { balsavo, is: kasBalsuoja.size };
}

/** Kelionės antraštei: „datos renkamos (balsavo 3 iš 4)“. */
export function datuBalsavimas(kelione: KelionesEilute, nariai: NarioEilute[], pasiulymai: PasiulymoEilute[]) {
  const busena = apklausosBusena(kelione, "datos", pasiulymai, balsuotojai(nariai));
  return busena ? { balsavo: busena.balsavo.size, is: busena.is } : null;
}

/** Vienos kelionės įrašai „Reikia jūsų dėmesio“ naudotojui. Užbaigtoje kelionėje – nieko. */
export function demesioIrasai(p: {
  kelione: KelionesEilute;
  nariai: NarioEilute[];
  pasiulymai: PasiulymoEilute[];
  atsiskaitymai: AtsiskaitymoEilute[];
  naudotojasId: string;
}): DemesioIrasas[] {
  const { kelione, nariai, pasiulymai, atsiskaitymai, naudotojasId } = p;
  if (kelione.busena !== "planuojama") return [];

  const kasBalsuoja = balsuotojai(nariai);
  const vardas = new Map(nariai.map((n) => [n.naudotojasId, n.vardas]));
  const irasai: DemesioIrasas[] = [];

  for (const apklausa of ["kryptis", "datos"] as const) {
    const busena = apklausosBusena(kelione, apklausa, pasiulymai, kasBalsuoja);
    if (!busena) continue;
    if (kasBalsuoja.has(naudotojasId) && !busena.balsavo.has(naudotojasId)) {
      irasai.push({ tipas: "apklausa", apklausa, balsavo: busena.balsavo.size, is: busena.is });
    } else if (busena.balsavo.size === busena.is && kelione.organizatoriusId === naudotojasId) {
      // Balsavo visi, o apklausa vis dar vyksta – vadinasi, lygiosios (taisyklė 11)
      irasai.push({ tipas: "lygiosios", apklausa });
    }
  }

  if (kasBalsuoja.has(naudotojasId)) {
    pasiulymai
      .filter((x) => x.tipas === "vieta" && x.busena === "balsuojama" && !x.balsai.some((b) => b.naudotojasId === naudotojasId))
      .sort((a, b) => a.sukurta.localeCompare(b.sukurta))
      .forEach((x) =>
        irasai.push({ tipas: "vieta", pasiulymasId: x.id, pavadinimas: x.reiksme, autorius: vardas.get(x.autoriusId) ?? "" }),
      );
  }

  atsiskaitymai
    .filter((a) => a.busena === "laukia" && a.gavejasId === naudotojasId)
    .forEach((a) =>
      irasai.push({ tipas: "atsiskaitymas", atsiskaitymasId: a.id, moketojas: vardas.get(a.moketojasId) ?? "", suma: a.suma }),
    );

  return irasai;
}

/** Skirtukų skaitikliai: „Pasiūlymai“ – laukiantys balsavimai, „Išlaidos“ – laukiantys patvirtinimai. */
export function skirtukuSkaitikliai(irasai: DemesioIrasas[]) {
  return {
    pasiulymai: irasai.filter((i) => i.tipas !== "atsiskaitymas").length,
    islaidos: irasai.filter((i) => i.tipas === "atsiskaitymas").length,
  };
}

/** Kiek balsų „už“ surinko kiekvienas variantas (daugiausia surinkęs – pirmas). */
export function variantuBalsai(pasiulymai: PasiulymoEilute[], apklausa: Apklausa, tikBalsuojami: boolean) {
  return pasiulymai
    .filter((p) => p.tipas === apklausa && p.busena !== "istrintas" && (!tikBalsuojami || p.busena === "balsuojama"))
    .map((p) => ({ reiksme: p.reiksme, balsai: p.balsai.filter((b) => b.reiksme === "uz").length, sukurta: p.sukurta }))
    .sort((a, b) => b.balsai - a.balsai || a.sukurta.localeCompare(b.sukurta));
}
