// Apžvalgos kortelės, kurioms nereikia naršyklės logikos (11 maketas, A ir B).
import Link from "next/link";
import { mygtukoKlases } from "@/components/ui/Mygtukas";
import { Skaitiklis } from "@/components/ui/Skaitiklis";
import { Zenklelis } from "@/components/ui/Zenklelis";
import { arIsrinkta, variantuBalsai, type Apklausa, type DemesioIrasas, type KelionesEilute, type PasiulymoEilute } from "@/lib/demesys";
import { demesioRaktas, demesioTekstai } from "@/lib/demesioTekstai";
import { datuIntervalas } from "@/lib/formatai";
import { t } from "@/lib/i18n";

export const korteles = "rounded-lg border-2 border-neutral-900 bg-white p-5";

/** A. „Reikia jūsų dėmesio“: laukiantys balsavimai, lygiosios, patvirtinimai. */
export function DemesioKortele({ kelionesId, irasai }: { kelionesId: string; irasai: DemesioIrasas[] }) {
  return (
    <section aria-labelledby="demesys" className={korteles}>
      <h2 id="demesys" className="flex items-center gap-3 text-xl font-bold">
        {t("apzvalga.demesys")}
        <Skaitiklis kiekis={irasai.length} />
      </h2>
      {irasai.length === 0 ? (
        <p className="mt-3 text-neutral-600">{t("apzvalga.demesioNera")}</p>
      ) : (
        <ul className="mt-3">
          {irasai.map((irasas) => {
            const tekstai = demesioTekstai(irasas, kelionesId);
            return (
              <li key={demesioRaktas(irasas)} className="flex flex-wrap items-center gap-3 border-t border-neutral-300 py-3">
                <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-neutral-900" />
                <div className="min-w-40 flex-1">
                  <p className="font-bold">{tekstai.antraste}</p>
                  <p className="text-sm text-neutral-600">{tekstai.paaiskinimas}</p>
                </div>
                <Link href={tekstai.nuoroda} aria-label={`${tekstai.mygtukas}: ${tekstai.antraste}`} className={mygtukoKlases("antrinis")}>
                  {tekstai.mygtukas}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function rodomaReiksme(apklausa: Apklausa, reiksme: string): string {
  if (apklausa === "kryptis") return reiksme;
  const [pradzia, pabaiga] = reiksme.split("/");
  return datuIntervalas(pradzia, pabaiga);
}

/** Viena „Kas jau nuspręsta“ eilutė: kryptis arba datos. */
function NusprestaEilute({ apklausa, kelione, pasiulymai }: { apklausa: Apklausa; kelione: KelionesEilute; pasiulymai: PasiulymoEilute[] }) {
  const isrinkta = arIsrinkta(kelione, apklausa);
  const variantai = variantuBalsai(pasiulymai, apklausa, !isrinkta);
  const reiksme = isrinkta
    ? apklausa === "kryptis"
      ? kelione.kryptis!
      : datuIntervalas(kelione.pradziosData!, kelione.pabaigosData!)
    : apklausa === "kryptis"
      ? t("apzvalga.renkama")
      : t("apzvalga.renkamos");
  // Rezultatai: „Roma 3 · Barselona 1“ ir „2027-06-10 – 2027-06-17: 2 · …“
  const rezultatai = variantai.length
    ? variantai.map((v) => (apklausa === "kryptis" ? `${v.reiksme} ${v.balsai}` : `${rodomaReiksme(apklausa, v.reiksme)}: ${v.balsai}`)).join(" · ")
    : isrinkta
      ? t("apzvalga.nurodeOrganizatorius")
      : t("apzvalga.pasiulymuNera");

  return (
    <div className="grid grid-cols-[5.5rem_1fr] items-center gap-x-4 gap-y-1 border-t border-neutral-300 py-3 sm:grid-cols-[5.5rem_auto_1fr]">
      <dt className="text-neutral-600">{apklausa === "kryptis" ? t("apzvalga.kryptis") : t("apzvalga.datos")}</dt>
      <dd className="flex flex-wrap items-center gap-2 font-bold">
        {reiksme}
        {isrinkta ? (
          <Zenklelis variantas="tamsus">{apklausa === "kryptis" ? t("apzvalga.isrinkta") : t("apzvalga.isrinktos")}</Zenklelis>
        ) : (
          variantai.length > 0 && <Zenklelis>{t("apzvalga.balsuojama")}</Zenklelis>
        )}
      </dd>
      <dd className="col-start-2 text-sm text-neutral-600 sm:col-start-3 sm:text-right">{rezultatai}</dd>
    </div>
  );
}

/** B. „Kas jau nuspręsta“: kryptis ir datos su balsavimo rezultatais. */
export function NusprestaKortele({ kelione, pasiulymai }: { kelione: KelionesEilute; pasiulymai: PasiulymoEilute[] }) {
  return (
    <section aria-labelledby="nuspresta" className={korteles}>
      <h2 id="nuspresta" className="mb-2 text-xl font-bold">
        {t("apzvalga.nuspresta")}
      </h2>
      <dl>
        <NusprestaEilute apklausa="kryptis" kelione={kelione} pasiulymai={pasiulymai} />
        <NusprestaEilute apklausa="datos" kelione={kelione} pasiulymai={pasiulymai} />
      </dl>
    </section>
  );
}
