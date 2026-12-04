// Vietų paieška (R4.2, N7.1): Nominatim atsakymo pavertimas į mūsų formatą.
// Pačią užklausą siunčia serverio maršrutas app/api/vietos/route.ts.

export type RastaVieta = {
  /** Trumpas pavadinimas, pvz., „Trastevere“ – juo užpildomas pasiūlymo pavadinimas. */
  pavadinimas: string;
  /** Visas adresas, pvz., „Trastevere, Roma, Lazio, Italia“ – rodomas rezultatų sąraše. */
  adresas: string;
  platuma: number;
  ilguma: number;
};

export const PAIESKOS_ILGIS = { min: 2, max: 200 } as const;

/** Paieškos tekstas be tarpų kraštuose; null – per trumpas ar per ilgas. */
export function paieskosTekstas(q: string | null | undefined): string | null {
  const tekstas = (q ?? "").trim().replace(/\s+/g, " ");
  return tekstas.length >= PAIESKOS_ILGIS.min && tekstas.length <= PAIESKOS_ILGIS.max ? tekstas : null;
}

type NominatimIrasas = { name?: unknown; display_name?: unknown; lat?: unknown; lon?: unknown };

/** Nominatim `format=jsonv2` atsakymas → rastos vietos. Netinkami įrašai praleidžiami. */
export function nominatimVietos(atsakymas: unknown): RastaVieta[] {
  if (!Array.isArray(atsakymas)) return [];
  const vietos: RastaVieta[] = [];
  for (const irasas of atsakymas as NominatimIrasas[]) {
    const platuma = Number(irasas?.lat);
    const ilguma = Number(irasas?.lon);
    const adresas = typeof irasas?.display_name === "string" ? irasas.display_name.trim() : "";
    if (!adresas || !Number.isFinite(platuma) || !Number.isFinite(ilguma)) continue;
    if (Math.abs(platuma) > 90 || Math.abs(ilguma) > 180) continue;
    const vardas = typeof irasas.name === "string" && irasas.name.trim() ? irasas.name.trim() : adresas.split(",")[0].trim();
    vietos.push({ pavadinimas: vardas.slice(0, 200), adresas: adresas.slice(0, 300), platuma, ilguma });
  }
  return vietos;
}
