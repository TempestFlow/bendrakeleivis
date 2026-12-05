"use client";

// Krypties ar datų apklausa (R4.5, 12 maketas A): kiekvienas narys balsuoja už vieną variantą.
// Balsavus visiems laimi daugiausia balsų surinkęs variantas; lygiųjų atveju organizatorius
// pasirenka vieną iš lyderių. Rezultatą nustato DB funkcija – čia tik rodymas ir mygtukai.
import { Fragment, useState } from "react";
import Link from "next/link";
import { Check, CircleAlert } from "lucide-react";
import { InicialuEile } from "@/components/ui/Inicialai";
import { Mygtukas } from "@/components/ui/Mygtukas";
import { PatvirtinimoLangas } from "@/components/ui/PatvirtinimoLangas";
import { t } from "@/lib/i18n";
import { balsuoti, pasirinktiLygiuju } from "@/lib/veiksmai/pasiulymai";
import { PasiulymoSalinimas } from "./PasiulymoSalinimas";
import { useVeiksmas } from "@/components/ui/useVeiksmas";

export type ApklausosEilute = {
  id: string;
  /** „Roma“ arba „2027-06-10 – 2027-06-17“ */
  etikete: string;
  uzVardai: string[];
  /** Savo variantą autorius gali ištrinti, kol balsuojama. */
  galiSalinti: boolean;
};

type Savybes = {
  kelionesId: string;
  apklausa: "kryptis" | "datos";
  variantai: ApklausosEilute[];
  balsavo: number;
  is: number;
  manoBalsas: string | null;
  /** Aktyvus balsuotojas, dar nebalsavęs, kelionė planuojama. */
  galiBalsuoti: boolean;
  /** Lygiosios: daugiausia balsų surinkusių variantų id (kitaip – null). */
  lygiosios: string[] | null;
  organizatorius: boolean;
  planuojama: boolean;
};

