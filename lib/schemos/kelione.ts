// Kelionės formų patikra (zod): nauja kelionė (R2.1), rezervacijos nuoroda (P5), kvietimas el. paštu (R3.1).
import { z } from "@/lib/schemos/zod";
import { t } from "@/lib/i18n";

/** Tikra kalendoriaus data MMMM-MM-DD (ne 2027-02-30). */
export function arTeisingaData(tekstas: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tekstas)) return false;
  const d = new Date(`${tekstas}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === tekstas;
}

const neprivalomaData = z
  .string()
  .trim()
  .refine((d) => d === "" || arTeisingaData(d), { error: t("naujaKelione.netinkamaData") })
  .transform((d) => (d === "" ? null : d));

export const naujosKelionesSchema = z
  .object({
    pavadinimas: z
      .string()
      .trim()
      .min(1, { error: t("naujaKelione.iveskitePavadinima") })
      .max(100, { error: t("naujaKelione.pavadinimasIlgas") }),
    kryptis: z
      .string()
      .trim()
      .max(100, { error: t("naujaKelione.kryptisIlga") })
      .transform((k) => (k === "" ? null : k)),
    pradzia: neprivalomaData,
    pabaiga: neprivalomaData,
  })
  // Datos nurodomos abi kartu arba nė vienos; pabaiga ne ankstesnė už pradžią (klaida – prie pabaigos)
  .superRefine((d, ctx) => {
    if (d.pradzia && !d.pabaiga) ctx.addIssue({ code: "custom", path: ["pabaiga"], message: t("naujaKelione.reikiaAbiejuDatu") });
    if (!d.pradzia && d.pabaiga) ctx.addIssue({ code: "custom", path: ["pradzia"], message: t("naujaKelione.reikiaPradzios") });
    if (d.pradzia && d.pabaiga && d.pabaiga < d.pradzia) {
      ctx.addIssue({ code: "custom", path: ["pabaiga"], message: t("naujaKelione.pabaigaAnkstesne") });
    }
  });

export const rezervacijosSchema = z.object({
  pavadinimas: z
    .string()
    .trim()
    .min(1, { error: t("rezervacijos.iveskitePavadinima") })
    .max(200, { error: t("rezervacijos.pavadinimasIlgas") }),
  // Tik http(s) nuorodos – „javascript:“ ir panašios atmetamos (N12.6)
  nuoroda: z
    .string()
    .trim()
    .max(2000, { error: t("rezervacijos.netinkamaNuoroda") })
    .pipe(z.url({ protocol: /^https?$/, hostname: z.regexes.domain, error: t("rezervacijos.netinkamaNuoroda") })),
});

/** Kvietimo el. paštas – su savo klaidos tekstu („draugo el. paštas“). */
export const kvietimoElPastoSchema = z.object({
  elPastas: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: t("pakviesti.iveskiteElPasta") })),
});
