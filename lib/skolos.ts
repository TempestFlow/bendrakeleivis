// Skolų suvestinė (R6.3, R7.1, verslo taisyklės 15–16). Grynosios funkcijos, viskas centais.
// Suvestinė nesaugoma – ji skaičiuojama kiekvieną kartą iš išlaidų ir atsiskaitymų.
import type { Islaida } from "@/lib/islaidos";

export type Atsiskaitymas = {
  id: string;
  moketojasId: string;
  gavejasId: string;
  /** Suma centais. */
  centai: number;
  busena: "laukia" | "patvirtintas" | "atmestas";
  data: string;
};

/** Siūlomas pervedimas: kas (isId) kam (kamId) kiek centų turi pervesti. */
export type Pervedimas = { isId: string; kamId: string; centai: number };

/**
 * Narių balansai centais (taisyklė 15):
 *   balansas = sumokėta − tenkanti dalis + pervesta − gauta.
 * Skaičiuojami tik PATVIRTINTI atsiskaitymai: laukiantis ar atmestas skolos nekeičia.
 * „+“ – nariui turi grąžinti, „−“ – narys turi grąžinti. Balansų suma visada 0 (N11.5),
 * nes kiekviena išlaida kam nors prideda tiek, kiek kitiems atima (dalių suma = išlaidos suma).
 * Tą pačią formulę naudoja DB vaizdas nariu_balansai.
 *
 * @param nariai visi kelionės narių id (ir pašalintų – kad suma liktų 0)
 */
export function balansaiCentais(nariai: string[], islaidos: Islaida[], atsiskaitymai: Atsiskaitymas[]): Map<string, number> {
  const balansai = new Map(nariai.map((id) => [id, 0]));
  const prideti = (id: string, centai: number) => balansai.set(id, (balansai.get(id) ?? 0) + centai);

  for (const islaida of islaidos) {
    prideti(islaida.mokejoId, islaida.centai); // sumokėta
    for (const dalis of islaida.dalys) prideti(dalis.naudotojasId, -dalis.centai); // tenkanti dalis
  }
  for (const a of atsiskaitymai) {
    if (a.busena !== "patvirtintas") continue;
    prideti(a.moketojasId, a.centai); // pervesta
    prideti(a.gavejasId, -a.centai); // gauta
  }
  return balansai;
}

/**
 * Pervedimai, kad visi atsiskaitytų (taisyklė 15, R6.3 – kuo mažiau pervedimų).
 * Kol yra skolų: DAUGIAUSIA skolingas narys moka tam, kuriam turi būti grąžinta DAUGIAUSIA;
 * suma = mažesnioji iš dviejų. Po kiekvieno pervedimo bent vieno iš jų balansas tampa 0,
 * todėl pervedimų ne daugiau nei narių su nenuliniu balansu minus 1.
 * Jei dviejų narių sumos vienodos, pirmesnis yra tas, kuris pirmesnis narių sąrašo tvarka.
 *
 * Demonstraciniai duomenys: Jonas +142, Ona +62, Eglė −26, Tomas −178 →
 *   Tomas → Jonas 142, Tomas → Ona 36, Eglė → Ona 26.
 *
 * @param tvarka narių id narių sąrašo tvarka (lygybėms spręsti)
 */
export function pervedimai(balansai: Map<string, number>, tvarka: string[]): Pervedimas[] {
  const vieta = new Map(tvarka.map((id, i) => [id, i]));
  const eile = (id: string) => vieta.get(id) ?? Number.MAX_SAFE_INTEGER;
  // Darbinės kopijos: skolininkai (kiek turi grąžinti) ir gavėjai (kiek turi gauti)
  const skolininkai = [...balansai].filter(([, b]) => b < 0).map(([id, b]) => ({ id, liko: -b }));
  const gavejai = [...balansai].filter(([, b]) => b > 0).map(([id, b]) => ({ id, liko: b }));
  const didziausias = (sarasas: { id: string; liko: number }[]) =>
    sarasas.reduce((geriausias, x) =>
      x.liko > geriausias.liko || (x.liko === geriausias.liko && eile(x.id) < eile(geriausias.id)) ? x : geriausias,
    );

  const rezultatas: Pervedimas[] = [];
  while (skolininkai.some((s) => s.liko > 0) && gavejai.some((g) => g.liko > 0)) {
    const skolininkas = didziausias(skolininkai.filter((s) => s.liko > 0));
    const gavejas = didziausias(gavejai.filter((g) => g.liko > 0));
    const suma = Math.min(skolininkas.liko, gavejas.liko);
    rezultatas.push({ isId: skolininkas.id, kamId: gavejas.id, centai: suma });
    skolininkas.liko -= suma;
    gavejas.liko -= suma;
  }
  return rezultatas;
}

/**
 * Kiek dar galima pažymėti kaip grąžintą pagal siūlomą pervedimą (taisyklė 16):
 * pervedimo suma minus to paties skolininko tam pačiam gavėjui LAUKIANTYS atsiskaitymai.
 * Pvz., Eglė → Ona 26,00 €, Eglė jau pažymėjo 10,00 € → liko 16,00 € (TA34).
 */
export function likoPazymeti(pervedimas: Pervedimas | undefined, atsiskaitymai: Atsiskaitymas[]): number {
  if (!pervedimas) return 0;
  const laukia = atsiskaitymai
    .filter((a) => a.busena === "laukia" && a.moketojasId === pervedimas.isId && a.gavejasId === pervedimas.kamId)
    .reduce((s, a) => s + a.centai, 0);
  return Math.max(0, pervedimas.centai - laukia);
}

/** Vieno naudotojo suvestinė viršutinėms plytelėms (14 maketas). */
export function manoSuvestine(naudotojasId: string, islaidos: Islaida[], balansai: Map<string, number>) {
  return {
    visos: islaidos.reduce((s, i) => s + i.centai, 0),
    sumokejau: islaidos.filter((i) => i.mokejoId === naudotojasId).reduce((s, i) => s + i.centai, 0),
    manoDalis: islaidos.reduce((s, i) => s + (i.dalys.find((d) => d.naudotojasId === naudotojasId)?.centai ?? 0), 0),
    balansas: balansai.get(naudotojasId) ?? 0,
  };
}
