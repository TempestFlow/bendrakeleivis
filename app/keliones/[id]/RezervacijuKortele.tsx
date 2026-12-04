"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { ExternalLink, Link2, Trash2 } from "lucide-react";
import { mygtukoKlases, PiktogramosMygtukas } from "@/components/ui/Mygtukas";
import { PateiktiMygtukas } from "@/components/ui/PateiktiMygtukas";
import { PatvirtinimoLangas } from "@/components/ui/PatvirtinimoLangas";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { TekstoLaukas } from "@/components/ui/TekstoLaukas";
import { useTrumpasPranesimas } from "@/components/ui/TrumpiPranesimai";
import { t } from "@/lib/i18n";
import { pasalintiRezervacija, pridetiRezervacija } from "@/lib/veiksmai/keliones";
import type { FormosBusena } from "@/lib/veiksmai/paskyros";

export type Rezervacija = { id: string; pavadinimas: string; nuoroda: string; trumpa: string };

type Savybes = {
  kelionesId: string;
  rezervacijos: Rezervacija[];
  /** Prideda ir šalina tik organizatorius planuojamoje kelionėje (P5). */
  galiTvarkyti: boolean;
};

/** D. „Rezervacijos“ – apgyvendinimo, transporto nuorodos (P5, 11 maketas). */
export function RezervacijuKortele({ kelionesId, rezervacijos, galiTvarkyti }: Savybes) {
  const [salinama, setSalinama] = useState<Rezervacija | null>(null);
  const [vykdoma, pradeti] = useTransition();
  const rodyti = useTrumpasPranesimas();

  function patvirtintiSalinima() {
    if (!salinama) return;
    pradeti(async () => {
      const rezultatas = await pasalintiRezervacija(kelionesId, salinama.id);
      setSalinama(null);
      if (rezultatas.ok) rodyti(t("rezervacijos.pasalinta"));
      else rodyti(rezultatas.klaida, "klaida");
    });
  }

  return (
    <section aria-labelledby="rezervacijos" className="rounded-lg border-2 border-neutral-900 bg-white p-5">
      <h2 id="rezervacijos" className="mb-2 text-xl font-bold">
        {t("rezervacijos.antraste")}
      </h2>
      {rezervacijos.length === 0 ? (
        <p className="border-t border-neutral-300 py-3 text-neutral-600">{t("rezervacijos.tuscia")}</p>
      ) : (
        <ul>
          {rezervacijos.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 border-t border-neutral-300 py-3">
              <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded border-2 border-neutral-900 bg-neutral-100">
                <Link2 className="size-5 text-neutral-700" />
              </span>
              <div className="min-w-40 flex-1">
                <p className="font-bold break-words">{r.pavadinimas}</p>
                <p className="truncate text-sm text-neutral-600">{r.trumpa}</p>
              </div>
              <a
                href={r.nuoroda}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t("rezervacijos.atidarytiNuoroda", { pavadinimas: r.pavadinimas })}
                className={mygtukoKlases("antrinis")}
              >
                {t("rezervacijos.atidaryti")}
                <ExternalLink aria-hidden="true" className="size-4" />
              </a>
              {galiTvarkyti && (
                <PiktogramosMygtukas etikete={t("rezervacijos.pasalinti", { pavadinimas: r.pavadinimas })} onClick={() => setSalinama(r)}>
                  <Trash2 aria-hidden="true" className="size-4" />
                </PiktogramosMygtukas>
              )}
            </li>
          ))}
        </ul>
      )}

      {galiTvarkyti && <RezervacijosForma kelionesId={kelionesId} />}
      <p className="mt-2 text-sm text-neutral-600">{t("rezervacijos.pastaba")}</p>

      <PatvirtinimoLangas
        atidarytas={salinama !== null}
        antraste={t("rezervacijos.salintiAntraste")}
        tekstas={t("rezervacijos.salintiTekstas", { pavadinimas: salinama?.pavadinimas ?? "" })}
        patvirtintiTekstas={t("rezervacijos.salinti")}
        pavojingas
        vykdoma={vykdoma}
        onPatvirtinti={patvirtintiSalinima}
        onAtsaukti={() => setSalinama(null)}
      />
    </section>
  );
}

function RezervacijosForma({ kelionesId }: { kelionesId: string }) {
  const [busena, veiksmas] = useActionState<FormosBusena, FormData>(pridetiRezervacija, {});
  const [laukai, setLaukai] = useState({ pavadinimas: "", nuoroda: "" });
  const rodyti = useTrumpasPranesimas();
  const ankstesne = useRef(busena);

  // Pavyko – trumpas pranešimas ir tušti laukai kitai nuorodai
  useEffect(() => {
    if (busena !== ankstesne.current && busena.pranesimas) {
      rodyti(busena.pranesimas);
      setLaukai({ pavadinimas: "", nuoroda: "" });
    }
    ankstesne.current = busena;
  }, [busena, rodyti]);

  return (
    <form action={veiksmas} noValidate className="border-t border-neutral-300 pt-3">
      <input type="hidden" name="kelionesId" value={kelionesId} />
      {busena.bendraKlaida && (
        <Pranesimas tipas="klaida" className="mb-3">
          {busena.bendraKlaida}
        </Pranesimas>
      )}
      <div className="grid items-start gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,4fr)_auto]">
        <TekstoLaukas
          id="rezervacijos-pavadinimas"
          name="pavadinimas"
          maxLength={200}
          etikete={t("rezervacijos.pavadinimas")}
          etiketesKlases="sr-only"
          placeholder={t("rezervacijos.pavadinimas")}
          value={laukai.pavadinimas}
          onChange={(e) => setLaukai((l) => ({ ...l, pavadinimas: e.target.value }))}
          klaida={busena.klaidos?.pavadinimas}
        />
        <TekstoLaukas
          id="rezervacijos-nuoroda"
          name="nuoroda"
          type="url"
          inputMode="url"
          maxLength={2000}
          etikete={t("rezervacijos.nuoroda")}
          etiketesKlases="sr-only"
          placeholder={t("rezervacijos.nuorodaPavyzdys")}
          value={laukai.nuoroda}
          onChange={(e) => setLaukai((l) => ({ ...l, nuoroda: e.target.value }))}
          klaida={busena.klaidos?.nuoroda}
        />
        <PateiktiMygtukas variantas="antrinis">{t("rezervacijos.prideti")}</PateiktiMygtukas>
      </div>
    </form>
  );
}
