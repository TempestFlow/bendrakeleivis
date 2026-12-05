// Pasiūlymo formos patikra (R4.1): vieta ar veikla, kryptis arba datos.
// Rezultatas – tiesiai DB eilutės laukai (reiksme, komentaras, diena, platuma, ilguma).
import { z } from "@/lib/schemos/zod";
import { t } from "@/lib/i18n";
import { arTeisingaData } from "@/lib/schemos/kelione";

const tekstas = z.string().trim();
const skaicius = z
  .string()
  .trim()
  .transform((s) => (s === "" ? null : Number(s)));

export const pasiulymoSchema = z
  .object({
    tipas: z.enum(["vieta", "kryptis", "datos"], { error: t("pasiulymai.pasirinkiteTipa") }),
    pavadinimas: tekstas.max(200, { error: t("pasiulymai.pavadinimasIlgas") }),
    miestas: tekstas.max(100, { error: t("pasiulymai.miestasIlgas") }),
    pradzia: tekstas,
    pabaiga: tekstas,
    diena: skaicius,
    komentaras: tekstas.max(500, { error: t("pasiulymai.komentarasIlgas") }),
    platuma: skaicius,
    ilguma: skaicius,
  })
  .superRefine((d, ctx) => {
    const klaida = (laukas: string, raktas: Parameters<typeof t>[0]) =>
      ctx.addIssue({ code: "custom", path: [laukas], message: t(raktas) });
    if (d.tipas === "vieta") {
      if (!d.pavadinimas) klaida("pavadinimas", "pasiulymai.iveskitePavadinima");
      if (d.diena === null || !Number.isInteger(d.diena) || d.diena < 1) klaida("diena", "pasiulymai.pasirinkiteDiena");
    }
    if (d.tipas === "kryptis" && !d.miestas) klaida("miestas", "pasiulymai.iveskiteMiesta");
    if (d.tipas === "datos") {
      if (!arTeisingaData(d.pradzia)) klaida("pradzia", "pasiulymai.netinkamaData");
      if (!arTeisingaData(d.pabaiga)) klaida("pabaiga", "pasiulymai.netinkamaData");
      else if (arTeisingaData(d.pradzia) && d.pabaiga < d.pradzia) klaida("pabaiga", "pasiulymai.pabaigaAnkstesne");
    }
  })
  .transform((d) => {
    // Koordinatės – tik vietai ir tik abi kartu (kitaip jų neįrašome)
    const koordinates =
      d.tipas === "vieta" &&
      d.platuma !== null &&
      d.ilguma !== null &&
      Number.isFinite(d.platuma) &&
      Number.isFinite(d.ilguma) &&
      Math.abs(d.platuma) <= 90 &&
      Math.abs(d.ilguma) <= 180;
    return {
      tipas: d.tipas,
      reiksme: d.tipas === "vieta" ? d.pavadinimas : d.tipas === "kryptis" ? d.miestas : `${d.pradzia}/${d.pabaiga}`,
      komentaras: d.komentaras === "" ? null : d.komentaras,
      diena: d.tipas === "vieta" ? d.diena : null,
      platuma: koordinates ? d.platuma : null,
      ilguma: koordinates ? d.ilguma : null,
    };
  });

export type PasiulymoDuomenys = z.output<typeof pasiulymoSchema>;

/** FormData → objektas schemai (trūkstami laukai – tušti tekstai). */
export function pasiulymoLaukai(formData: FormData) {
  const laukas = (vardas: string) => {
    const r = formData.get(vardas);
    return typeof r === "string" ? r : "";
  };
  return Object.fromEntries(
    ["tipas", "pavadinimas", "miestas", "pradzia", "pabaiga", "diena", "komentaras", "platuma", "ilguma"].map((v) => [v, laukas(v)]),
  );
}
