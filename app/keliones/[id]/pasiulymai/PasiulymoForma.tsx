"use client";

// „Naujas pasiūlymas“ / „Keisti pasiūlymą“ (R4.1–R4.3, 12 maketas dešinėje).
// Vietos paieška vykdoma TIK paspaudus „Ieškoti“ (N7.1) per mūsų serverio maršrutą /api/vietos.
// Jei paieška neveikia, pavadinimą galima įvesti ranka – pasiūlymas pateikiamas be koordinačių (N7.4).
import { useActionState, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { CircleAlert, Search } from "lucide-react";
import { Mygtukas, mygtukoKlases } from "@/components/ui/Mygtukas";
import { PateiktiMygtukas } from "@/components/ui/PateiktiMygtukas";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { TekstoLaukas } from "@/components/ui/TekstoLaukas";
import { useTrumpasPranesimas } from "@/components/ui/TrumpiPranesimai";
import { ZemelapisBeSsr } from "@/components/zemelapis/ZemelapisBeSsr";
import type { Zymeklis } from "@/components/zemelapis/Zemelapis";
import type { PasiulymoEilute } from "@/lib/demesys";
import { t } from "@/lib/i18n";
import type { RastaVieta } from "@/lib/vietos";
import { keistiPasiulyma, pateiktiPasiulyma } from "@/lib/veiksmai/pasiulymai";
import type { FormosBusena } from "@/lib/veiksmai/paskyros";

type Tipas = PasiulymoEilute["tipas"];
const TIPAI: Tipas[] = ["vieta", "kryptis", "datos"];

export type RedaguojamasPasiulymas = Pick<PasiulymoEilute, "id" | "tipas" | "reiksme" | "komentaras" | "diena" | "platuma" | "ilguma">;

type Savybes = {
  kelionesId: string;
  /** Kuriuos tipus dar galima siūlyti (kryptis ir datos – kol neišrinktos). */
  galimi: Record<Tipas, boolean>;
  /** Dienų skaičius pasirinkimui „Diena“. */
  dienos: number;
  pradinisTipas: Tipas;
  redaguojamas: RedaguojamasPasiulymas | null;
  /** Kur grįžti paspaudus „Atšaukti“. */
  atsauktiHref: string;
};

type Pasirinkta = { platuma: number; ilguma: number; adresas: string };

function pradiniaiLaukai(r: RedaguojamasPasiulymas | null) {
  const [pradzia = "", pabaiga = ""] = r?.tipas === "datos" ? r.reiksme.split("/") : [];
  return {
    pavadinimas: r?.tipas === "vieta" ? r.reiksme : "",
    miestas: r?.tipas === "kryptis" ? r.reiksme : "",
    pradzia,
    pabaiga,
    diena: String(r?.diena ?? 1),
    komentaras: r?.komentaras ?? "",
  };
}

const laukoKlases =
  "min-h-11 w-full rounded-md border border-neutral-500 bg-white px-3 text-base placeholder:text-neutral-500 aria-invalid:border-2 aria-invalid:border-red-700 md:min-h-10";

function LaukoKlaida({ id, klaida }: { id: string; klaida?: string }) {
  if (!klaida) return null;
  return (
    <p id={id} className="mt-1 flex items-start gap-1 text-sm text-red-800">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {klaida}
    </p>
  );
}

export function PasiulymoForma({ kelionesId, galimi, dienos, pradinisTipas, redaguojamas, atsauktiHref }: Savybes) {
  const [busena, veiksmas] = useActionState<FormosBusena, FormData>(redaguojamas ? keistiPasiulyma : pateiktiPasiulyma, {});
  const [tipas, setTipas] = useState<Tipas>(redaguojamas?.tipas ?? pradinisTipas);
  // Valdomi laukai – po klaidos įvesti duomenys lieka (N4.1)
  const [laukai, setLaukai] = useState(() => pradiniaiLaukai(redaguojamas));
  const [paieska, setPaieska] = useState("");
  const [rezultatai, setRezultatai] = useState<RastaVieta[] | null>(null);
  const [paieskosKlaida, setPaieskosKlaida] = useState<string | null>(null);
  const [ieskoma, setIeskoma] = useState(false);
  const [pasirinkta, setPasirinkta] = useState<Pasirinkta | null>(
    redaguojamas?.platuma != null && redaguojamas.ilguma != null
      ? { platuma: redaguojamas.platuma, ilguma: redaguojamas.ilguma, adresas: redaguojamas.reiksme }
      : null,
  );
  const rodyti = useTrumpasPranesimas();
  const ankstesne = useRef(busena);
  const klaidos = busena.klaidos ?? {};

  // Pateikta sėkmingai – trumpas pranešimas ir tuščia forma kitam pasiūlymui
  useEffect(() => {
    if (busena !== ankstesne.current && busena.pranesimas) {
      rodyti(busena.pranesimas);
      if (busena.ispejimas) rodyti(busena.ispejimas, "ispejimas");
      setLaukai((l) => ({ ...pradiniaiLaukai(null), diena: l.diena }));
      setPaieska("");
      setRezultatai(null);
      setPasirinkta(null);
    }
    ankstesne.current = busena;
  }, [busena, rodyti]);

  const keisti = (laukas: keyof typeof laukai) => (e: { target: { value: string } }) =>
    setLaukai((l) => ({ ...l, [laukas]: e.target.value }));

  async function ieskoti() {
    const q = paieska.trim();
    if (q.length < 2) {
      setPaieskosKlaida(t("pasiulymai.paieskaPerTrumpa"));
      return;
    }
    setIeskoma(true);
    setPaieskosKlaida(null);
    try {
      const atsakymas = await fetch(`/api/vietos?q=${encodeURIComponent(q)}`);
      const duomenys = (await atsakymas.json()) as { vietos?: RastaVieta[]; klaida?: string };
      if (!atsakymas.ok || !duomenys.vietos) {
        // Rodome tik mūsų serverio lietuvišką paaiškinimą (pvz., „Per dažnai…“)
        setRezultatai(null);
        setPaieskosKlaida(duomenys.klaida || t("pasiulymai.paieskaNeveikia"));
        return;
      }
      setRezultatai(duomenys.vietos);
      if (duomenys.vietos.length === 0) setPaieskosKlaida(t("pasiulymai.niekoNerasta"));
    } catch {
      // Nutrūko ryšys ar atsakymas ne JSON – naršyklės (angliško) klaidos teksto nerodome
      setRezultatai(null);
      setPaieskosKlaida(t("pasiulymai.paieskaNeveikia"));
    } finally {
      setIeskoma(false);
    }
  }

  function pasirinkti(vieta: RastaVieta) {
    setPasirinkta({ platuma: vieta.platuma, ilguma: vieta.ilguma, adresas: vieta.adresas });
    setLaukai((l) => ({ ...l, pavadinimas: vieta.pavadinimas }));
  }

  // Enter paieškos lauke ieško, o ne pateikia formą
  function paieskosKlavisas(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      void ieskoti();
    }
  }

  const arPasirinkta = (v: RastaVieta) => pasirinkta?.platuma === v.platuma && pasirinkta.ilguma === v.ilguma;
  const zymekliai = useMemo<Zymeklis[]>(() => {
    if (rezultatai?.length) {
      return rezultatai.map((v, i) => ({ id: String(i), platuma: v.platuma, ilguma: v.ilguma, etikete: v.adresas, pasirinktas: arPasirinkta(v) }));
    }
    return pasirinkta ? [{ id: "pasirinkta", ...pasirinkta, etikete: pasirinkta.adresas, pasirinktas: true }] : [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rezultatai, pasirinkta]);

  const dienuSkaicius = Math.max(dienos, Number(redaguojamas?.diena ?? 1));
  const nepasiekiami = TIPAI.filter((x) => !galimi[x]);

  return (
    <section id="naujas" aria-labelledby="naujas-antraste" className="scroll-mt-24 rounded-lg border-2 border-neutral-900 bg-white p-4 sm:p-6">
      <h2 id="naujas-antraste" className="mb-4 text-xl font-bold sm:text-2xl">
        {redaguojamas ? t("pasiulymai.keistiAntraste") : t("pasiulymai.naujas")}
      </h2>
      {/* onReset: React po veiksmo atstatytų formą – tipas, pasirinkta vieta ir diena grįžtų į
          pradines reikšmes, nors būsena kita. Atšaukiame (N4.1); po sėkmės laukus valome per būseną. */}
      <form action={veiksmas} onReset={(e) => e.preventDefault()} noValidate className="space-y-4">
        <input type="hidden" name="kelionesId" value={kelionesId} />
        {redaguojamas && <input type="hidden" name="id" value={redaguojamas.id} />}
        {busena.bendraKlaida && <Pranesimas tipas="klaida">{busena.bendraKlaida}</Pranesimas>}

        {/* Tipas: keičiant pasiūlymą tipas nesikeičia */}
        {redaguojamas ? (
          <input type="hidden" name="tipas" value={tipas} />
        ) : (
          <fieldset>
            <legend className="sr-only">{t("pasiulymai.tipas")}</legend>
            <div className="grid grid-cols-3 overflow-hidden rounded-md border-2 border-neutral-900">
              {TIPAI.map((x) => (
                <label
                  key={x}
                  className="flex min-h-11 cursor-pointer items-center justify-center border-l border-neutral-900 px-1 text-center text-sm first:border-l-0 has-checked:bg-neutral-900 has-checked:font-bold has-checked:text-white has-disabled:cursor-not-allowed has-disabled:bg-neutral-100 has-disabled:text-neutral-500 has-focus-visible:outline-3 has-focus-visible:-outline-offset-4 has-focus-visible:outline-akcentas sm:text-base"
                >
                  <input
                    type="radio"
                    name="tipas"
                    value={x}
                    checked={tipas === x}
                    disabled={!galimi[x]}
                    aria-describedby={!galimi[x] ? `tipas-${x}-paaiskinimas` : undefined}
                    onChange={() => setTipas(x)}
                    className="sr-only"
                  />
                  {t(`pasiulymai.tipai.${x}`)}
                </label>
              ))}
            </div>
            {nepasiekiami.map((x) => (
              <p key={x} id={`tipas-${x}-paaiskinimas`} className="mt-2 text-sm text-neutral-600">
                {x === "kryptis" ? t("pasiulymai.kryptisIsrinktaPaaiskinimas") : t("pasiulymai.datosIsrinktosPaaiskinimas")}
              </p>
            ))}
          </fieldset>
        )}

        {tipas === "vieta" && (
          <>
            <div>
              <label htmlFor="vietos-paieska" className="mb-1 block text-sm font-medium">
                {t("pasiulymai.vietosPaieska")}
              </label>
              <div className="flex gap-3">
                <input
                  id="vietos-paieska"
                  type="search"
                  value={paieska}
                  maxLength={200}
                  placeholder={t("pasiulymai.paieskosPavyzdys")}
                  aria-describedby="vietos-paieska-pagalba"
                  onChange={(e) => setPaieska(e.target.value)}
                  onKeyDown={paieskosKlavisas}
                  className={laukoKlases}
                />
                <Mygtukas onClick={() => void ieskoti()} disabled={ieskoma} aria-busy={ieskoma || undefined} ikona={<Search aria-hidden="true" className="size-4" />}>
                  {ieskoma ? t("pasiulymai.ieskoma") : t("pasiulymai.ieskoti")}
                </Mygtukas>
              </div>
              <p id="vietos-paieska-pagalba" className="mt-1 text-sm text-neutral-600">
                {t("pasiulymai.ieskomaPaspaudus")}
              </p>
            </div>

            <div aria-live="polite">
              {paieskosKlaida && <Pranesimas tipas="ispejimas">{paieskosKlaida}</Pranesimas>}
              {rezultatai && rezultatai.length > 0 && (
                <fieldset className="overflow-hidden rounded-md border-2 border-neutral-900">
                  <legend className="sr-only">{t("pasiulymai.rastiVariantai")}</legend>
                  {rezultatai.map((v, i) => (
                    <label key={`${v.platuma},${v.ilguma},${i}`} className="flex min-h-11 cursor-pointer items-center gap-3 border-t border-neutral-300 px-3 py-2 first-of-type:border-t-0 has-checked:bg-akcentas-sviesus">
                      <input type="radio" name="vietos-rezultatas" checked={arPasirinkta(v)} onChange={() => pasirinkti(v)} className="size-5 shrink-0 accent-neutral-900" />
                      <span className="break-words">{v.adresas}</span>
                    </label>
                  ))}
                </fieldset>
              )}
            </div>

            <ZemelapisBeSsr
              zymekliai={zymekliai}
              etikete={t("pasiulymai.zemelapis")}
              onPasirinkti={(id) => {
                const vieta = rezultatai?.[Number(id)];
                if (vieta) pasirinkti(vieta);
              }}
            />
            <input type="hidden" name="platuma" value={pasirinkta?.platuma ?? ""} />
            <input type="hidden" name="ilguma" value={pasirinkta?.ilguma ?? ""} />

            <TekstoLaukas
              id="pasiulymo-pavadinimas"
              name="pavadinimas"
              maxLength={200}
              etikete={t("pasiulymai.pavadinimas")}
              placeholder={t("pasiulymai.pavadinimasPavyzdys")}
              pagalba={t("pasiulymai.pavadinimasPagalba")}
              value={laukai.pavadinimas}
              onChange={keisti("pavadinimas")}
              klaida={klaidos.pavadinimas}
            />
            <div>
              <label htmlFor="pasiulymo-diena" className="mb-1 block text-sm font-medium">
                {t("pasiulymai.diena")}
              </label>
              <select
                id="pasiulymo-diena"
                name="diena"
                value={laukai.diena}
                onChange={keisti("diena")}
                aria-invalid={klaidos.diena ? true : undefined}
                aria-describedby={klaidos.diena ? "pasiulymo-diena-klaida" : undefined}
                className={laukoKlases}
              >
                {Array.from({ length: dienuSkaicius }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {t("pasiulymai.dienaN", { n })}
                  </option>
                ))}
              </select>
              <LaukoKlaida id="pasiulymo-diena-klaida" klaida={klaidos.diena} />
            </div>
          </>
        )}

        {tipas === "kryptis" && (
          <TekstoLaukas
            id="pasiulymo-miestas"
            name="miestas"
            maxLength={100}
            etikete={t("pasiulymai.miestas")}
            placeholder={t("pasiulymai.miestasPavyzdys")}
            value={laukai.miestas}
            onChange={keisti("miestas")}
            klaida={klaidos.miestas}
          />
        )}

        {tipas === "datos" && (
          <fieldset>
            <legend className="mb-1 text-sm font-medium">{t("pasiulymai.datos")}</legend>
            <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2">
              <TekstoLaukas
                id="pasiulymo-pradzia"
                name="pradzia"
                inputMode="numeric"
                autoComplete="off"
                maxLength={10}
                placeholder={t("pasiulymai.datosFormatas")}
                etikete={t("pasiulymai.pradzia")}
                etiketesKlases="sr-only"
                value={laukai.pradzia}
                onChange={keisti("pradzia")}
                klaida={klaidos.pradzia}
              />
              <span aria-hidden="true" className="pt-2.5">
                –
              </span>
              <TekstoLaukas
                id="pasiulymo-pabaiga"
                name="pabaiga"
                inputMode="numeric"
                autoComplete="off"
                maxLength={10}
                placeholder={t("pasiulymai.datosFormatas")}
                etikete={t("pasiulymai.pabaiga")}
                etiketesKlases="sr-only"
                value={laukai.pabaiga}
                onChange={keisti("pabaiga")}
                klaida={klaidos.pabaiga}
              />
            </div>
          </fieldset>
        )}

        <div>
          <label htmlFor="pasiulymo-komentaras" className="mb-1 block text-sm font-medium">
            {t("pasiulymai.komentaras")}
          </label>
          <textarea
            id="pasiulymo-komentaras"
            name="komentaras"
            rows={3}
            maxLength={500}
            placeholder={t("pasiulymai.komentarasPavyzdys")}
            value={laukai.komentaras}
            onChange={keisti("komentaras")}
            aria-invalid={klaidos.komentaras ? true : undefined}
            aria-describedby={klaidos.komentaras ? "pasiulymo-komentaras-klaida" : undefined}
            className={`${laukoKlases} py-2`}
          />
          <LaukoKlaida id="pasiulymo-komentaras-klaida" klaida={klaidos.komentaras} />
        </div>

        <div className="flex justify-end gap-3">
          <Link href={atsauktiHref} className={mygtukoKlases("antrinis", redaguojamas ? "" : "md:hidden")}>
            {t("pasiulymai.atsaukti")}
          </Link>
          <PateiktiMygtukas>{redaguojamas ? t("pasiulymai.issaugoti") : t("pasiulymai.pateikti")}</PateiktiMygtukas>
        </div>
      </form>
    </section>
  );
}
