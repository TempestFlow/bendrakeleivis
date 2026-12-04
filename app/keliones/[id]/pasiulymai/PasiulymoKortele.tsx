// Vietos ar veiklos pasiūlymo kortelė (R4.3, R4.4; 12 maketas B).
import Link from "next/link";
import { MapPin, Pencil } from "lucide-react";
import { Inicialai } from "@/components/ui/Inicialai";
import { mygtukoKlases } from "@/components/ui/Mygtukas";
import { Zenklelis, type ZenklelioVariantas } from "@/components/ui/Zenklelis";
import { priminimasDarBus, priminimoLaikas, vietosBalsai } from "@/lib/balsavimas";
import type { PasiulymoEilute } from "@/lib/demesys";
import { dataIrLaikas } from "@/lib/formatai";
import { t } from "@/lib/i18n";
import { PasiulymoSalinimas } from "./PasiulymoSalinimas";
import { VietosBalsavimas } from "./VietosBalsavimas";

const busenosZenklelis: Record<PasiulymoEilute["busena"], ZenklelioVariantas> = {
  balsuojama: "iprastas",
  priimtas: "tamsus",
  atmestas: "punktyrinis",
  istrintas: "punktyrinis",
};

type Savybes = {
  p: PasiulymoEilute;
  kelionesId: string;
  naudotojasId: string;
  vardai: Map<string, string>;
  kasBalsuoja: Set<string>;
  planuojama: boolean;
};

export function PasiulymoKortele({ p, kelionesId, naudotojasId, vardai, kasBalsuoja, planuojama }: Savybes) {
  const { uz, pries, nebalsavo } = vietosBalsai(p, kasBalsuoja);
  const balsuojama = p.busena === "balsuojama";
  const manoBalsas = p.balsai.find((b) => b.naudotojasId === naudotojasId)?.reiksme;
  const galiBalsuoti = planuojama && balsuojama && kasBalsuoja.has(naudotojasId) && !manoBalsas;
  const galiKeisti = planuojama && balsuojama && p.autoriusId === naudotojasId;
  const vardas = (id: string) => (id === naudotojasId ? t("bendra.jus") : (vardai.get(id) ?? ""));
  // Juostos dalis: kol balsuojama – nuo visų balsuotojų, baigus – nuo atiduotų balsų
  const is = balsuojama ? Math.max(kasBalsuoja.size, 1) : Math.max(uz.length + pries.length, 1);
  const priminimas = priminimoLaikas(p.sukurta);
  const antrastesId = `p-${p.id}-antraste`;

  return (
    <article id={`p-${p.id}`} aria-labelledby={antrastesId} className="scroll-mt-24 rounded-lg border-2 border-neutral-900 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap gap-4">
        {/* Vieta paveikslėliui (makete – rėmelis su kryželiu) */}
        <div aria-hidden="true" className="hidden size-24 shrink-0 items-center justify-center rounded border-2 border-neutral-900 bg-akcentas-sviesus sm:flex">
          <MapPin className="size-9 text-akcentas" />
        </div>

        <div className="min-w-52 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 id={antrastesId} className="text-lg font-bold break-words sm:text-xl">
              {p.reiksme}
            </h3>
            <Zenklelis variantas={busenosZenklelis[p.busena]}>{t(`pasiulymai.busena.${p.busena}`)}</Zenklelis>
          </div>
          <p className="text-neutral-600">
            {t("pasiulymai.dienaN", { n: p.diena ?? 1 })} ·{" "}
            {p.autoriusId === naudotojasId ? t("pasiulymai.siuloJus") : t("pasiulymai.siulo", { vardas: vardai.get(p.autoriusId) ?? "" })} ·{" "}
            {dataIrLaikas(p.sukurta)}
          </p>
          {p.komentaras && <p className="mt-1 italic break-words">„{p.komentaras}“</p>}

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span aria-hidden="true" className="flex h-3 w-40 overflow-hidden rounded-sm border border-neutral-900 sm:w-56">
              <span className="block h-full bg-neutral-800" style={{ width: `${(uz.length / is) * 100}%` }} />
              <span
                className="block h-full bg-[repeating-linear-gradient(135deg,#404040_0_2px,transparent_2px_5px)]"
                style={{ width: `${(pries.length / is) * 100}%` }}
              />
            </span>
            <span>
              {balsuojama
                ? t("pasiulymai.balsuSantrauka", { uz: uz.length, pries: pries.length, nebalsavo: nebalsavo.length })
                : t("pasiulymai.balsuSantraukaBaigta", { uz: uz.length, pries: pries.length })}
            </span>
          </div>

          {manoBalsas ? (
            <p className="mt-2 text-neutral-700">
              {t("pasiulymai.jusuBalsas")} <strong>{t(`pasiulymai.reiksme.${manoBalsas}`)}</strong>
            </p>
          ) : (
            balsuojama &&
            (uz.length > 0 || nebalsavo.length > 0) && (
              <p className="mt-2 flex flex-wrap items-center gap-2 text-neutral-600">
                {uz.length > 0 && (
                  <>
                    <span>{t("pasiulymai.uzVardai")}</span>
                    <span className="flex -space-x-1">
                      {uz.map((id) => (
                        <Inicialai key={id} vardas={vardas(id)} dydis="maz" />
                      ))}
                    </span>
                    <span className="sr-only">{uz.map(vardas).join(", ")}</span>
                  </>
                )}
                {nebalsavo.length > 0 && (
                  <span>
                    {uz.length > 0 && "· "}
                    {t("pasiulymai.nebalsavo", { vardai: nebalsavo.map(vardas).join(", ") })}
                  </span>
                )}
              </p>
            )
          )}
          {planuojama && balsuojama && nebalsavo.length > 0 && priminimasDarBus(p.sukurta) && (
            <p className="mt-1 text-sm text-neutral-600">{t("pasiulymai.priminimas", { laikas: dataIrLaikas(priminimas) })}</p>
          )}
        </div>

        {(galiBalsuoti || galiKeisti) && (
          <div className="flex w-full flex-col gap-3 sm:w-auto">
            {galiBalsuoti && <VietosBalsavimas kelionesId={kelionesId} pasiulymasId={p.id} pavadinimas={p.reiksme} />}
            {galiKeisti && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-1">
                <Link
                  href={`/keliones/${kelionesId}/pasiulymai?keisti=${p.id}#naujas`}
                  aria-label={t("pasiulymai.keistiEtikete", { pavadinimas: p.reiksme })}
                  className={mygtukoKlases("antrinis")}
                >
                  <Pencil aria-hidden="true" className="size-4" />
                  {t("pasiulymai.keisti")}
                </Link>
                <PasiulymoSalinimas kelionesId={kelionesId} pasiulymasId={p.id} pavadinimas={p.reiksme} />
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
