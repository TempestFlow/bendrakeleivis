// Naujų žinučių skaičiavimas (verslo taisyklė 18). Pranešimų lentelės modelyje nėra, todėl
// „matyta iki“ laikas saugomas naršyklės localStorage (raktas – kiekvienai kelionei atskirai).
// Čia – grynosios funkcijos (be naršyklės), kad jas būtų galima testuoti.

/** Žinučių laikai, iš kurių skaičiuojamos naujos žinutės (serveris juos paima su kelionės suvestine). */
export type ZinuciuLaikai = {
  /** Kitų narių žinučių išsiuntimo laikai (ISO), ir ištrintų – jos irgi buvo naujos. */
  kitu: string[];
  /** Paskutinės mano žinutės laikas (null – dar nerašiau). */
  savoPaskutine: string | null;
  /** Kada prisijungiau prie kelionės – senesnės žinutės „naujomis“ nelaikomos. */
  prisijungimas: string | null;
};

export const matytaRaktas = (kelionesId: string) => `bendrakeleivis.matyta.${kelionesId}`;

/**
 * Iki kada žinutės laikomos matytomis: vėliausias iš trijų laikų –
 * išsaugotas naršyklėje, mano paskutinės žinutės (rašydamas aš jas mačiau, gal kitame įrenginyje)
 * ir prisijungimo prie kelionės. Jei naršyklė įrašo dar neturi (pvz., kitas įrenginys),
 * lieka kiti du (README sprendimas 5).
 */
export function matytaIki(issaugota: string | null, laikai: Pick<ZinuciuLaikai, "savoPaskutine" | "prisijungimas">): number {
  return Math.max(
    ...[issaugota, laikai.savoPaskutine, laikai.prisijungimas].map((x) => (x ? Date.parse(x) : Number.NaN)).filter((x) => !Number.isNaN(x)),
    0,
  );
}

/** Kiek kitų narių žinučių išsiųsta vėliau nei „matyta iki“. */
export function naujuSkaicius(laikai: ZinuciuLaikai, issaugota: string | null): number {
  const riba = matytaIki(issaugota, laikai);
  return laikai.kitu.filter((x) => Date.parse(x) > riba).length;
}
