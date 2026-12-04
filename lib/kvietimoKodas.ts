// Kvietimo kodas (verslo taisyklė 7, N12.8): 16 atsitiktinių simbolių [A-Za-z0-9]
// iš kriptografiškai saugaus generatoriaus (crypto.getRandomValues).

const SIMBOLIAI = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"; // 62 simboliai
export const KODO_ILGIS = 16;
/** Kvietimas galioja 7 dienas. */
export const KVIETIMO_GALIOJIMAS_DIENOMIS = 7;

/**
 * Sugeneruoja kvietimo kodą. Atsitiktinis baitas (0–255) paverčiamas simboliu tik jei jis
 * mažesnis už 248 (= 4 × 62) – kitaip visi simboliai nebūtų vienodai tikėtini.
 */
export function sukurtiKvietimoKoda(): string {
  let kodas = "";
  while (kodas.length < KODO_ILGIS) {
    for (const baitas of crypto.getRandomValues(new Uint8Array(32))) {
      if (baitas < 248 && kodas.length < KODO_ILGIS) kodas += SIMBOLIAI[baitas % SIMBOLIAI.length];
    }
  }
  return kodas;
}

/**
 * Iš to, ką naudotojas įklijavo („7fQ2mX9pLs4dR8vT“ arba „https://…/k/7fQ2mX9pLs4dR8vT“),
 * ištraukia kvietimo kodą. Netinkamas tekstas → null.
 */
export function kodasIsTeksto(tekstas: string): string | null {
  const svarus = tekstas.trim().replace(/\/+$/, "");
  const atitikmuo = /(?:^|\/k\/)([A-Za-z0-9]{16})$/.exec(svarus);
  return atitikmuo ? atitikmuo[1] : null;
}
