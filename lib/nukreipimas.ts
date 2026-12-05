// Kur galima grąžinti naudotoją po prisijungimo ar nuorodos iš laiško.
// Leidžiame tik savo svetainės kelią („/keliones/…“). Naršyklė „//kitas.lt“, „/\kitas.lt“
// ir net „/<tab>/kitas.lt“ supranta kaip KITĄ svetainę – tai būtų atviras nukreipimas
// (sukčiai galėtų siųsti nuorodą „bendrakeleivis…?grizti=//netikra-svetaine“).
// Todėl kelią išnagrinėjame taip pat, kaip naršyklė, ir tikriname, ar jis liko mūsų svetainėje.

const BAZE = "http://bendrakeleivis.invalid";

/** Saugus savo svetainės kelias arba null, jei kelias veda kitur ar yra neteisingas. */
export function saugusKelias(kelias: string | null | undefined): string | null {
  if (!kelias || !kelias.startsWith("/")) return null;
  try {
    const adresas = new URL(kelias, BAZE);
    if (adresas.origin !== BAZE) return null;
    return adresas.pathname + adresas.search + adresas.hash;
  } catch {
    return null;
  }
}
