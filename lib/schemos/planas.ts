// Dienų plano įrašo keitimo patikra (R5.3): diena ir laikas „VV:MM“.
import { z } from "@/lib/schemos/zod";
import { t } from "@/lib/i18n";

/** Laikas 00:00–23:59, visada dviem skaitmenimis (kaip „14:30“). */
export function arTeisingasLaikas(tekstas: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(tekstas);
}

export function planoIrasoSchema(dienuSkaicius: number) {
  return z.object({
    diena: z.coerce
      .number({ error: t("planas.pasirinkiteDiena") })
      .int({ error: t("planas.pasirinkiteDiena") })
      .min(1, { error: t("planas.pasirinkiteDiena") })
      .max(dienuSkaicius, { error: t("planas.pasirinkiteDiena") }),
    laikas: z
      .string()
      .trim()
      .refine((l) => l === "" || arTeisingasLaikas(l), { error: t("planas.netinkamasLaikas") })
      .transform((l) => (l === "" ? null : l)),
  });
}
