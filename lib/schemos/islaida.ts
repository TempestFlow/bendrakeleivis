// Išlaidos formos patikra (R6.1). Klaidos rodomos prie laukų ir pasako, ką pataisyti (N4.1).
// Tas pačias taisykles dar kartą tikrina DB funkcija issaugoti_islaida.
import { z } from "@/lib/schemos/zod";
import { t } from "@/lib/i18n";
import { nuskaitytiSuma } from "@/lib/islaidos";
import { arTeisingaData } from "@/lib/schemos/kelione";

export const islaidosSchema = z.object({
  id: z.uuid({ error: t("bendra.nepavykoIssaugoti") }),
  // Suma: „12,50“ → 1250 centų; 0, neigiama ar ne skaičius – klaida prie lauko „Suma“ (TA31)
  // Rezultatas – suma CENTAIS (sveikasis skaičius)
  suma: z
    .string()
    .trim()
    .transform((tekstas, ctx) => {
      const centai = nuskaitytiSuma(tekstas);
      if (centai === null && tekstas !== "" && !/^[−-]/.test(tekstas)) {
        ctx.addIssue({ code: "custom", message: t("islaidos.forma.netinkamaSuma") });
        return z.NEVER;
      }
      if (centai === null || centai <= 0) {
        ctx.addIssue({ code: "custom", message: t("islaidos.forma.iveskiteSuma") });
        return z.NEVER;
      }
      return centai;
    }),
  aprasymas: z
    .string()
    .trim()
    .min(1, { error: t("islaidos.forma.iveskiteAprasyma") })
    .max(200, { error: t("islaidos.forma.aprasymasIlgas") }),
  data: z.string().trim().refine(arTeisingaData, { error: t("islaidos.forma.netinkamaData") }),
  mokejoId: z.uuid({ error: t("islaidos.forma.pasirinkiteMoketoja") }),
  dalyviai: z
    .array(z.uuid({ error: t("islaidos.forma.pasirinkiteNari") }))
    .min(1, { error: t("islaidos.forma.pasirinkiteNari") }),
});

export type IslaidosDuomenys = z.infer<typeof islaidosSchema>;

/** Formos laukai iš FormData (dalyviai – pažymėti žymimieji langeliai). */
export function islaidosLaukai(formData: FormData) {
  const tekstas = (laukas: string) => {
    const r = formData.get(laukas);
    return typeof r === "string" ? r : "";
  };
  return {
    id: tekstas("id"),
    suma: tekstas("suma"),
    aprasymas: tekstas("aprasymas"),
    data: tekstas("data"),
    mokejoId: tekstas("mokejoId"),
    dalyviai: formData.getAll("dalyviai").filter((x): x is string => typeof x === "string"),
  };
}
