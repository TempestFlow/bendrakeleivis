import { inicialas } from "@/lib/formatai";

const dydziai = {
  maz: "size-6 text-[11px]",
  vid: "size-8 text-sm",
  did: "size-10 text-base",
};

/** Apskritimas su vardo pirmąja raide (maketuose – narių „avatarai“). */
export function Inicialai({ vardas, dydis = "vid" }: { vardas: string; dydis?: keyof typeof dydziai }) {
  return (
    <span
      aria-hidden="true"
      title={vardas}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-2 border-neutral-800 bg-white font-bold text-neutral-900 ${dydziai[dydis]}`}
    >
      {inicialas(vardas)}
    </span>
  );
}

/** Kelių narių inicialai vienoje eilėje (J O T E). Vardai pasiekiami ir ekrano skaitytuvams. */
export function InicialuEile({ vardai, dydis = "vid" }: { vardai: string[]; dydis?: keyof typeof dydziai }) {
  return (
    <ul className="flex -space-x-1">
      {vardai.map((vardas, i) => (
        <li key={`${vardas}-${i}`}>
          <Inicialai vardas={vardas} dydis={dydis} />
          <span className="sr-only">{vardas}</span>
        </li>
      ))}
    </ul>
  );
}
