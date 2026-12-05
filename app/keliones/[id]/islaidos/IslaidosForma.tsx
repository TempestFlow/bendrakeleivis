"use client";

// „Nauja išlaida“ / „Keisti išlaidą“ (R6.1, R6.2; 17 maketas c).
// Dalys skaičiuojamos iš karto (ta pati funkcija padalytiCentais, kaip ir serveryje).
import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { CircleAlert, X } from "lucide-react";
import { Inicialai } from "@/components/ui/Inicialai";
import { mygtukoKlases } from "@/components/ui/Mygtukas";
import { PateiktiMygtukas } from "@/components/ui/PateiktiMygtukas";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { TekstoLaukas } from "@/components/ui/TekstoLaukas";
import { sumaCentais } from "@/lib/formatai";
import { t } from "@/lib/i18n";
import { nuskaitytiSuma, padalytiCentais } from "@/lib/islaidos";
import { issaugotiIslaida } from "@/lib/veiksmai/islaidos";
import type { FormosBusena } from "@/lib/veiksmai/paskyros";

/** Narys formoje (jau surikiuotas narių sąrašo tvarka). */
export type FormosNarys = { id: string; vardas: string; jus: boolean };

export type RedaguojamaIslaida = {
  id: string;
  suma: string;
  aprasymas: string;
  data: string;
  mokejoId: string;
  dalyviai: string[];
};

type Savybes = {
  kelionesId: string;
  nariai: FormosNarys[];
  naudotojasId: string;
  /** Šiandiena Lietuvos laiku (MMMM-MM-DD) – numatytoji data. */
  siandien: string;
  redaguojama: RedaguojamaIslaida | null;
  atsauktiHref: string;
};

function LaukoKlaida({ id, klaida }: { id: string; klaida?: string }) {
  if (!klaida) return null;
  return (
    <p id={id} className="mt-1 flex items-start gap-1 text-sm text-red-800">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {klaida}
    </p>
  );
}

