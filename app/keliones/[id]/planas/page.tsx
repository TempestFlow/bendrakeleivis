import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pranesimas } from "@/components/ui/Pranesimas";
import type { Zymeklis } from "@/components/zemelapis/Zemelapis";
import { ZemelapisBeSsr } from "@/components/zemelapis/ZemelapisBeSsr";
import { t } from "@/lib/i18n";
import { kelionesSuvestine } from "@/lib/keliones";
import { reikalautiPrisijungimo } from "@/lib/naudotojas";
import { dienomis, dienosStilius, planoDienuSkaicius } from "@/lib/planas";
import { planoIrasai } from "@/lib/planoDuomenys";
import { DienuPlanas } from "./DienuPlanas";

export const metadata: Metadata = { title: t("planas.puslapis") };

type Savybes = { params: Promise<{ id: string }>; searchParams: Promise<{ diena?: string }> };

// Langas „Dienų planas“ (R5.2, R5.3, verslo taisyklė 13; 13 maketas). Visos dienos viename
// sąraše su filtru; žemėlapyje tie patys numeriai ir linija lankymo tvarka, dienos skiriasi žymekliais.
export default async function DienuPlanoLangas({ params, searchParams }: Savybes) {
  const naudotojas = await reikalautiPrisijungimo();
  const { id } = await params;
  const { diena: dienosParametras } = await searchParams;
  const suvestine = await kelionesSuvestine(naudotojas.id, id);
  if (!suvestine) notFound();

  const { kelione } = suvestine;
  const planuojama = kelione.busena === "planuojama";
  const galiTvarkyti = planuojama && suvestine.manoRole === "organizatorius";
  const irasai = await planoIrasai(id);
  const dienuSkaicius = planoDienuSkaicius(kelione, irasai, suvestine.pasiulymai);
  const visos = dienomis(irasai, dienuSkaicius);
  const pasirinkta = Number(dienosParametras);
  const filtras = Number.isInteger(pasirinkta) && pasirinkta >= 1 && pasirinkta <= dienuSkaicius ? pasirinkta : null;
  const rodomos = filtras ? visos.filter((d) => d.diena === filtras) : visos;

  const vardai = Object.fromEntries(suvestine.nariai.map((n) => [n.naudotojasId, n.vardas]));
  const kelias = `/keliones/${id}/planas`;

  // Žemėlapyje – tik veiklos su koordinatėmis; numeris = vieta dienos sąraše
  const zymekliai: Zymeklis[] = rodomos.flatMap((d) =>
    d.irasai.flatMap((x, i) =>
      x.platuma !== null && x.ilguma !== null
        ? [{ id: x.id, platuma: x.platuma, ilguma: x.ilguma, etikete: x.vieta, numeris: i + 1, stilius: dienosStilius(d.diena), grupe: String(d.diena) }]
        : [],
    ),
  );
  const legendosDienos = rodomos.filter((d) => d.irasai.some((x) => x.platuma !== null));

  return (
    <main id="turinys" className="mx-auto w-full max-w-7xl px-4 pt-6 pb-28 md:pb-10">
      {!planuojama && (
        <Pranesimas tipas="informacija" className="mb-6">
          {t("planas.uzbaigta")}
        </Pranesimas>
      )}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="space-y-5">
          <nav aria-label={t("planas.filtraiEtikete")}>
            <ul className="flex flex-wrap gap-2">
              {[null, ...visos.map((d) => d.diena)].map((d) => (
                <li key={d ?? "visos"}>
                  <Link
                    href={d ? `${kelias}?diena=${d}` : kelias}
                    aria-current={filtras === d ? "page" : undefined}
                    className="inline-flex min-h-11 items-center rounded-full border-2 border-neutral-900 px-4 text-sm hover:bg-neutral-100 aria-[current=page]:bg-neutral-900 aria-[current=page]:text-white md:min-h-10"
                  >
                    {d ? t("planas.dienaN", { n: d }) : t("planas.visosDienos")}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <DienuPlanas kelionesId={id} dienos={rodomos} dienuSkaicius={dienuSkaicius} galiTvarkyti={galiTvarkyti} vardai={vardai} />
          <p className="text-sm text-neutral-600">{t("planas.pastaba")}</p>
        </div>

        <div className="order-first lg:order-none">
          <div className="space-y-2 lg:sticky lg:top-4">
            {legendosDienos.length > 0 && (
              <ul aria-label={t("planas.legenda")} className="flex flex-wrap gap-x-4 gap-y-1 rounded-md border-2 border-neutral-900 bg-white px-3 py-2 text-sm">
                {legendosDienos.map((d) => {
                  const s = dienosStilius(d.diena);
                  return (
                    <li key={d.diena} className="flex items-center gap-2">
                      <span aria-hidden="true" className="size-4 rounded-full border-2" style={{ background: s.fonas, borderColor: s.remelis }} />
                      {t("planas.dienaN", { n: d.diena })}
                    </li>
                  );
                })}
              </ul>
            )}
            <ZemelapisBeSsr zymekliai={zymekliai} linija etikete={t("planas.zemelapis")} className="h-64 lg:h-[34rem]" />
            {zymekliai.length === 0 && <p className="text-sm text-neutral-600">{t("planas.neraVietu")}</p>}
          </div>
        </div>
      </div>
    </main>
  );
}
