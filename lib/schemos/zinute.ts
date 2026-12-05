// Pokalbio žinutės patikra (R8.1, taisyklė 17): 1–1000 simbolių po tarpų nukirpimo.
// Tą pačią ribą tikrina ir DB (CHECK char_length(tekstas) between 1 and 1000).
import { z } from "@/lib/schemos/zod";
import { t } from "@/lib/i18n";

export const ZINUTES_ILGIS = 1000;

export const zinutesSchema = z.object({
  id: z.uuid({ error: t("pokalbis.nepavykoIssiusti") }),
  kelionesId: z.uuid({ error: t("pokalbis.nepavykoIssiusti") }),
  tekstas: z
    .string()
    .trim()
    .min(1, { error: t("pokalbis.tusciaZinute") })
    .max(ZINUTES_ILGIS, { error: t("pokalbis.perIlga") }),
});
