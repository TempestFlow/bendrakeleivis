import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus, Receipt } from "lucide-react";
import { ApvalusVeiksmas } from "@/components/isdestymas/ApvalusVeiksmas";
import { mygtukoKlases } from "@/components/ui/Mygtukas";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { aktyvusNariai } from "@/lib/demesys";
import { LAIKO_ZONA, sumaCentais, sumaSuZenklu } from "@/lib/formatai";
import { t } from "@/lib/i18n";
import { manoEfektas, nariuTvarka, sumaLaukui, type Islaida } from "@/lib/islaidos";
import { islaiduDuomenys } from "@/lib/islaiduDuomenys";
import { kelionesSuvestine } from "@/lib/keliones";
import { reikalautiPrisijungimo } from "@/lib/naudotojas";
import { balansaiCentais, likoPazymeti, manoSuvestine, pervedimai } from "@/lib/skolos";
import { AtsiskaitymuKortele, type PervedimoEilute } from "./AtsiskaitymuKortele";
import { IslaidosForma, type FormosNarys } from "./IslaidosForma";
import { IslaidosVeiksmai } from "./IslaidosVeiksmai";

export const metadata: Metadata = { title: t("islaidos.puslapis") };

type Savybes = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ nauja?: string; keisti?: string }>;
};

/** Plytelė viršuje (14 maketas, A). */
function Plytele({ etikete, reiksme, isryskinta = false }: { etikete: string; reiksme: string; isryskinta?: boolean }) {
  return (
    <div className={`rounded-lg bg-white px-5 py-4 ${isryskinta ? "border-[3px] border-neutral-900" : "border-2 border-neutral-900"}`}>
      <dt className="text-sm text-neutral-600">{etikete}</dt>
      <dd className="mt-1 text-2xl font-bold tabular-nums">{reiksme}</dd>
    </div>
  );
}

/** Balanso plytelės etiketė pagal ženklą. */
function balansoEtikete(balansas: number) {
  if (balansas > 0) return t("islaidos.jumsTuriGrazinti");
  if (balansas < 0) return t("islaidos.jusTuriteGrazinti");
  return t("islaidos.jusAtsiskaite");
}

