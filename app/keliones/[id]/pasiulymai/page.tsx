import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { ApvalusVeiksmas } from "@/components/isdestymas/ApvalusVeiksmas";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { Zenklelis } from "@/components/ui/Zenklelis";
import {
  apklausosVaizdas,
  filtruotiVietas,
  kelionesDienos,
  pasiulymoReiksme,
  VIETU_FILTRAI,
  vietosBalsai,
  vietuFiltruSkaiciai,
  type ApklausosVaizdas,
  type VietuFiltras,
} from "@/lib/balsavimas";
import { balsuotojai, type Apklausa, type PasiulymoEilute } from "@/lib/demesys";
import { t } from "@/lib/i18n";
import { kelionesSuvestine } from "@/lib/keliones";
import { reikalautiPrisijungimo } from "@/lib/naudotojas";
import { ApklausosKortele } from "./ApklausosKortele";
import { PasiulymoForma } from "./PasiulymoForma";
import { PasiulymoKortele } from "./PasiulymoKortele";

export const metadata: Metadata = { title: t("pasiulymai.puslapis") };

type Savybes = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ filtras?: string; keisti?: string; tipas?: string; naujas?: string }>;
};

/** „✓ Kryptis: Roma – išrinkta balsuojant (3 iš 4 balsų)“ */
function IsrinktaJuosta({ apklausa, vaizdas }: { apklausa: Apklausa; vaizdas: Extract<ApklausosVaizdas, { isrinkta: true }> }) {
  const kryptis = apklausa === "kryptis";
  return (
    <p className="flex flex-wrap items-center gap-x-2 rounded-lg border-2 border-neutral-900 bg-neutral-100 px-4 py-3">
      <Check aria-hidden="true" className="size-5 shrink-0" />
      <strong className="text-lg">{kryptis ? t("pasiulymai.isrinktaKryptis", { reiksme: vaizdas.reiksme }) : t("pasiulymai.isrinktosDatos", { reiksme: vaizdas.reiksme })}</strong>
      <span className="text-neutral-600">
        {vaizdas.balsu
          ? t(kryptis ? "pasiulymai.isrinktaBalsuojant" : "pasiulymai.isrinktosBalsuojant", vaizdas.balsu)
          : t("pasiulymai.nurodeOrganizatorius")}
      </span>
    </p>
  );
}

