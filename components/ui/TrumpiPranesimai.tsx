"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Pranesimas, type PranesimoTipas } from "@/components/ui/Pranesimas";

type Rodyti = (tekstas: string, tipas?: PranesimoTipas) => void;
type TrumpasPranesimas = { id: number; tekstas: string; tipas: PranesimoTipas };

const Kontekstas = createContext<Rodyti>(() => {});

/** Trumpas patvirtinimas po sėkmingo veiksmo, pvz., „Išlaida išsaugota“ (N4.4). Dingsta po 5 s. */
export function useTrumpasPranesimas(): Rodyti {
  return useContext(Kontekstas);
}

let kitasId = 1;

export function TrumpuPranesimuTiekejas({ children }: { children: ReactNode }) {
  const [pranesimai, setPranesimai] = useState<TrumpasPranesimas[]>([]);

  const rodyti = useCallback<Rodyti>((tekstas, tipas = "sekme") => {
    const id = kitasId++;
    setPranesimai((esami) => [...esami, { id, tekstas, tipas }]);
    setTimeout(() => setPranesimai((esami) => esami.filter((p) => p.id !== id)), 5000);
  }, []);

  return (
    <Kontekstas.Provider value={rodyti}>
      {children}
      {/* Sritis visada puslapyje, todėl ekrano skaitytuvas perskaito kiekvieną naują pranešimą */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6"
      >
        {pranesimai.map((p) => (
          <Pranesimas key={p.id} tipas={p.tipas} role="none" className="pointer-events-auto w-full max-w-md shadow-lg">
            {p.tekstas}
          </Pranesimas>
        ))}
      </div>
    </Kontekstas.Provider>
  );
}
