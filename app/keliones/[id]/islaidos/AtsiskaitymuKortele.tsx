"use client";

// „Kaip atsiskaityti“ (R6.3, R7.1, R7.2; 14 maketas B, 17 maketas b).
// Skolininkas prie savo pervedimo mato „Pažymėti, kad grąžinau“, gavėjas – „Patvirtinti“ ir „Atmesti“.
// Pinigai pervedami banke – sistema tik pažymi, kad tai įvyko.
import { useRef, useState, useTransition, type FormEvent } from "react";
import { Inicialai } from "@/components/ui/Inicialai";
import { Mygtukas } from "@/components/ui/Mygtukas";
import { PatvirtinimoLangas } from "@/components/ui/PatvirtinimoLangas";
import { TekstoLaukas } from "@/components/ui/TekstoLaukas";
import { useTrumpasPranesimas } from "@/components/ui/TrumpiPranesimai";
import { useVeiksmas } from "@/components/ui/useVeiksmas";
import { sumaCentais } from "@/lib/formatai";
import { t } from "@/lib/i18n";
import { sumaLaukui } from "@/lib/islaidos";
import { atsakytiIAtsiskaityma, pazymetiGrazinima } from "@/lib/veiksmai/islaidos";

/** Viena eilutė: siūlomas pervedimas (centai) arba tik laukiantys atsiskaitymai (centai = null). */
export type PervedimoEilute = {
  isId: string;
  kamId: string;
  isVardas: string;
  kamVardas: string;
  centai: number | null;
  /** Kiek skolininkas dar gali pažymėti kaip grąžintą (taisyklė 16). */
  liko: number;
  laukiantys: { id: string; centai: number }[];
};

type Savybes = {
  kelionesId: string;
  naudotojasId: string;
  eilutes: PervedimoEilute[];
  planuojama: boolean;
  pervedimuSkaicius: number;
};

type Atsakymas = { id: string; centai: number; patvirtinti: boolean };

/** Skolininko forma „Pažymėti, kad grąžinau“: suma pagal nutylėjimą – visa likusi suma. */
function PazymejimoForma({ kelionesId, e, onUzdaryti }: { kelionesId: string; e: PervedimoEilute; onUzdaryti: () => void }) {
  const [suma, setSuma] = useState(sumaLaukui(e.liko));
  const [klaida, setKlaida] = useState<string>();
  const [vykdoma, pradeti] = useTransition();
  const rodyti = useTrumpasPranesimas();
  const laukoId = `grazinta-${e.kamId}`;
  // Atsiskaitymo id sugeneruojamas vieną kartą: jei ta pati užklausa nueitų du kartus,
  // antras įrašas nesukuriamas (N11.4, DB funkcija pazymeti_atsiskaityma)
  const atsiskaitymoId = useRef<string | null>(null);

  function pateikti(ivykis: FormEvent) {
    ivykis.preventDefault();
    atsiskaitymoId.current ??= crypto.randomUUID();
    const id = atsiskaitymoId.current;
    pradeti(async () => {
      const rezultatas = await pazymetiGrazinima(kelionesId, e.kamId, suma, id);
      if (rezultatas.ok) {
        rodyti(rezultatas.pranesimas);
        onUzdaryti();
      } else {
        setKlaida(rezultatas.klaida); // klaida – prie lauko, įvesta suma lieka
      }
    });
  }

  return (
    <form onSubmit={pateikti} noValidate className="mt-3 space-y-3">
      <TekstoLaukas
        id={laukoId}
        etikete={t("islaidos.grazintaSuma")}
        pagalba={t("islaidos.grazintaSumaPagalba", { suma: sumaCentais(e.liko) })}
        inputMode="decimal"
        autoComplete="off"
        value={suma}
        onChange={(x) => setSuma(x.target.value)}
        klaida={klaida}
      />
      <div className="flex flex-wrap justify-end gap-2">
        <Mygtukas onClick={onUzdaryti} disabled={vykdoma}>
          {t("bendra.atsaukti")}
        </Mygtukas>
        <Mygtukas type="submit" variantas="pagrindinis" disabled={vykdoma} aria-busy={vykdoma || undefined}>
          {vykdoma ? t("bendra.kraunama") : t("islaidos.pazymeti")}
        </Mygtukas>
      </div>
    </form>
  );
}

