// Paskyros formų patikra (zod). Ta pati schema naudojama serverio veiksmuose –
// serveris tikrina visus duomenis, net jei naršyklė jau patikrino (N12.6).
// Klaidų tekstai – iš kalbos failo, kad prie lauko būtų pasakyta, ką pataisyti (N4.1).
import { z } from "@/lib/schemos/zod";
import { t } from "@/lib/i18n";

const elPastas = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: t("prisijungimas.iveskiteElPasta") }));

// bcrypt naudoja tik pirmus 72 baitus, todėl ilgesnio slaptažodžio neleidžiame.
export const naujasSlaptazodis = z
  .string()
  .min(8, { error: t("registracija.trumpasSlaptazodis") })
  .max(72, { error: t("registracija.ilgasSlaptazodis") });

export const vardas = z
  .string()
  .trim()
  .min(1, { error: t("registracija.iveskiteVarda") })
  .max(100, { error: t("registracija.vardasIlgas") });

export const prisijungimoSchema = z.object({
  elPastas,
  slaptazodis: z.string().min(1, { error: t("prisijungimas.iveskiteSlaptazodi") }),
});

export const registracijosSchema = z.object({
  vardas,
  elPastas,
  slaptazodis: naujasSlaptazodis,
  sutinku: z.literal(true, { error: t("registracija.reikiaSutikimo") }),
});

export const atkurimoSchema = z.object({ elPastas });

export const naujoSlaptazodzioSchema = z
  .object({ slaptazodis: naujasSlaptazodis, pakartotas: z.string() })
  .refine((d) => d.slaptazodis === d.pakartotas, {
    path: ["pakartotas"],
    error: t("atkurimas.nesutampa"),
  });

export const vardoSchema = z.object({ vardas });

/** Lauko pavadinimas → pirmoji jo klaida (rodoma prie lauko). */
export type LaukuKlaidos = Partial<Record<string, string>>;

export function laukuKlaidos(klaida: z.ZodError): LaukuKlaidos {
  const rezultatas: LaukuKlaidos = {};
  for (const problema of klaida.issues) {
    const laukas = String(problema.path[0] ?? "bendra");
    rezultatas[laukas] ??= problema.message;
  }
  return rezultatas;
}
