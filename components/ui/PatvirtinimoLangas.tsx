"use client";

import { useEffect, useId, useRef } from "react";
import { Mygtukas } from "@/components/ui/Mygtukas";
import { t } from "@/lib/i18n";

type Savybes = {
  atidarytas: boolean;
  antraste: string;
  tekstas: string;
  patvirtintiTekstas: string;
  /** Raudonas patvirtinimo mygtukas negrįžtamiems veiksmams (ištrynimas, blokavimas). */
  pavojingas?: boolean;
  /** Kol vyksta užklausa, mygtukas išjungtas – antrą kartą paspausti negalima (N11.4). */
  vykdoma?: boolean;
  onPatvirtinti: () => void;
  onAtsaukti: () => void;
};

/**
 * Patvirtinimo langas prieš negrįžtamus veiksmus (N4.2). Naudojamas naršyklės <dialog>:
 * jis pats sulaiko fokusą lange, užsidaro paspaudus Esc ir yra prieinamas klaviatūra.
 */
export function PatvirtinimoLangas({
  atidarytas,
  antraste,
  tekstas,
  patvirtintiTekstas,
  pavojingas = false,
  vykdoma = false,
  onPatvirtinti,
  onAtsaukti,
}: Savybes) {
  const langas = useRef<HTMLDialogElement>(null);
  const antrastesId = useId();
  const tekstoId = useId();

  useEffect(() => {
    const d = langas.current;
    if (!d) return;
    if (atidarytas && !d.open) d.showModal();
    if (!atidarytas && d.open) d.close();
  }, [atidarytas]);

  return (
    <dialog
      ref={langas}
      aria-labelledby={antrastesId}
      aria-describedby={tekstoId}
      onCancel={(e) => {
        e.preventDefault(); // Esc – tas pats, kas „Atšaukti“
        onAtsaukti();
      }}
      className="w-[calc(100%-2rem)] max-w-md rounded-lg border-2 border-neutral-900 bg-white p-0 text-neutral-900 shadow-[4px_4px_0_rgba(0,0,0,0.25)] backdrop:bg-black/30"
    >
      <div className="p-5">
        <h2 id={antrastesId} className="text-lg font-bold">
          {antraste}
        </h2>
        <p id={tekstoId} className="mt-2">
          {tekstas}
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          {/* Fokusas iš pradžių ant „Atšaukti“ – saugesnis pasirinkimas */}
          <Mygtukas autoFocus onClick={onAtsaukti}>
            {t("bendra.atsaukti")}
          </Mygtukas>
          <Mygtukas variantas={pavojingas ? "pavojingas" : "pagrindinis"} disabled={vykdoma} onClick={onPatvirtinti}>
            {patvirtintiTekstas}
          </Mygtukas>
        </div>
      </div>
    </dialog>
  );
}
