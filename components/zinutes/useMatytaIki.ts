"use client";

// „Matyta iki“ laikas iš naršyklės localStorage (verslo taisyklė 18). useSyncExternalStore
// perskaito reikšmę ir perpiešia komponentus, kai ji pasikeičia – ir šiame skirtuke
// (savas įvykis), ir kituose tos pačios naršyklės skirtukuose (įvykis „storage“).
import { useSyncExternalStore } from "react";
import { matytaRaktas } from "@/lib/zinutes";

const IVYKIS = "bendrakeleivis:matyta";

function prenumeruoti(pranesti: () => void) {
  window.addEventListener("storage", pranesti);
  window.addEventListener(IVYKIS, pranesti);
  return () => {
    window.removeEventListener("storage", pranesti);
    window.removeEventListener(IVYKIS, pranesti);
  };
}

/** Perskaito išsaugotą laiką (null – įrašo nėra arba localStorage nepasiekiamas). */
export function skaitytiMatyta(kelionesId: string): string | null {
  try {
    return window.localStorage.getItem(matytaRaktas(kelionesId));
  } catch {
    return null;
  }
}

/** Įrašo naują „matyta iki“ laiką (tik jei jis vėlesnis už esamą). */
export function pazymetiMatyta(kelionesId: string, laikas: string) {
  const esamas = skaitytiMatyta(kelionesId);
  if (esamas && Date.parse(esamas) >= Date.parse(laikas)) return;
  try {
    window.localStorage.setItem(matytaRaktas(kelionesId), laikas);
    window.dispatchEvent(new Event(IVYKIS));
  } catch {
    // Privatus režimas ar pilna saugykla – skaitikliai tiesiog remsis savo žinutėmis
  }
}

/** Serveryje (ir pirmą kartą piešiant naršyklėje) reikšmės nėra – tada null. */
export function useMatytaIki(kelionesId: string): string | null {
  return useSyncExternalStore(
    prenumeruoti,
    () => skaitytiMatyta(kelionesId),
    () => null,
  );
}
