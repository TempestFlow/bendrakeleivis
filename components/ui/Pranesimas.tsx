import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { t } from "@/lib/i18n";

export type PranesimoTipas = "informacija" | "ispejimas" | "klaida" | "sekme";

// Informaciniai, įspėjamieji, klaidų ir sėkmės pranešimai skiriasi ir spalva, ir piktograma (N4.4),
// kad juos atskirtų ir spalvų neskiriantys žmonės.
const stiliai = {
  informacija: { klases: "border-sky-300 bg-sky-50 text-sky-950", Ikona: Info },
  ispejimas: { klases: "border-amber-400 bg-amber-50 text-amber-950", Ikona: TriangleAlert },
  klaida: { klases: "border-red-300 bg-red-50 text-red-900", Ikona: CircleAlert },
  sekme: { klases: "border-green-300 bg-green-50 text-green-950", Ikona: CircleCheck },
} satisfies Record<PranesimoTipas, unknown>;

type Savybes = {
  tipas: PranesimoTipas;
  children: ReactNode;
  /** Pagal nutylėjimą klaida – „alert“ (perskaitoma iškart), kiti – „status“. */
  role?: "alert" | "status" | "none";
  className?: string;
};

export function Pranesimas({ tipas, children, role, className = "" }: Savybes) {
  const { klases, Ikona } = stiliai[tipas];
  const galutineRole = role ?? (tipas === "klaida" ? "alert" : "status");
  return (
    <div role={galutineRole === "none" ? undefined : galutineRole}className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${klases} ${className}`}>
      <Ikona aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0">
        <span className="sr-only">{t(`pranesimuTipai.${tipas}`)}: </span>
        {children}
      </div>
    </div>
  );
}
