"use client";

import { useState, type InputHTMLAttributes } from "react";
import { CircleAlert } from "lucide-react";
import { t } from "@/lib/i18n";

type Savybes = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  id: string;
  etikete: string;
  klaida?: string;
  pagalba?: string;
};

/** Slaptažodžio laukas su mygtuku „Rodyti“ (09 maketas). Klaida ir pagalba susietos per aria. */
export function SlaptazodzioLaukas({ id, etikete, klaida, pagalba, className = "", ...kitos }: Savybes) {
  const [rodomas, setRodomas] = useState(false);
  const aprasai = [klaida ? `${id}-klaida` : null, pagalba ? `${id}-pagalba` : null].filter(Boolean).join(" ");

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {etikete}
      </label>
      <div className="relative">
        <input
          id={id}
          type={rodomas ? "text" : "password"}
          aria-invalid={klaida ? true : undefined}
          aria-describedby={aprasai || undefined}
          className="min-h-11 w-full rounded-md border border-neutral-500 bg-white py-0 pr-24 pl-3 text-base aria-invalid:border-2 aria-invalid:border-red-700 md:min-h-10"
          {...kitos}
        />
        <button
          type="button"
          onClick={() => setRodomas((r) => !r)}
          aria-label={rodomas ? t("prisijungimas.sleptiSlaptazodi") : t("prisijungimas.rodytiSlaptazodi")}
          aria-pressed={rodomas}
          className="absolute inset-y-0 right-0 min-w-11 rounded-r-md px-3 text-sm underline underline-offset-2 hover:bg-neutral-100"
        >
          {rodomas ? t("prisijungimas.slepti") : t("prisijungimas.rodyti")}
        </button>
      </div>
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