/** Filtras „Visi“: priimti ir atmesti trumpai, kaip makete (balsuojami – kortelėmis). */
function Suvestine({ kelionesId, vietos, kasBalsuoja }: { kelionesId: string; vietos: PasiulymoEilute[]; kasBalsuoja: Set<string> }) {
  // Kortelės – naujausios viršuje, o suvestinėje – pateikimo tvarka (kaip 12 makete: Trevi fontanas, Ispaniški laiptai, …)
  const pagalLaika = [...vietos].sort((a, b) => a.sukurta.localeCompare(b.sukurta));
  const priimti = pagalLaika.filter((p) => p.busena === "priimtas");
  const atmesti = pagalLaika.filter((p) => p.busena === "atmestas");
  if (priimti.length === 0 && atmesti.length === 0) return null;
  return (
    <div className="space-y-3 rounded-lg border-2 border-neutral-900 bg-white p-4 sm:p-5">
      {priimti.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Zenklelis variantas="tamsus">{t("pasiulymai.filtrai.priimti", { n: priimti.length })}</Zenklelis>
          <p className="min-w-48 flex-1">{t("pasiulymai.priimtiIPlana", { vardai: priimti.map((p) => p.reiksme).join(", ") })}</p>
          <Link href={`/keliones/${kelionesId}/planas`} className="min-h-11 content-center underline underline-offset-2 hover:text-akcentas">
            {t("pasiulymai.ziuretiPlana")}
          </Link>
        </div>
      )}
      {atmesti.length > 0 && (
        <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
          <Zenklelis variantas="punktyrinis">{t("pasiulymai.filtrai.atmesti", { n: atmesti.length })}</Zenklelis>
          <ul className="min-w-48 flex-1">
            {atmesti.map((p) => {
              const { uz, pries } = vietosBalsai(p, kasBalsuoja);
              return <li key={p.id}>{t("pasiulymai.atmestasRezultatas", { pavadinimas: p.reiksme, uz: uz.length, pries: pries.length })}</li>;
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

// Langas „Pasiūlymai“ (R4.1–R4.5, 12 maketas; telefone – 17 maketas a).
export default async function Pasiulymai({ params, searchParams }: Savybes) {
  const naudotojas = await reikalautiPrisijungimo();
  const { id } = await params;
  const parametrai = await searchParams;
  const suvestine = await kelionesSuvestine(naudotojas.id, id);
  if (!suvestine) notFound();

  const { kelione, nariai, pasiulymai } = suvestine;
  const planuojama = kelione.busena === "planuojama";
  const organizatorius = suvestine.manoRole === "organizatorius";
  const kasBalsuoja = balsuotojai(nariai);
  const vardai = new Map(nariai.map((n) => [n.naudotojasId, n.vardas]));
  const kelias = `/keliones/${id}/pasiulymai`;

  const filtras: VietuFiltras = VIETU_FILTRAI.includes(parametrai.filtras as VietuFiltras) ? (parametrai.filtras as VietuFiltras) : "visi";
  const skaiciai = vietuFiltruSkaiciai(pasiulymai, naudotojas.id, kasBalsuoja);
  const visosVietos = filtruotiVietas(pasiulymai, "visi", naudotojas.id, kasBalsuoja);
  // „Visi“: balsuojami – kortelėmis, priimti ir atmesti – suvestinėje apačioje
  const korteles =
    filtras === "visi" ? visosVietos.filter((p) => p.busena === "balsuojama") : filtruotiVietas(pasiulymai, filtras, naudotojas.id, kasBalsuoja);

  const apklausos = (["kryptis", "datos"] as const).map((apklausa) => ({
    apklausa,
    vaizdas: apklausosVaizdas(kelione, apklausa, pasiulymai, nariai, naudotojas.id),
  }));
  const galimi = {
    vieta: true,
    kryptis: !apklausos[0].vaizdas.isrinkta,
    datos: !apklausos[1].vaizdas.isrinkta,
  };

  // Keisti galima tik savo pasiūlymą, kol dėl jo balsuojama (R4.3)
  const redaguojamas =
    pasiulymai.find((p) => p.id === parametrai.keisti && p.autoriusId === naudotojas.id && p.busena === "balsuojama") ?? null;
  const pradinisTipas =
    parametrai.tipas === "kryptis" || parametrai.tipas === "datos" ? (galimi[parametrai.tipas] ? parametrai.tipas : "vieta") : "vieta";
  // Telefone forma rodoma tik paspaudus „+“ ar nuorodą „Siūlyti…“ / „Keisti“
  const formaTelefone = Boolean(redaguojamas || parametrai.naujas || parametrai.tipas);

  return (
    <main id="turinys" className="mx-auto w-full max-w-7xl px-4 pt-6 pb-40 md:pb-10">
      {!planuojama && (
        <Pranesimas tipas="informacija" className="mb-6">
          {t("pasiulymai.uzbaigta")}
        </Pranesimas>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-5">
          <h2 className="sr-only">{t("pasiulymai.antraste")}</h2>
          {/* Dar renkamos kryptis ar datos – apklausos; išrinktos – juosta */}
          {apklausos.map(({ apklausa, vaizdas }) =>
            vaizdas.isrinkta ? null : (
              <ApklausosKortele
                key={apklausa}
                kelionesId={id}
                apklausa={apklausa}
                variantai={vaizdas.variantai.map((v) => ({
                  id: v.id,
                  etikete: pasiulymoReiksme(apklausa, v.reiksme),
                  uzVardai: v.uz.map((n) => vardai.get(n) ?? ""),
                  galiSalinti: v.autoriusId === naudotojas.id,
                }))}
                balsavo={vaizdas.balsavo}
                is={vaizdas.is}
                manoBalsas={vaizdas.manoBalsas}
                galiBalsuoti={planuojama && kasBalsuoja.has(naudotojas.id) && vaizdas.manoBalsas === null}
                lygiosios={vaizdas.rezultatas.busena === "lygiosios" ? vaizdas.rezultatas.lyderiai : null}
                organizatorius={organizatorius}
                planuojama={planuojama}
              />
            ),
          )}
          {apklausos.map(({ apklausa, vaizdas }) => (vaizdas.isrinkta ? <IsrinktaJuosta key={apklausa} apklausa={apklausa} vaizdas={vaizdas} /> : null))}

          <section aria-labelledby="vietos-antraste" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="vietos-antraste" className="text-xl font-bold sm:text-2xl">
                {t("pasiulymai.vietosIrVeiklos")}
              </h2>
              <nav aria-label={t("pasiulymai.filtraiEtikete")}>
                <ul className="flex flex-wrap gap-2">
                  {VIETU_FILTRAI.map((f) => (
                    // Telefone – tik „Visi“ ir „Laukia mano balso“ (17 maketas)
                    <li key={f} className={f === "priimti" || f === "atmesti" ? "hidden sm:block" : ""}>
                      <Link
                        href={f === "visi" ? kelias : `${kelias}?filtras=${f}`}
                        aria-current={filtras === f ? "page" : undefined}
                        className="inline-flex min-h-11 items-center rounded-full border-2 border-neutral-900 px-4 text-sm hover:bg-neutral-100 aria-[current=page]:bg-neutral-900 aria-[current=page]:text-white md:min-h-10"
                      >
                        {t(`pasiulymai.filtrai.${f}`, { n: skaiciai[f] })}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>

            {korteles.length === 0 && (
              <p className="text-neutral-600">{visosVietos.length === 0 ? t("pasiulymai.vietuDarNera") : t("pasiulymai.vietuNera")}</p>
            )}
            {korteles.map((p) => (
              <PasiulymoKortele
                key={p.id}
                p={p}
                kelionesId={id}
                naudotojasId={naudotojas.id}
                vardai={vardai}
                kasBalsuoja={kasBalsuoja}
                planuojama={planuojama}
              />
            ))}
            {filtras === "visi" && <Suvestine kelionesId={id} vietos={visosVietos} kasBalsuoja={kasBalsuoja} />}
          </section>
        </div>

        {planuojama && (
          <div className={formaTelefone ? "order-first lg:order-none" : "hidden md:block"}>
            <PasiulymoForma
              key={`${redaguojamas?.id ?? "naujas"}-${pradinisTipas}`}
              kelionesId={id}
              galimi={galimi}
              dienos={kelionesDienos(kelione)}
              pradinisTipas={pradinisTipas}
              redaguojamas={redaguojamas}
              atsauktiHref={kelias}
            />
          </div>
        )}
      </div>
      {planuojama && !formaTelefone && <ApvalusVeiksmas href={`${kelias}?naujas=1#naujas`} etikete={t("pasiulymai.naujas")} />}
    </main>
  );
}
