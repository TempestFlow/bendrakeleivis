"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Copy } from "lucide-react";
import { Mygtukas } from "@/components/ui/Mygtukas";
import { PateiktiMygtukas } from "@/components/ui/PateiktiMygtukas";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { TekstoLaukas } from "@/components/ui/TekstoLaukas";
import { useTrumpasPranesimas } from "@/components/ui/TrumpiPranesimai";
import { data } from "@/lib/formatai";
import { t } from "@/lib/i18n";
import { siustiKvietima, sukurtiKvietimoNuoroda, type KvietimoBusena } from "@/lib/veiksmai/keliones";

type Savybes = {
  kelionesId: string;
  /** Bendra kvietimo nuoroda (be el. pašto); null – nėra arba nebegalioja. */
  kvietimas: { nuoroda: string; galiojaIki: string } | null;
};

/** D. „Pakviesti draugų“ (R3.1, 11 maketas): nuoroda su „Kopijuoti“ ir kvietimas el. paštu. */
export function KvietimoKortele({ kelionesId, kvietimas }: Savybes) {
  const rodyti = useTrumpasPranesimas();
  const [kuriama, pradeti] = useTransition();
  const nuorodosLaukas = useRef<HTMLInputElement>(null);

  async function kopijuoti() {
    if (!kvietimas) return;
    try {
      await navigator.clipboard.writeText(kvietimas.nuoroda);
      rodyti(t("pakviesti.nukopijuota"));
    } catch {
      // Pvz., naršyklė neleidžia rašyti į iškarpinę – pažymime tekstą, kad naudotojas nukopijuotų pats
      nuorodosLaukas.current?.select();
      rodyti(t("pakviesti.nepavykoKopijuoti"), "klaida");
    }
  }

  function naujaNuoroda() {
    pradeti(async () => {
      const rezultatas = await sukurtiKvietimoNuoroda(kelionesId);
      if (rezultatas.ok) rodyti(t("pakviesti.nuorodaSukurta"));
      else rodyti(rezultatas.klaida, "klaida");
    });
  }

  return (
    <section id="pakviesti" aria-labelledby="pakviesti-antraste" className="scroll-mt-4 rounded-lg border-2 border-neutral-900 bg-white p-5">
      <h2 id="pakviesti-antraste" className="mb-3 text-xl font-bold">
        {t("pakviesti.antraste")}
      </h2>
      {kvietimas ? (
        <div className="flex gap-2">
          <label htmlFor="kvietimo-nuoroda" className="sr-only">
            {t("pakviesti.nuoroda")}
          </label>
          <input
            id="kvietimo-nuoroda"
            ref={nuorodosLaukas}
            readOnly
            value={kvietimas.nuoroda}
            onFocus={(e) => e.target.select()}
            className="min-h-11 w-full min-w-0 rounded-md border border-neutral-500 bg-white px-3 md:min-h-10"
          />
          <Mygtukas onClick={kopijuoti} ikona={<Copy aria-hidden="true" className="size-4" />}>
            {t("pakviesti.kopijuoti")}
          </Mygtukas>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-neutral-700">{t("pakviesti.nebegalioja")}</p>
          <Mygtukas onClick={naujaNuoroda} disabled={kuriama} aria-busy={kuriama || undefined}>
            {kuriama ? t("bendra.kraunama") : t("pakviesti.naujaNuoroda")}
          </Mygtukas>
        </div>
      )}

      <KvietimoElPastuForma kelionesId={kelionesId} />

      {kvietimas && <p className="mt-2 text-sm text-neutral-600">{t("pakviesti.galioja", { data: data(kvietimas.galiojaIki) })}</p>}
    </section>
  );
}

function KvietimoElPastuForma({ kelionesId }: { kelionesId: string }) {
  const [busena, veiksmas] = useActionState<KvietimoBusena, FormData>(siustiKvietima, {});
  const [elPastas, setElPastas] = useState("");
  const rodyti = useTrumpasPranesimas();
  const ankstesne = useRef(busena);

  useEffect(() => {
    if (busena !== ankstesne.current && busena.pranesimas) {
      rodyti(busena.pranesimas);
      setElPastas("");
    }
    ankstesne.current = busena;
  }, [busena, rodyti]);

  return (
    <form action={veiksmas} noValidate className="mt-3">
      <input type="hidden" name="kelionesId" value={kelionesId} />
      {busena.bendraKlaida && (
        <Pranesimas tipas="klaida" className="mb-3">
          {busena.bendraKlaida}
        </Pranesimas>
      )}
      {/* Kvietimas sukurtas, bet laiškas neišsiųstas – įspėjimas su nuoroda (N7.4) */}
      {busena.ispejimas && (
        <Pranesimas tipas="ispejimas" className="mb-3 break-all">
          {busena.ispejimas}
        </Pranesimas>
      )}
      <div className="flex items-start gap-2">
        <TekstoLaukas
          id="kvietimo-el-pastas"
          name="elPastas"
          type="email"
          autoComplete="off"
          className="min-w-0 flex-1"
          etikete={t("pakviesti.elPastas")}
          etiketesKlases="sr-only"
          placeholder={t("pakviesti.elPastasPavyzdys")}
          value={elPastas}
          onChange={(e) => setElPastas(e.target.value)}
          klaida={busena.klaidos?.elPastas}
        />
        <PateiktiMygtukas>{t("pakviesti.siusti")}</PateiktiMygtukas>
      </div>
    </form>
  );
}
