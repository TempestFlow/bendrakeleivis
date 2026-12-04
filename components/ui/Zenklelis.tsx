import type { ReactNode } from "react";

export type ZenklelioVariantas = "iprastas" | "tamsus" | "punktyrinis" | "akcentas";

const klases: Record<ZenklelioVariantas, string> = {
  iprastas: "border-neutral-600 bg-white text-neutral-900",
  tamsus: "border-neutral-900 bg-neutral-900 text-white",
  punktyrinis: "border-dashed border-neutral-600 bg-white text-neutral-700",
  akcentas: "border-akcentas bg-akcentas-sviesus text-akcentas-tamsus",
};

/** Būsenos ženklelis: „Planuojama“, „Išrinkta“, „Balsuojama“, „Ištrinta“… */
export function Zenklelis({ variantas = "iprastas", children }: { variantas?: ZenklelioVariantas; children: ReactNode }) {
  return (
    <span className={`inline-block rounded border px-2 py-0.5 text-xs leading-5 whitespace-nowrap ${klases[variantas]}`}>
      {children}
    </span>
  );
}
