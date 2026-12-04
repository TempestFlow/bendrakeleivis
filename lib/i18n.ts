// Sąsajos tekstai laikomi viename kalbos faile messages/lt.json (N10.3).
// Funkcija t() suranda tekstą pagal raktą „skyrius.raktas“ ir įstato parametrus {vardas}.
import lt from "@/messages/lt.json";

/** Daugiskaitos formos: lietuvių kalboje reikia trijų (1 narys, 2 nariai, 10 narių). */
type Daugiskaita = { one: string; few: string; other: string };

// Visi kalbos failo raktai „a.b.c“ pavidalu. TypeScript patikrina, kad raktas tikrai yra
// faile – suklydus rakto pavadinime projektas nesikompiliuoja.
type Raktai<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string
    ? `${P}${K}`
    : T[K] extends Daugiskaita
      ? `${P}${K}`
      : T[K] extends readonly unknown[]
        ? never
        : Raktai<T[K], `${P}${K}.`>;
}[keyof T & string];

export type Raktas = Raktai<typeof lt>;
export type Parametrai = Record<string, string | number>;

// Intl.PluralRules žino lietuvių kalbos taisykles: 1, 21, 101 → „one“; 2–9, 22–29 → „few“;
// 0, 10–20, 30 → „other“ (trupmenoms – „many“, jas rodome kaip „other“).
const daugiskaitosTaisykles = new Intl.PluralRules("lt");

export function t(raktas: Raktas, parametrai: Parametrai = {}): string {
  const reiksme = raktas
    .split(".")
    .reduce<unknown>((objektas, dalis) => (objektas as Record<string, unknown> | undefined)?.[dalis], lt);

  let tekstas: string;
  if (typeof reiksme === "string") {
    tekstas = reiksme;
  } else if (reiksme && typeof reiksme === "object" && "other" in reiksme) {
    const formos = reiksme as Daugiskaita;
    const forma = daugiskaitosTaisykles.select(Number(parametrai.n));
    tekstas = forma === "one" || forma === "few" ? formos[forma] : formos.other;
  } else {
    throw new Error(`Kalbos faile nėra rakto „${raktas}“`);
  }

  return tekstas.replace(/\{(\w+)\}/g, (visas, vardas: string) =>
    vardas in parametrai ? String(parametrai[vardas]) : visas,
  );
}

/** Visas kalbos failas – ilgiems tekstams (pvz., privatumo politikai), kurie yra sąrašai. */
export const zodynas = lt;