export function AtsiskaitymuKortele({ kelionesId, naudotojasId, eilutes, planuojama, pervedimuSkaicius }: Savybes) {
  const [zymima, setZymima] = useState<string | null>(null);
  const [atsakymas, setAtsakymas] = useState<Atsakymas | null>(null);
  const { vykdoma, vykdyti } = useVeiksmas();

  return (
    <section aria-labelledby="atsiskaitymai" className="rounded-lg border-2 border-neutral-900 bg-white p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="atsiskaitymai" className="text-xl font-bold">
          {t("islaidos.kaipAtsiskaityti")}
        </h3>
        {pervedimuSkaicius > 0 && <span className="text-sm text-neutral-600">{t("islaidos.pervedimai", { n: pervedimuSkaicius })}</span>}
      </div>

      {eilutes.length === 0 && <p>{t("islaidos.visiAtsiskaite")}</p>}
      <ul className="space-y-2">
        {eilutes.map((e) => {
          const raktas = `${e.isId}>${e.kamId}`;
          const asSkolininkas = e.isId === naudotojasId;
          const asGavejas = e.kamId === naudotojasId;
          const laukia = e.laukiantys.reduce((s, a) => s + a.centai, 0);
          const galiZymeti = planuojama && asSkolininkas && e.liko > 0;
          const turiTvirtinti = planuojama && asGavejas && e.laukiantys.length > 0;
          const isryskinta = galiZymeti || turiTvirtinti;
          return (
            <li
              key={raktas}
              className={isryskinta ? "rounded-lg border-[3px] border-neutral-900 p-3" : "border-t border-neutral-300 px-1 pt-2 first:border-t-0"}
            >
              <div className="flex items-center gap-3">
                <Inicialai vardas={e.isVardas} />
                <p className="flex-1">
                  {t("islaidos.pervedimas", {
                    is: asSkolininkas ? t("islaidos.jus") : e.isVardas,
                    kam: asGavejas ? t("islaidos.jums") : e.kamVardas,
                  })}
                </p>
                <p className="font-bold whitespace-nowrap tabular-nums">{sumaCentais(e.centai ?? laukia)}</p>
              </div>

              {/* Gavėjas: kiekvieną laukiantį atsiskaitymą patvirtina arba atmeta (R7.2) */}
              {turiTvirtinti &&
                e.laukiantys.map((a) => (
                  <div key={a.id} className="mt-2">
                    <p>{t("islaidos.pazymejoGrazino", { vardas: e.isVardas, suma: sumaCentais(a.centai) })}</p>
                    <div className="mt-2 flex flex-wrap justify-end gap-2">
                      <Mygtukas onClick={() => setAtsakymas({ id: a.id, centai: a.centai, patvirtinti: false })} disabled={vykdoma}>
                        {t("islaidos.atmesti")}
                      </Mygtukas>
                      <Mygtukas variantas="pagrindinis" onClick={() => setAtsakymas({ id: a.id, centai: a.centai, patvirtinti: true })} disabled={vykdoma}>
                        {t("islaidos.patvirtinti")}
                      </Mygtukas>
                    </div>
                  </div>
                ))}

              {/* Kiti (ir skolininkas) mato, kad atsiskaitymas laukia patvirtinimo */}
              {!turiTvirtinti && laukia > 0 && <p className="mt-1 text-sm text-neutral-700">{t("islaidos.laukiaPatvirtinimo", { suma: sumaCentais(laukia) })}</p>}

              {/* Skolininkas: „Pažymėti, kad grąžinau“ (R7.1) */}
              {galiZymeti &&
                (zymima === raktas ? (
                  <PazymejimoForma kelionesId={kelionesId} e={e} onUzdaryti={() => setZymima(null)} />
                ) : (
                  <>
                    <Mygtukas variantas="pagrindinis" className="mt-3 w-full" onClick={() => setZymima(raktas)}>
                      {t("islaidos.pazymetiGrazinau")}
                    </Mygtukas>
                    <p className="mt-1 text-sm text-neutral-600">{t("islaidos.patvirtinsGavejas", { vardas: e.kamVardas })}</p>
                  </>
                ))}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm text-neutral-600">{t("islaidos.pastaba")}</p>

      <PatvirtinimoLangas
        atidarytas={atsakymas !== null}
        antraste={atsakymas?.patvirtinti ? t("islaidos.patvirtintiAntraste") : t("islaidos.atmestiAntraste")}
        tekstas={
          atsakymas?.patvirtinti
            ? t("islaidos.patvirtintiTekstas", { suma: sumaCentais(atsakymas.centai) })
            : t("islaidos.atmestiTekstas", { suma: sumaCentais(atsakymas?.centai ?? 0) })
        }
        patvirtintiTekstas={atsakymas?.patvirtinti ? t("islaidos.patvirtinti") : t("islaidos.atmesti")}
        pavojingas={atsakymas?.patvirtinti === false}
        vykdoma={vykdoma}
        onPatvirtinti={() => {
          if (!atsakymas) return;
          vykdyti(() => atsakytiIAtsiskaityma(kelionesId, atsakymas.id, atsakymas.patvirtinti), () => setAtsakymas(null));
        }}
        onAtsaukti={() => setAtsakymas(null)}
      />
    </section>
  );
}
