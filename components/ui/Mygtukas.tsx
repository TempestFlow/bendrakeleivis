import type { ButtonHTMLAttributes, ReactNode } from "react";

export type MygtukoVariantas = "pagrindinis" | "antrinis" | "pavojingas" | "tekstinis";

const variantuKlases: Record<MygtukoVariantas, string> = {
  pagrindinis: "border-akcentas bg-akcentas text-white hover:bg-akcentas-tamsus",
  antrinis: "border-neutral-500 bg-white text-neutral-900 hover:bg-neutral-100",
  pavojingas: "border-red-700 bg-red-700 text-white hover:bg-red-800",
  tekstinis: "border-transparent bg-transparent text-neutral-900 underline underline-offset-2 hover:bg-neutral-100",
};

/**
 * Mygtuko klasės. Naudojamos ir <button>, ir nuorodoms (<Link>), kurios atrodo kaip mygtukai.
 * Telefone mygtukas ne mažesnis nei 44 × 44 px (N14.4), kompiuteryje – kompaktiškesnis.
 */
export function mygtukoKlases(variantas: MygtukoVariantas = "antrinis", papildomos = ""): string {
  return [
    "inline-flex items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium whitespace-nowrap",
    "min-h-11 min-w-11 md:min-h-9 md:min-w-9 transition-colors",
    "disabled:cursor-not-allowed disabled:border-neutral-300 disabled:bg-neutral-100 disabled:text-neutral-500",
    variantuKlases[variantas],
    papildomos,
  ].join(" ");
}

type MygtukoSavybes = ButtonHTMLAttributes<HTMLButtonElement> & {
  variantas?: MygtukoVariantas;
  ikona?: ReactNode;
};

export function Mygtukas({ variantas = "antrinis", ikona, className = "", type = "button", children, ...kitos }: MygtukoSavybes) {
  return (
    <button type={type} className={mygtukoKlases(variantas, className)} {...kitos}>
      {ikona}
      {children}
    </button>
  );
}

type PiktogramosMygtukoSavybes = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Būtinas: piktograma be teksto turi turėti pavadinimą ekrano skaitytuvams (WCAG). */
  etikete: string;
  variantas?: MygtukoVariantas;
};

/** Mygtukas tik su piktograma (pvz., šiukšliadėžė „Ištrinti“, N3.3). */
export function PiktogramosMygtukas({ etikete, variantas = "antrinis", className = "", type = "button", children, ...kitos }: PiktogramosMygtukoSavybes) {
  return (
    <button type={type} aria-label={etikete} title={etikete} className={mygtukoKlases(variantas, `px-0 ${className}`)} {...kitos}>
      {children}
    </button>
  );
}
