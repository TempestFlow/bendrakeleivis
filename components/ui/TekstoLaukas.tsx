import type { InputHTMLAttributes } from "react";
import { CircleAlert } from "lucide-react";

type Savybes = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  etikete: string;
  /** Klaida rodoma prie lauko ir pasako, ką pataisyti (N4.1). */
  klaida?: string;
  pagalba?: string;
  /** Pvz., „sr-only“ – etiketė lieka ekrano skaitytuvams, bet nerodoma (kai lauką aiškina antraštė). */
  etiketesKlases?: string;
};

/** Formos laukas su etikete (label), pagalbos tekstu ir klaida – visi susieti per aria atributus. */
export function TekstoLaukas({ id, etikete, klaida, pagalba, etiketesKlases = "", className = "", ...kitos }: Savybes) {
  const aprasai = [klaida ? `${id}-klaida` : null, pagalba ? `${id}-pagalba` : null].filter(Boolean).join(" ");
  return (
    <div className={className}>
      <label htmlFor={id} className={`mb-1 block text-sm font-medium ${etiketesKlases}`}>
        {etikete}
      </label>
      <input
        id={id}
        aria-invalid={klaida ? true : undefined}
        aria-describedby={aprasai || undefined}
        className="min-h-11 w-full rounded-md border border-neutral-500 bg-white px-3 text-base placeholder:text-neutral-500 aria-invalid:border-2 aria-invalid:border-red-700 md:min-h-10"
        {...kitos}
      />
      {klaida && (
        <p id={`${id}-klaida`} className="mt-1 flex items-start gap-1 text-sm text-red-800">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {klaida}
        </p>
      )}
      {pagalba && (
        <p id={`${id}-pagalba`} className="mt-1 text-sm text-neutral-600">
          {pagalba}
        </p>
      )}
    </div>
  );
}