// Langas „Išlaidos ir skolų suvestinė“ (R6.1–R7.2, 14 maketas; telefone – 17 maketas b, c).
export default async function Islaidos({ params, searchParams }: Savybes) {
  const naudotojas = await reikalautiPrisijungimo();
  const { id } = await params;
  const parametrai = await searchParams;
  const suvestine = await kelionesSuvestine(naudotojas.id, id);
  if (!suvestine) notFound();

  const { kelione } = suvestine;
  const planuojama = kelione.busena === "planuojama";
  const { islaidos, atsiskaitymai } = await islaiduDuomenys(id);

  // Narių sąrašo tvarka (prisijungimo data, tada id) – dalijimui ir lygybėms spręsti
  const visiNariai = nariuTvarka(suvestine.nariai);
  const tvarka = visiNariai.map((n) => n.naudotojasId);
  const vardai = new Map(visiNariai.map((n) => [n.naudotojasId, n.vardas]));
  const pasalinti = new Set(visiNariai.filter((n) => n.narystesBusena !== "aktyvi").map((n) => n.naudotojasId));

  // Skolų suvestinė – skaičiuojama kiekvieną kartą, nesaugoma (R6.3)
  const balansai = balansaiCentais(tvarka, islaidos, atsiskaitymai);
  const siulomi = pervedimai(balansai, tvarka);
  const mano = manoSuvestine(naudotojas.id, islaidos, balansai);

  // Balansai: aktyvūs nariai ir pašalinti, kurių balansas ne 0; didžiausias – viršuje
  const balansuEilutes = visiNariai
    .filter((n) => !pasalinti.has(n.naudotojasId) || balansai.get(n.naudotojasId) !== 0)
    .map((n) => ({ id: n.naudotojasId, vardas: n.vardas, centai: balansai.get(n.naudotojasId) ?? 0 }))
    .sort((a, b) => b.centai - a.centai);
  const didziausiasBalansas = Math.max(1, ...balansuEilutes.map((b) => Math.abs(b.centai)));

  // Pervedimų eilutės su laukiančiais atsiskaitymais. Laukiantis atsiskaitymas, kurio poros
  // tarp siūlomų pervedimų nebėra (pvz., pakeitus išlaidą), rodomas atskira eilute.
  const laukiantys = atsiskaitymai.filter((a) => a.busena === "laukia");
  const poros = new Set(siulomi.map((p) => `${p.isId}>${p.kamId}`));
  const pervedimuEilutes: PervedimoEilute[] = [
    ...siulomi.map((p) => ({ isId: p.isId, kamId: p.kamId, centai: p.centai, liko: likoPazymeti(p, atsiskaitymai) })),
    ...[...new Set(laukiantys.map((a) => `${a.moketojasId}>${a.gavejasId}`))]
      .filter((pora) => !poros.has(pora))
      .map((pora) => {
        const [isId, kamId] = pora.split(">");
        return { isId, kamId, centai: null, liko: 0 };
      }),
  ].map((e) => ({
    ...e,
    isVardas: vardai.get(e.isId) ?? "",
    kamVardas: vardai.get(e.kamId) ?? "",
    laukiantys: laukiantys
      .filter((a) => a.moketojasId === e.isId && a.gavejasId === e.kamId)
      .map((a) => ({ id: a.id, centai: a.centai })),
  }));

  // Forma: nauja išlaida arba savo išlaidos keitimas (R6.2)
  const redaguojama = islaidos.find((x) => x.id === parametrai.keisti && x.ivedeId === naudotojas.id) ?? null;
  const formaAtidaryta = planuojama && (Boolean(parametrai.nauja) || redaguojama !== null);
  const aktyvus = new Set(aktyvusNariai(suvestine.nariai).map((n) => n.naudotojasId));
  // Formoje – aktyvūs nariai; keičiant dar ir tie, kurie buvo išlaidoje, nors jau pašalinti
  const formosNariai: FormosNarys[] = visiNariai
    .filter(
      (n) =>
        aktyvus.has(n.naudotojasId) ||
        redaguojama?.mokejoId === n.naudotojasId ||
        redaguojama?.dalys.some((d) => d.naudotojasId === n.naudotojasId),
    )
    .map((n) => ({ id: n.naudotojasId, vardas: n.vardas, jus: n.naudotojasId === naudotojas.id }));
  const siandien = new Date().toLocaleDateString("sv-SE", { timeZone: LAIKO_ZONA });

  const kelias = `/keliones/${id}/islaidos`;
  // Datų grupės: 2026-11-14, 2026-11-12, … (islaidos jau surikiuotos naujausios viršuje)
  const pagalDatas = islaidos.reduce<Map<string, Islaida[]>>((m, x) => m.set(x.data, [...(m.get(x.data) ?? []), x]), new Map());

  return (
    <main id="turinys" className="mx-auto w-full max-w-7xl px-4 pt-6 pb-40 md:pb-10">
      <h2 className="sr-only">{t("islaidos.antraste")}</h2>
      {!planuojama && (
        <Pranesimas tipas="informacija" className="mb-6">
          {t("islaidos.uzbaigta")}
        </Pranesimas>
      )}

      {/* Telefone atidaryta forma užima visą ekraną (17 maketas c) */}
      {formaAtidaryta && (
        <div className="mb-6">
          <IslaidosForma
            key={redaguojama?.id ?? "nauja"}
            kelionesId={id}
            nariai={formosNariai}
            naudotojasId={naudotojas.id}
            siandien={siandien}
            redaguojama={
              redaguojama && {
                id: redaguojama.id,
                suma: sumaLaukui(redaguojama.centai),
                aprasymas: redaguojama.aprasymas,
                data: redaguojama.data,
                mokejoId: redaguojama.mokejoId,
                dalyviai: redaguojama.dalys.map((d) => d.naudotojasId),
              }
            }
            atsauktiHref={kelias}
          />
        </div>
      )}

      <div className={formaAtidaryta ? "hidden md:block" : ""}>
        {/* A. Suvestinė: kompiuteryje 4 plytelės, telefone – viena (17 maketas b) */}
        <section aria-label={t("islaidos.suvestine")}>
          <dl className="mb-6 hidden gap-4 md:grid md:grid-cols-2 lg:grid-cols-4">
            <Plytele etikete={t("islaidos.visosIslaidos")} reiksme={sumaCentais(mano.visos)} />
            <Plytele etikete={t("islaidos.jusSumokejote")} reiksme={sumaCentais(mano.sumokejau)} />
            <Plytele etikete={t("islaidos.jusuDalis")} reiksme={sumaCentais(mano.manoDalis)} />
            <Plytele etikete={balansoEtikete(mano.balansas)} reiksme={sumaCentais(Math.abs(mano.balansas))} isryskinta />
          </dl>
          <dl className="mb-5 rounded-lg border-[3px] border-neutral-900 bg-white px-5 py-4 md:hidden">
            <dt className="text-sm text-neutral-600">{balansoEtikete(mano.balansas)}</dt>
            <dd className="mt-1 text-3xl font-bold tabular-nums">{sumaCentais(Math.abs(mano.balansas))}</dd>
            <dd className="mt-1 text-sm text-neutral-600">
              {t("islaidos.telefonoSuvestine", { visos: sumaCentais(mano.visos), dalis: sumaCentais(mano.manoDalis) })}
            </dd>
          </dl>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          {/* Išlaidų sąrašas (telefone – po „Kaip atsiskaityti“) */}
          <section aria-labelledby="islaidu-sarasas" className="order-2 lg:order-none">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
              <h3 id="islaidu-sarasas" className="text-xl font-bold">
                {t("islaidos.antraste")}
              </h3>
              {/* Telefone tas pats veiksmas – apvalus „+“ apačioje */}
              {planuojama && (
                <div className="hidden md:block">
                  <Link href={`${kelias}?nauja=1`} className={mygtukoKlases("pagrindinis")}>
                    <Plus aria-hidden="true" className="size-4" />
                    {t("islaidos.nauja")}
                  </Link>
                </div>
              )}
            </div>

            {islaidos.length === 0 && <p className="text-neutral-600">{t("islaidos.dar")}</p>}
            {[...pagalDatas].map(([data, dienos]) => (
              <div key={data}>
                <h4 className="mt-4 mb-1 text-sm font-normal text-neutral-600">{data}</h4>
                <ul className="space-y-2">
                  {dienos.map((x) => {
                    const efektas = manoEfektas(x, naudotojas.id);
                    const mokejo = x.mokejoId === naudotojas.id ? t("islaidos.mokejoteJus") : t("islaidos.mokejo", { vardas: vardai.get(x.mokejoId) ?? "" });
                    return (
                      <li key={x.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border-2 border-neutral-900 bg-white px-3 py-3 sm:flex-nowrap sm:px-4">
                        <span aria-hidden="true" className="hidden size-11 shrink-0 items-center justify-center rounded-md bg-akcentas-sviesus text-akcentas sm:inline-flex">
                          <Receipt className="size-5" />
                        </span>
                        <div className="min-w-0 flex-1 basis-40">
                          <p className="font-bold break-words">{x.aprasymas}</p>
                          <p className="text-sm text-neutral-600">
                            {mokejo} · {t("islaidos.dalijama", { n: x.dalys.length })}
                          </p>
                        </div>
                        <div className="text-right whitespace-nowrap tabular-nums">
                          <p className="font-bold">{sumaCentais(x.centai)}</p>
                          <p className="text-sm">
                            {efektas.tipas === "nedalyvaujate"
                              ? t("islaidos.efektas.nedalyvaujate")
                              : t(`islaidos.efektas.${efektas.tipas}`, { suma: sumaCentais(efektas.centai) })}
                          </p>
                        </div>
                        {planuojama && x.ivedeId === naudotojas.id && (
                          <IslaidosVeiksmai kelionesId={id} islaidosId={x.id} aprasymas={x.aprasymas} suma={sumaCentais(x.centai)} keistiHref={`${kelias}?keisti=${x.id}`} />
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            <p className="mt-3 text-sm text-neutral-600">{t("islaidos.tikSavo")}</p>
          </section>

          <div className="contents lg:flex lg:flex-col lg:gap-6">
            {/* B. Kaip atsiskaityti (telefone – iškart po suvestine) */}
            <div className="order-1 lg:order-2">
              <AtsiskaitymuKortele kelionesId={id} naudotojasId={naudotojas.id} eilutes={pervedimuEilutes} planuojama={planuojama} pervedimuSkaicius={siulomi.length} />
            </div>

            {/* B. Balansai: teigiami – pilni stulpeliai į dešinę, neigiami – brūkšniuoti į kairę */}
            <section aria-labelledby="balansai" className="order-3 rounded-lg border-2 border-neutral-900 bg-white p-5 lg:order-1">
              <h3 id="balansai" className="mb-3 text-xl font-bold">
                {t("islaidos.balansai")}
              </h3>
              <ul className="space-y-2">
                {balansuEilutes.map((b) => {
                  const plotis = `${(Math.abs(b.centai) / didziausiasBalansas) * 50}%`;
                  const vardas = b.id === naudotojas.id ? t("nariai.jus", { vardas: b.vardas }) : pasalinti.has(b.id) ? t("islaidos.pasalintas", { vardas: b.vardas }) : b.vardas;
                  return (
                    <li key={b.id} className="flex items-center gap-3">
                      <span className="w-28 shrink-0 break-words sm:w-32">{vardas}</span>
                      <span aria-hidden="true" className="relative h-5 flex-1">
                        <span className="absolute inset-y-0 left-1/2 border-l-2 border-neutral-900" />
                        {b.centai > 0 && <span className="absolute inset-y-0.5 left-1/2 border-2 border-neutral-900 bg-neutral-800" style={{ width: plotis }} />}
                        {b.centai < 0 && (
                          <span
                            className="absolute inset-y-0.5 right-1/2 border-2 border-neutral-900 bg-[repeating-linear-gradient(45deg,#fff_0_3px,#525252_3px_5px)]"
                            style={{ width: plotis }}
                          />
                        )}
                      </span>
                      <span className="w-28 shrink-0 text-right font-bold whitespace-nowrap tabular-nums">{sumaSuZenklu(b.centai / 100)}</span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-sm text-neutral-600">{t("islaidos.balansaiAprasymas")}</p>
            </section>
          </div>
        </div>
      </div>

      {planuojama && !formaAtidaryta && <ApvalusVeiksmas href={`${kelias}?nauja=1`} etikete={t("islaidos.nauja")} />}
    </main>
  );
}
