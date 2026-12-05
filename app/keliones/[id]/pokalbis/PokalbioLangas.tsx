"use client";

import { Fragment, useEffect, useLayoutEffect, useRef, useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import { SendHorizontal, Trash2 } from "lucide-react";
import { Inicialai } from "@/components/ui/Inicialai";
import { Mygtukas, PiktogramosMygtukas } from "@/components/ui/Mygtukas";
import { PatvirtinimoLangas } from "@/components/ui/PatvirtinimoLangas";
import { useTrumpasPranesimas } from "@/components/ui/TrumpiPranesimai";
import { useVeiksmas } from "@/components/ui/useVeiksmas";
import { pazymetiMatyta, skaitytiMatyta } from "@/components/zinutes/useMatytaIki";
import { data, laikas } from "@/lib/formatai";
import { t } from "@/lib/i18n";
import type { Zinute } from "@/lib/pokalbioDuomenys";
import { ZINUTES_ILGIS } from "@/lib/schemos/zinute";
import { matytaIki } from "@/lib/zinutes";
import { istrintiZinute, siustiZinute } from "@/lib/veiksmai/pokalbis";

type Savybes = {
  kelionesId: string;
  manoId: string;
  zinutes: Zinute[];
  /** Autorių vardai pagal id (ir pašalintų narių, ir „Buvęs narys“). */
  vardai: Record<string, string>;
  /** Kada prisijungiau prie kelionės – senesnės žinutės nelaikomos naujomis. */
  prisijungimas: string | null;
  /** Užbaigtoje kelionėje pokalbį galima tik skaityti (taisyklė 6). */
  galimaRasyti: boolean;
};

/** Dienos žymė: „Šiandien“, „Vakar“ arba 2026-12-01 (Lietuvos laiku). */
function dienosZyme(issiusta: string): string {
  const diena = data(issiusta);
  if (diena === data(new Date())) return t("pokalbis.siandien");
  if (diena === data(new Date(Date.now() - 24 * 60 * 60 * 1000))) return t("pokalbis.vakar");
  return diena;
}

/**
 * Grupės pokalbis (R8.1, R8.2, 15 maketas, taisyklė 17). Savo žinutės – dešinėje, kitų – kairėje
 * su vardu. Naujos žinutės atsiranda be perkrovimo: RealausLaikoAtnaujinimas (layout.tsx) gavęs
 * Realtime įvykį atnaujina serverio duomenis, o šis komponentas gauna naują žinučių sąrašą.
 * Tekstas visada rodomas kaip tekstas – React jį ekranuoja (jokio dangerouslySetInnerHTML).
 */
export function PokalbioLangas({ kelionesId, manoId, zinutes, vardai, prisijungimas, galimaRasyti }: Savybes) {
  const sarasas = useRef<HTMLDivElement>(null);
  const linija = useRef<HTMLLIElement>(null);
  const [tekstas, setTekstas] = useState("");
  const [siunciama, pradetiSiusti] = useTransition();
  const zinutesId = useRef<string | null>(null);
  const rodyti = useTrumpasPranesimas();
  const trynimas = useVeiksmas();
  const [trinama, setTrinama] = useState<Zinute | null>(null);

  // Žinutės, kurios buvo naujos atidarius langą: prieš pirmąją – linija „Naujos žinutės (N)“.
  // Skaičiuojama vieną kartą (naršyklėje, nes „matyta iki“ laikas – localStorage), kad
  // skaitant atėjusios žinutės linijos nekeistų.
  const [naujos, setNaujos] = useState<Set<string> | null>(null);
  const suskaiciuota = useRef(false);
  useEffect(() => {
    // Kūrimo režime (StrictMode) efektas vykdomas du kartus – antrą kartą žinutės jau pažymėtos matytomis
    if (suskaiciuota.current) return;
    suskaiciuota.current = true;
    const savo = zinutes.filter((z) => z.autoriusId === manoId).at(-1)?.issiusta ?? null;
    const riba = matytaIki(skaitytiMatyta(kelionesId), { savoPaskutine: savo, prisijungimas });
    // localStorage serveryje nepasiekiamas, todėl jis perskaitomas tik naršyklėje, atidarius langą
    setNaujos(new Set(zinutes.filter((z) => z.autoriusId !== manoId && Date.parse(z.issiusta) > riba).map((z) => z.id)));
    // Tik atidarius langą
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Visos rodomos žinutės laikomos perskaitytomis – skirtuko ir kortelės skaitikliai nusinulina
  const paskutine = zinutes.at(-1)?.issiusta;
  useEffect(() => {
    if (paskutine) pazymetiMatyta(kelionesId, paskutine);
  }, [kelionesId, paskutine]);

  // Slinkimas: atidarius – iki linijos „Naujos žinutės“ (jei jos nėra – į galą);
  // atėjus naujai žinutei – į galą, jei skaitytojas ir taip buvo apačioje
  const buvoApacioje = useRef(true);
  const pirmasSlinkimas = useRef(true);
  useLayoutEffect(() => {
    const d = sarasas.current;
    if (!d || naujos === null) return;
    if (pirmasSlinkimas.current) {
      pirmasSlinkimas.current = false;
      if (linija.current) {
        d.scrollTop = linija.current.offsetTop - d.offsetTop - 16;
        return;
      }
    }
    if (buvoApacioje.current) d.scrollTop = d.scrollHeight;
  }, [zinutes, naujos]);

  const pirmaNauja = naujos ? zinutes.find((z) => naujos.has(z.id)) : undefined;

  function siusti(e?: FormEvent) {
    e?.preventDefault();
    const isvalytas = tekstas.trim();
    if (!isvalytas || siunciama) return;
    // Vienas id vienai žinutei: jei užklausa pakartojama, antra žinutė nesukuriama (N11.4)
    zinutesId.current ??= crypto.randomUUID();
    const id = zinutesId.current;
    pradetiSiusti(async () => {
      const rezultatas = await siustiZinute(kelionesId, id, isvalytas);
      if (rezultatas.ok) {
        zinutesId.current = null;
        setTekstas("");
        buvoApacioje.current = true;
      } else {
        rodyti(rezultatas.klaida, "klaida");
      }
    });
  }

  function klavisas(e: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter – siųsti, Shift + Enter – nauja eilutė (renkant su IME Enter nesiunčia)
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      siusti();
    }
  }

  return (
    <div className="min-w-0">
      <div
        ref={sarasas}
        tabIndex={0}
        role="region"
        aria-label={t("pokalbis.antraste")}
        onScroll={(e) => {
          const d = e.currentTarget;
          buvoApacioje.current = d.scrollHeight - d.scrollTop - d.clientHeight < 40;
        }}
        className="h-[55vh] min-h-72 overflow-y-auto rounded-lg border-2 border-neutral-900 bg-white p-4 md:h-[36rem] md:p-5"
      >
        {zinutes.length === 0 ? (
          <p className="py-10 text-center text-neutral-600">{t("pokalbis.tuscia")}</p>
        ) : (
          // role="log" – ant apgaubiančio elemento: ant <ol> jis panaikintų sąrašo semantiką
          <div role="log"><ol className="space-y-4">
            {zinutes.map((z, i) => {
              const zyme = dienosZyme(z.issiusta);
              const naujaDiena = i === 0 || zyme !== dienosZyme(zinutes[i - 1].issiusta);
              const mano = z.autoriusId === manoId;
              const vardas = mano ? t("pokalbis.jus") : (vardai[z.autoriusId] ?? "");
              const antraste = `${vardas} · ${laikas(z.issiusta)}`;
              return (
                <Fragment key={z.id}>
                  {naujaDiena && (
                    <li className="flex justify-center">
                      <span className="rounded-full border-2 border-neutral-900 px-4 py-1 text-sm">{zyme}</span>
                    </li>
                  )}
                  {z === pirmaNauja && (
                    <li ref={linija} className="flex items-center gap-3 font-bold">
                      <span aria-hidden="true" className="h-0.5 flex-1 bg-neutral-900" />
                      {t("pokalbis.naujosZinutes", { n: naujos!.size })}
                      <span aria-hidden="true" className="h-0.5 flex-1 bg-neutral-900" />
                    </li>
                  )}
                  <li className={`flex gap-3 ${mano ? "justify-end" : ""}`}>
                    {!mano && (
                      <span className="mt-1">
                        <Inicialai vardas={vardas} dydis="did" />
                      </span>
                    )}
                    <div className={`flex max-w-[85%] min-w-0 flex-col ${mano ? "items-end" : "items-start"}`}>
                      <div className="flex items-center gap-2">
                        <p className="text-sm text-neutral-600">{antraste}</p>
                        {mano && z.tekstas !== null && galimaRasyti && (
                          <PiktogramosMygtukas
                            etikete={t("pokalbis.istrintiZinute", { laikas: laikas(z.issiusta) })}
                            onClick={() => setTrinama(z)}
                            disabled={trynimas.vykdoma}
                          >
                            <Trash2 aria-hidden="true" className="size-4" />
                          </PiktogramosMygtukas>
                        )}
                      </div>
                      {z.tekstas === null ? (
                        <p className="mt-1 rounded-2xl border-2 border-dashed border-neutral-500 px-4 py-2 text-neutral-600 italic">
                          {t("pokalbis.zinuteIstrinta")}
                        </p>
                      ) : (
                        <p
                          className={`mt-1 rounded-2xl border-2 border-neutral-900 px-4 py-2 break-words whitespace-pre-wrap [overflow-wrap:anywhere] ${
                            mano ? "bg-neutral-100" : "bg-white"
                          }`}
                        >
                          {z.tekstas}
                        </p>
                      )}
                    </div>
                  </li>
                </Fragment>
              );
            })}
          </ol></div>
        )}
      </div>

      {galimaRasyti && (
        <form onSubmit={siusti} className="mt-4">
          <div className="flex flex-wrap items-start gap-3 sm:flex-nowrap">
            <label htmlFor="zinute" className="sr-only">
              {t("pokalbis.laukas")}
            </label>
            <textarea
              id="zinute"
              name="tekstas"
              rows={1}
              value={tekstas}
              maxLength={ZINUTES_ILGIS}
              onChange={(e) => setTekstas(e.target.value)}
              onKeyDown={klavisas}
              placeholder={t("pokalbis.vieta")}
              aria-describedby="zinutes-skaitiklis zinutes-pastaba"
              className="min-h-12 w-full flex-1 resize-y rounded-lg border-2 border-neutral-900 px-4 py-2.5 placeholder:text-neutral-600"
            />
            <div className="flex w-full items-center justify-between gap-3 sm:w-auto">
              <p id="zinutes-skaitiklis" className="text-sm whitespace-nowrap text-neutral-600">
                {t("pokalbis.skaitiklis", { n: tekstas.length })}
              </p>
              <Mygtukas type="submit" variantas="pagrindinis" disabled={!tekstas.trim() || siunciama} className="min-h-12">
                <SendHorizontal aria-hidden="true" className="size-5" />
                {t("pokalbis.siusti")}
              </Mygtukas>
            </div>
          </div>
          <p id="zinutes-pastaba" className="mt-2 text-sm text-neutral-600">
            {t("pokalbis.pastaba")} <span className="hidden md:inline">{t("pokalbis.klaviaturosPastaba")}</span>
          </p>
        </form>
      )}

      <PatvirtinimoLangas
        atidarytas={trinama !== null}
        antraste={t("pokalbis.trynimoAntraste")}
        tekstas={t("pokalbis.trynimoTekstas")}
        patvirtintiTekstas={t("bendra.istrinti")}
        pavojingas
        vykdoma={trynimas.vykdoma}
        onAtsaukti={() => setTrinama(null)}
        onPatvirtinti={() => {
          const z = trinama;
          if (z) trynimas.vykdyti(() => istrintiZinute(kelionesId, z.id), () => setTrinama(null));
        }}
      />
    </div>
  );
}
