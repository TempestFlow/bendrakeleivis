// Dienų planas (R5.1–R5.3, verslo taisyklė 13) – grynosios funkcijos be duomenų bazės.
// Įrašų tvarką saugo DB stulpelis `eiles_nr`; ištrynus įrašą tarpai numeracijoje lieka,
// todėl sąraše ir žemėlapyje rodomas numeris = vieta dienos sąraše (1, 2, 3…).
import type { KelionesEilute, PasiulymoEilute } from "@/lib/demesys";
import { kelionesDienos } from "@/lib/balsavimas";

export type PlanoIrasas = {
  id: string;
  diena: number;
  eilesNr: number;
  vieta: string;
  /** „09:00“ arba null, jei laikas nenurodytas. */
  laikas: string | null;
  autoriusId: string | null;
  platuma: number | null;
  ilguma: number | null;
};

export type PlanoDiena = { diena: number; irasai: PlanoIrasas[] };

/** DB `time` reikšmė „09:00:00“ → „09:00“. */
export function laikoTekstas(laikas: string | null): string | null {
  return laikas ? laikas.slice(0, 5) : null;
}

/**
 * Kiek dienų rodyti plane. Išrinkus datas – visa kelionės trukmė; kol jos renkamos –
 * didžiausia diena iš plano ir neištrintų vietų pasiūlymų (Romai – 3, nes Vatikano
 * muziejai siūlomi 3 dienai). Bent viena diena rodoma visada.
 */
export function planoDienuSkaicius(
  kelione: Pick<KelionesEilute, "pradziosData" | "pabaigosData">,
  irasai: Pick<PlanoIrasas, "diena">[],
  pasiulymai: Pick<PasiulymoEilute, "tipas" | "busena" | "diena">[],
): number {
  const planoDidziausia = Math.max(0, ...irasai.map((i) => i.diena));
  if (kelione.pradziosData && kelione.pabaigosData) return Math.max(kelionesDienos(kelione), planoDidziausia);
  const pasiulymuDidziausia = Math.max(
    0,
    ...pasiulymai.filter((p) => p.tipas === "vieta" && p.busena !== "istrintas").map((p) => p.diena ?? 0),
  );
  return Math.max(1, planoDidziausia, pasiulymuDidziausia);
}

/** Įrašai pagal dienas (ir tuščios dienos), kiekvienoje – lankymo tvarka. */
export function dienomis(irasai: PlanoIrasas[], dienuSkaicius: number): PlanoDiena[] {
  return Array.from({ length: dienuSkaicius }, (_, i) => i + 1).map((diena) => ({
    diena,
    irasai: irasai.filter((x) => x.diena === diena).sort((a, b) => a.eilesNr - b.eilesNr || a.id.localeCompare(b.id)),
  }));
}

/** Sąrašo elementas perkeliamas iš vienos vietos į kitą (tempiant arba „Aukštyn“/„Žemyn“). */
export function perkelti<T>(sarasas: T[], is: number, i: number): T[] {
  if (is === i || is < 0 || i < 0 || is >= sarasas.length || i >= sarasas.length) return sarasas;
  const naujas = [...sarasas];
  const [elementas] = naujas.splice(is, 1);
  naujas.splice(i, 0, elementas);
  return naujas;
}

export type DienosStilius = { fonas: string; tekstas: string; remelis: string };

// Dienos skiriasi ne tik spalva, bet ir forma: nelyginės – pilnas apskritimas,
// lyginės – tuščiaviduris (kaip makete „● 1 diena ○ 2 diena“). Visų spalvų
// kontrastas su baltu fonu ar tekstu ≥ 4,5:1 (WCAG 2.2 AA).
const SPALVOS = ["#262626", "#115e59", "#9a3412", "#1e40af"];

export function dienosStilius(diena: number): DienosStilius {
  const spalva = SPALVOS[Math.floor((diena - 1) / 2) % SPALVOS.length];
  return diena % 2 === 1 ? { fonas: spalva, tekstas: "#ffffff", remelis: spalva } : { fonas: "#ffffff", tekstas: spalva, remelis: spalva };
}
