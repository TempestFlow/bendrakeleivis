"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { mygtukoKlases, type MygtukoVariantas } from "@/components/ui/Mygtukas";
import { t } from "@/lib/i18n";

type Savybes = {
  children: ReactNode;
  variantas?: MygtukoVariantas;
  className?: string;
  /** Formos veiksmas, jei viename <form> yra keli mygtukai */
  formAction?: (formData: FormData) => void;
};

/**
 * Formos pateikimo mygtukas. Kol serveris apdoroja užklausą, mygtukas išjungtas,
 * todėl dvigubas paspaudimas nesukuria dublikato (N11.4).
 */
export function PateiktiMygtukas({ children, variantas = "pagrindinis", className = "", formAction }: Savybes) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      formAction={formAction}
      disabled={pending}
      aria-busy={pending || undefined}
      className={mygtukoKlases(variantas, className)}
    >
      {pending ? t("bendra.kraunama") : children}
    </button>
  );
}
