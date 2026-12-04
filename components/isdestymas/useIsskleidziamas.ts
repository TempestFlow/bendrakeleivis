"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Išskleidžiamo sąrašo (varpelio, naudotojo meniu) būsena: atsidaro paspaudus mygtuką,
 * užsidaro paspaudus Esc arba pele už jo ribų. Grąžina ref, kurį reikia uždėti ant viso bloko.
 */
export function useIsskleidziamas<T extends HTMLElement>() {
  const [atidarytas, setAtidarytas] = useState(false);
  const blokas = useRef<T>(null);

  useEffect(() => {
    if (!atidarytas) return;
    function uzUz(e: MouseEvent) {
      if (blokas.current && !blokas.current.contains(e.target as Node)) setAtidarytas(false);
    }
    function klavisas(e: KeyboardEvent) {
      if (e.key === "Escape") setAtidarytas(false);
    }
    document.addEventListener("mousedown", uzUz);
    document.addEventListener("keydown", klavisas);
    return () => {
      document.removeEventListener("mousedown", uzUz);
      document.removeEventListener("keydown", klavisas);
    };
  }, [atidarytas]);

  return { atidarytas, setAtidarytas, blokas };
}