export function IslaidosForma({ kelionesId, nariai, naudotojasId, siandien, redaguojama, atsauktiHref }: Savybes) {
  const [busena, veiksmas] = useActionState<FormosBusena, FormData>(issaugotiIslaida, {});
  const klaidos = busena.klaidos ?? {};

  // Laukai valdomi būsena, todėl po klaidos įvesti duomenys lieka (N4.1)
  const [suma, setSuma] = useState(redaguojama?.suma ?? "");
  const [aprasymas, setAprasymas] = useState(redaguojama?.aprasymas ?? "");
  const [data, setData] = useState(redaguojama?.data ?? siandien);
  const [mokejoId, setMokejoId] = useState(redaguojama?.mokejoId ?? naudotojasId);
  // Pagal nutylėjimą pažymėti visi (aktyvūs) nariai (taisyklė 14)
  const [dalyviai, setDalyviai] = useState(() => new Set(redaguojama?.dalyviai ?? nariai.map((n) => n.id)));

  // Naujos išlaidos id sugeneruojamas vieną kartą (pirmą kartą pateikiant). Jei forma
  // pateikiama dar kartą (dvigubas paspaudimas, pakartojimas po klaidos), siunčiamas tas pats
  // id – serveris tą pačią išlaidą tik perrašo, dublikato nesukuria (N11.4).
  const islaidosId = useRef<string | null>(redaguojama?.id ?? null);
  function pateikti(formData: FormData) {
    islaidosId.current ??= crypto.randomUUID();
    formData.set("id", islaidosId.current);
    veiksmas(formData);
  }

  // Dalys rodomos iš karto (taisyklė 14): nariai jau surikiuoti narių sąrašo tvarka
  const centai = nuskaitytiSuma(suma);
  const pazymeti = nariai.filter((n) => dalyviai.has(n.id)).map((n) => n.id);
  const dalys = centai !== null && centai > 0 ? padalytiCentais(centai, pazymeti) : new Map<string, number>();

  function perjungti(id: string) {
    setDalyviai((senas) => {
      const naujas = new Set(senas);
      if (naujas.has(id)) naujas.delete(id);
      else naujas.add(id);
      return naujas;
    });
  }

  const antraste = redaguojama ? t("islaidos.keisti") : t("islaidos.nauja");

  return (
    <section aria-labelledby="islaidos-forma" className="rounded-lg border-2 border-neutral-900 bg-white p-4 sm:p-5 lg:max-w-3xl">
      {/* onReset: React po veiksmo atstatytų formą – mokėtojas ir pažymėti nariai grįžtų į
          pradines reikšmes, nors būsena kita. Atšaukiame, kad po klaidos pasirinkimai liktų (N4.1). */}
      <form action={pateikti} onReset={(e) => e.preventDefault()} noValidate className="space-y-4">
        {/* Telefone – kaip 17 makete: „× Nauja išlaida · Išsaugoti“ vienoje eilutėje */}
        <div className="flex items-center gap-1 md:gap-3">
          <div className="md:hidden">
            <Link href={atsauktiHref} aria-label={t("islaidos.forma.uzdaryti")} title={t("islaidos.forma.uzdaryti")} className={mygtukoKlases("tekstinis", "px-0")}>
              <X aria-hidden="true" className="size-5" />
            </Link>
          </div>
          <h3 id="islaidos-forma" className="flex-1 text-lg font-bold md:text-xl">
            {antraste}
          </h3>
          <div className="md:hidden">
            <PateiktiMygtukas variantas="tekstinis">{t("bendra.issaugoti")}</PateiktiMygtukas>
          </div>
        </div>

        <input type="hidden" name="kelionesId" value={kelionesId} />
        {redaguojama && <input type="hidden" name="keiciama" value="1" />}
        {busena.bendraKlaida && <Pranesimas tipas="klaida">{busena.bendraKlaida}</Pranesimas>}

        <div>
          <label htmlFor="islaidos-suma" className="mb-1 block text-sm font-medium">
            {t("islaidos.forma.suma")}
          </label>
          <div className="relative">
            <input
              id="islaidos-suma"
              name="suma"
              // Forma rodoma tik ją atidarius – fokusas iškart sumoje (patogu klaviatūra, TA54)
              autoFocus
              inputMode="decimal"
              autoComplete="off"
              value={suma}
              onChange={(e) => setSuma(e.target.value)}
              placeholder="0,00"
              aria-invalid={klaidos.suma ? true : undefined}
              aria-describedby={klaidos.suma ? "islaidos-suma-klaida" : "islaidos-suma-pagalba"}
              className="min-h-14 w-full rounded-md border border-neutral-500 bg-white px-3 pr-10 text-2xl font-bold tabular-nums placeholder:text-neutral-500 aria-invalid:border-2 aria-invalid:border-red-700"
            />
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-2xl font-bold">
              €
            </span>
          </div>
          {klaidos.suma ? (
            <LaukoKlaida id="islaidos-suma-klaida" klaida={klaidos.suma} />
          ) : (
            <p id="islaidos-suma-pagalba" className="mt-1 text-sm text-neutral-600">
              {t("islaidos.forma.sumaPagalba")}
            </p>
          )}
        </div>

        <TekstoLaukas
          id="islaidos-aprasymas"
          name="aprasymas"
          etikete={t("islaidos.forma.aprasymas")}
          placeholder={t("islaidos.forma.aprasymasPavyzdys")}
          maxLength={200}
          value={aprasymas}
          onChange={(e) => setAprasymas(e.target.value)}
          klaida={klaidos.aprasymas}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <TekstoLaukas
            id="islaidos-data"
            name="data"
            etikete={t("islaidos.forma.data")}
            pagalba={t("islaidos.forma.dataPagalba")}
            inputMode="numeric"
            value={data}
            onChange={(e) => setData(e.target.value)}
            klaida={klaidos.data}
          />
          <div>
            <label htmlFor="islaidos-mokejo" className="mb-1 block text-sm font-medium">
              {t("islaidos.forma.mokejo")}
            </label>
            <select
              id="islaidos-mokejo"
              name="mokejoId"
              value={mokejoId}
              onChange={(e) => setMokejoId(e.target.value)}
              aria-invalid={klaidos.mokejoId ? true : undefined}
              aria-describedby={klaidos.mokejoId ? "islaidos-mokejo-klaida" : undefined}
              className="min-h-11 w-full rounded-md border border-neutral-500 bg-white px-3 text-base aria-invalid:border-2 aria-invalid:border-red-700 md:min-h-10"
            >
              {nariai.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.jus ? t("islaidos.forma.jus", { vardas: n.vardas }) : n.vardas}
                </option>
              ))}
            </select>
            <LaukoKlaida id="islaidos-mokejo-klaida" klaida={klaidos.mokejoId} />
          </div>
        </div>

        {/* C. Dalijama lygiai tarp pažymėtų narių – dalys rodomos iš karto */}
        <fieldset aria-describedby={klaidos.dalyviai ? "islaidos-dalyviai-klaida" : "islaidos-dalyviai-pastaba"}>
          <legend className="flex w-full items-baseline justify-between gap-3 border-b border-neutral-300 pb-2">
            <span className="font-bold">{t("islaidos.forma.dalijamaTarp")}</span>
            <span className="text-sm text-neutral-600">{t("islaidos.forma.pasirinkta", { n: pazymeti.length, is: nariai.length })}</span>
          </legend>
          <ul>
            {nariai.map((n) => {
              const dalis = dalys.get(n.id);
              return (
                <li key={n.id} className="border-b border-neutral-300">
                  <label className="flex min-h-12 cursor-pointer items-center gap-3 py-1">
                    <input
                      type="checkbox"
                      name="dalyviai"
                      value={n.id}
                      checked={dalyviai.has(n.id)}
                      onChange={() => perjungti(n.id)}
                      className="size-5 shrink-0 accent-akcentas"
                    />
                    <Inicialai vardas={n.vardas} />
                    <span className="flex-1">{n.jus ? t("nariai.jus", { vardas: n.vardas }) : n.vardas}</span>
                    <span className="font-bold tabular-nums">{dalis !== undefined ? sumaCentais(dalis) : "–"}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          {klaidos.dalyviai ? (
            <LaukoKlaida id="islaidos-dalyviai-klaida" klaida={klaidos.dalyviai} />
          ) : (
            <p id="islaidos-dalyviai-pastaba" className="mt-2 text-sm text-neutral-600">
              {t("islaidos.forma.pastaba")}
            </p>
          )}
        </fieldset>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <div className="hidden md:block">
            <Link href={atsauktiHref} className={mygtukoKlases("antrinis")}>
              {t("islaidos.forma.atsaukti")}
            </Link>
          </div>
          <PateiktiMygtukas className="w-full md:w-auto">{t("islaidos.forma.issaugoti")}</PateiktiMygtukas>
        </div>
      </form>
    </section>
  );
}