export function ApklausosKortele(p: Savybes) {
  const [pasirinktas, setPasirinktas] = useState<string | null>(null);
  const [klaida, setKlaida] = useState(false);
  const [renkamas, setRenkamas] = useState<ApklausosEilute | null>(null);
  const { vykdoma, vykdyti } = useVeiksmas();
  const antrastesId = `apklausa-${p.apklausa}-antraste`;
  const lyderiai = new Set(p.lygiosios ?? []);
  const sprendzia = p.organizatorius && p.planuojama && p.lygiosios !== null;

  function pateikti() {
    if (!pasirinktas) {
      setKlaida(true);
      return;
    }
    vykdyti(() => balsuoti(p.kelionesId, pasirinktas, "uz"));
  }

  return (
    <section id={`apklausa-${p.apklausa}`} aria-labelledby={antrastesId} className="scroll-mt-24 rounded-lg border-2 border-neutral-900 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={antrastesId} className="text-lg font-bold sm:text-xl">
          {p.apklausa === "kryptis" ? t("pasiulymai.kryptiesBalsavimas") : t("pasiulymai.datuBalsavimas")}
        </h2>
        {p.variantai.length > 0 && <p className="text-neutral-600">{t("pasiulymai.balsavoIs", { balsavo: p.balsavo, is: p.is })}</p>}
      </div>

      {p.variantai.length === 0 ? (
        <p className="mt-3 border-t border-neutral-300 pt-3 text-neutral-600">{t("pasiulymai.variantuNera")}</p>
      ) : (
        <fieldset className="mt-3" aria-describedby={klaida ? `${antrastesId}-klaida` : undefined}>
          <legend className="sr-only">{t("pasiulymai.variantai")}</legend>
          <ul>
            {p.variantai.map((v) => {
              const dalis = p.is ? Math.round((v.uzVardai.length / p.is) * 100) : 0;
              const mano = p.manoBalsas === v.id;
              return (
                // Telefone (17 maketas) data, juosta ir balsų skaičius – vienoje eilutėje, todėl etiketė gali siaurėti (min-w-0)
                <li key={v.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-neutral-300 py-2.5 sm:gap-x-4">
                  <label className={`flex min-h-11 min-w-0 flex-1 items-center gap-3 sm:min-w-48 ${p.galiBalsuoti ? "cursor-pointer" : ""}`}>
                    {p.galiBalsuoti ? (
                      <input
                        type="radio"
                        name={`variantas-${p.apklausa}`}
                        value={v.id}
                        checked={pasirinktas === v.id}
                        onChange={() => {
                          setPasirinktas(v.id);
                          setKlaida(false);
                        }}
                        className="size-5 accent-neutral-900"
                      />
                    ) : (
                      <span aria-hidden="true" className="flex size-5 items-center justify-center">
                        {mano && <Check className="size-5 text-akcentas" />}
                      </span>
                    )}
                    <span className="text-sm sm:text-lg">
                      {/* Datų intervalas lūžta tik ties „–“, ne datos viduje (2027-06-10 – 2027-06-17) */}
                      {p.apklausa === "datos"
                        ? v.etikete.split(" – ").map((data, i) => (
                            <Fragment key={data}>
                              {i > 0 && " – "}
                              <span className="whitespace-nowrap">{data}</span>
                            </Fragment>
                          ))
                        : v.etikete}
                    </span>
                    {mano && <span className="text-sm text-neutral-600">({t("pasiulymai.jusuBalsas")} {t("pasiulymai.reiksme.uz")})</span>}
                  </label>
                  <span aria-hidden="true" className="h-3 w-16 overflow-hidden rounded-sm border border-neutral-900 sm:w-40">
                    <span className="block h-full bg-neutral-800" style={{ width: `${dalis}%` }} />
                  </span>
                  <span className="w-6 text-lg font-bold">
                    <span aria-hidden="true">{v.uzVardai.length}</span>
                    <span className="sr-only">{t("pasiulymai.balsu", { n: v.uzVardai.length })}</span>
                  </span>
                  <span className="hidden w-24 sm:block">{v.uzVardai.length > 0 && <InicialuEile vardai={v.uzVardai} dydis="maz" />}</span>
                  {sprendzia && lyderiai.has(v.id) && (
                    <Mygtukas variantas="pagrindinis" aria-label={t("pasiulymai.pasirinktiEtikete", { reiksme: v.etikete })} onClick={() => setRenkamas(v)}>
                      {t("pasiulymai.pasirinkti")}
                    </Mygtukas>
                  )}
                  {v.galiSalinti && p.planuojama && (
                    <PasiulymoSalinimas kelionesId={p.kelionesId} pasiulymasId={v.id} pavadinimas={v.etikete} tikPiktograma />
                  )}
                </li>
              );
            })}
          </ul>
        </fieldset>
      )}

      <div className="mt-1 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-300 pt-3">
        <p className="min-w-48 flex-1 text-sm text-neutral-600">
          {p.lygiosios
            ? p.organizatorius
              ? t("pasiulymai.lygiosiosOrganizatoriui")
              : t("pasiulymai.lygiosiosKitiems")
            : `${p.galiBalsuoti ? `${t("pasiulymai.laukiamaJusuBalso")} ` : ""}${t("pasiulymai.balsavimoPaaiskinimas")}`}
        </p>
        <div className="flex w-full flex-wrap items-center justify-end gap-3 sm:w-auto">
          {p.planuojama && (
            <Link href={`/keliones/${p.kelionesId}/pasiulymai?tipas=${p.apklausa}#naujas`} className="min-h-11 content-center px-1 underline underline-offset-2 hover:text-akcentas">
              {p.variantai.length === 0
                ? p.apklausa === "kryptis"
                  ? t("pasiulymai.siulytiKrypti")
                  : t("pasiulymai.siulytiDatas")
                : p.apklausa === "kryptis"
                  ? t("pasiulymai.siulytiKitaKrypti")
                  : t("pasiulymai.siulytiKitasDatas")}
            </Link>
          )}
          {p.galiBalsuoti && p.variantai.length > 0 && (
            <Mygtukas variantas="pagrindinis" disabled={vykdoma} aria-busy={vykdoma || undefined} onClick={pateikti} className="w-full sm:w-auto">
              {vykdoma ? t("bendra.kraunama") : t("pasiulymai.balsuoti")}
            </Mygtukas>
          )}
        </div>
      </div>
      {klaida && (
        <p id={`${antrastesId}-klaida`} role="alert" className="mt-2 flex items-center gap-1 text-sm text-red-800">
          <CircleAlert aria-hidden="true" className="size-4" />
          {t("pasiulymai.pasirinkiteVarianta")}
        </p>
      )}

      <PatvirtinimoLangas
        atidarytas={renkamas !== null}
        antraste={t("pasiulymai.pasirinktiAntraste")}
        tekstas={t("pasiulymai.pasirinktiTekstas", { reiksme: renkamas?.etikete ?? "" })}
        patvirtintiTekstas={t("pasiulymai.pasirinkti")}
        vykdoma={vykdoma}
        onPatvirtinti={() => renkamas && vykdyti(() => pasirinktiLygiuju(p.kelionesId, renkamas.id), () => setRenkamas(null))}
        onAtsaukti={() => setRenkamas(null)}
      />
    </section>
  );
}
