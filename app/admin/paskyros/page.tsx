import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { VirsutineJuosta } from "@/components/isdestymas/VirsutineJuosta";
import { mygtukoKlases } from "@/components/ui/Mygtukas";
import { Zenklelis } from "@/components/ui/Zenklelis";
import { data, dataIrLaikas } from "@/lib/formatai";
import { t } from "@/lib/i18n";
import { juostosNaudotojas, reikalautiAdministratoriaus } from "@/lib/naudotojas";
import { ilikeSablonas } from "@/lib/paieska";
import { sukurtiSupabase } from "@/lib/supabase/server";
import { BlokavimoMygtukas } from "./BlokavimoMygtukas";

export const metadata: Metadata = { title: t("administravimas.antraste") };

const PUSLAPYJE = 20;
const BUSENOS = ["aktyvi", "uzblokuota", "istrinta"] as const;
type Busena = (typeof BUSENOS)[number];

type Paskyra = {
  id: string;
  vardas: string;
  el_pastas: string | null;
  registracijos_data: string;
  paskutinis_prisijungimas: string | null;
  busena: Busena;
  blokavimo_data: string | null;
};

type Savybes = { searchParams: Promise<{ q?: string; busena?: string; puslapis?: string }> };

/** Adresas su pakeistais paieškos parametrais (filtrai ir puslapiai – paprastos nuorodos). */
function adresas(q: string, busena: Busena | null, puslapis = 1): string {
  const p = new URLSearchParams();
  if (q) p.set("q", q);
  if (busena) p.set("busena", busena);
  if (puslapis > 1) p.set("puslapis", String(puslapis));
  const tekstas = p.toString();
  return `/admin/paskyros${tekstas ? `?${tekstas}` : ""}`;
}

// Paskyrų administravimas (R1.3, R1.4; 16 maketas). Duomenis skaitome prisijungusio
// administratoriaus vardu – RLS jam leidžia matyti visas paskyras, bet ne keliones.
export default async function PaskyruAdministravimas({ searchParams }: Savybes) {
  const administratorius = await reikalautiAdministratoriaus();
  const parametrai = await searchParams;
  const q = (parametrai.q ?? "").trim();
  const busena = BUSENOS.includes(parametrai.busena as Busena) ? (parametrai.busena as Busena) : null;
  const puslapis = Math.max(1, Number.parseInt(parametrai.puslapis ?? "1", 10) || 1);

  const supabase = await sukurtiSupabase();
  const skaicius = (b: Busena) =>
    supabase.from("naudotojas").select("id", { count: "exact", head: true }).eq("busena", b);

  let uzklausa = supabase
    .from("naudotojas")
    .select("id, vardas, el_pastas, registracijos_data, paskutinis_prisijungimas, busena, blokavimo_data", {
      count: "exact",
    })
    .order("registracijos_data", { ascending: true })
    .order("id", { ascending: true })
    .range((puslapis - 1) * PUSLAPYJE, puslapis * PUSLAPYJE - 1);
  if (busena) uzklausa = uzklausa.eq("busena", busena);
  if (q) {
    const sablonas = ilikeSablonas(q);
    uzklausa = uzklausa.or(`vardas.ilike.${sablonas},el_pastas.ilike.${sablonas}`);
  }

  const [aktyvios, uzblokuotos, istrintos, sarasas] = await Promise.all([
    skaicius("aktyvi"),
    skaicius("uzblokuota"),
    skaicius("istrinta"),
    uzklausa,
  ]);
  const paskyros = (sarasas.data ?? []) as Paskyra[];
  const is = sarasas.count ?? 0;
  const puslapiu = Math.max(1, Math.ceil(is / PUSLAPYJE));
  const skaiciai = new Intl.NumberFormat("lt-LT");

  const suvestine = [
    { pavadinimas: t("administravimas.aktyvios"), kiekis: aktyvios.count ?? 0 },
    { pavadinimas: t("administravimas.uzblokuotos"), kiekis: uzblokuotos.count ?? 0 },
    { pavadinimas: t("administravimas.istrintos"), kiekis: istrintos.count ?? 0 },
  ];

  return (
    <>
      <VirsutineJuosta naudotojas={juostosNaudotojas(administratorius)} />
      <main id="turinys" className="mx-auto w-full max-w-7xl px-4 py-6">
        <h1 className="sr-only">{t("administravimas.antraste")}</h1>

        <section aria-label={t("administravimas.suvestine")} className="grid gap-4 sm:grid-cols-3">
          {suvestine.map((s) => (
            <div key={s.pavadinimas} className="rounded-lg border-2 border-neutral-900 bg-white px-4 py-3">
              <p className="text-sm text-neutral-600">{s.pavadinimas}</p>
              <p className="text-2xl font-bold">{skaiciai.format(s.kiekis)}</p>
            </div>
          ))}
        </section>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {/* Paieška vykdoma tik paspaudus „Ieškoti“ (GET forma, be automatinio užbaigimo) */}
          <form action="/admin/paskyros" method="get" role="search" className="flex flex-1 flex-wrap items-center gap-3">
            {busena && <input type="hidden" name="busena" value={busena} />}
            <div className="relative min-w-60 flex-1 md:max-w-md">
              <label htmlFor="paskyru-paieska" className="sr-only">
                {t("administravimas.paieska")}
              </label>
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-600" />
              <input
                id="paskyru-paieska"
                name="q"
                type="search"
                defaultValue={q}
                maxLength={100}
                placeholder={t("administravimas.paieska")}
                className="min-h-11 w-full rounded-md border border-neutral-500 bg-white pr-3 pl-9 md:min-h-10"
              />
            </div>
            <button type="submit" className={mygtukoKlases("antrinis", "md:order-last md:ml-auto")}>
              {t("administravimas.ieskoti")}
            </button>
            <nav aria-label={t("administravimas.filtras")} className="flex flex-wrap gap-2">
              {[null, ...BUSENOS].map((b) => {
                const aktyvus = b === busena;
                return (
                  <Link
                    key={b ?? "visos"}
                    href={adresas(q, b)}
                    aria-current={aktyvus ? "true" : undefined}
                    className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm md:min-h-9 ${
                      aktyvus ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-500 bg-white hover:bg-neutral-100"
                    }`}
                  >
                    {t(`administravimas.filtrai.${b ?? "visos"}`)}
                  </Link>
                );
              })}
            </nav>
          </form>
        </div>

        <div className="mt-5 overflow-x-auto rounded-lg border-2 border-neutral-900">
          <table className="w-full min-w-[720px] border-collapse bg-white text-left">
            <caption className="sr-only">{t("administravimas.lentele")}</caption>
            <thead className="bg-neutral-100">
              <tr>
                {(["vardas", "elPastas", "registracija", "paskutinis", "busena", "veiksmas"] as const).map((s) => (
                  <th key={s} scope="col" className="border-b-2 border-neutral-900 px-4 py-3 font-bold">
                    {t(`administravimas.stulpeliai.${s}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paskyros.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-neutral-600">
                    {t("administravimas.nerasta")}
                  </td>
                </tr>
              )}
              {paskyros.map((p) => {
                const istrinta = p.busena === "istrinta";
                const savas = p.id === administratorius.id;
                return (
                  <tr key={p.id} className="border-t border-neutral-300">
                    <td className={`px-4 py-3 ${istrinta ? "text-neutral-600" : ""}`}>
                      {p.vardas}
                      {savas && <span className="text-neutral-600"> ({t("administravimas.jus")})</span>}
                    </td>
                    <td className="px-4 py-3 break-all">{p.el_pastas ?? "–"}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{data(p.registracijos_data)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {p.paskutinis_prisijungimas ? dataIrLaikas(p.paskutinis_prisijungimas) : "–"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Zenklelis variantas={p.busena === "aktyvi" ? "iprastas" : istrinta ? "punktyrinis" : "tamsus"}>
                        {t(`administravimas.busena.${p.busena}`)}
                      </Zenklelis>
                      {p.blokavimo_data && <span className="ml-2 text-sm text-neutral-600">{data(p.blokavimo_data)}</span>}
                    </td>
                    <td className="px-4 py-2">
                      {p.busena === "aktyvi" && !savas ? (
                        <BlokavimoMygtukas id={p.id} vardas={p.vardas} elPastas={p.el_pastas ?? ""} />
                      ) : (
                        <span aria-hidden="true">–</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-neutral-600">
            {is > 0 &&
              t("administravimas.rodoma", {
                nuo: skaiciai.format((puslapis - 1) * PUSLAPYJE + 1),
                iki: skaiciai.format(Math.min(puslapis * PUSLAPYJE, is)),
                is: skaiciai.format(is),
              })}
          </p>
          {puslapiu > 1 && (
            <nav aria-label={t("administravimas.puslapiai")} className="flex flex-wrap gap-2">
              {puslapis > 1 && (
                <Link href={adresas(q, busena, puslapis - 1)} aria-label={t("administravimas.ankstesnis")} className={mygtukoKlases("antrinis", "px-2")}>
                  <ChevronLeft aria-hidden="true" className="size-4" />
                </Link>
              )}
              {Array.from({ length: puslapiu }, (_, i) => i + 1)
                .filter((n) => n === 1 || n === puslapiu || Math.abs(n - puslapis) <= 2)
                .map((n, i, rodomi) => (
                  <span key={n} className="flex items-center gap-2">
                    {/* Praleisti puslapiai žymimi „…“ (16 maketas) */}
                    {i > 0 && n - rodomi[i - 1] > 1 && <span aria-hidden="true">…</span>}
                    <Link
                      href={adresas(q, busena, n)}
                      aria-label={t("administravimas.puslapis", { n })}
                      aria-current={n === puslapis ? "page" : undefined}
                      className={mygtukoKlases(n === puslapis ? "pagrindinis" : "antrinis", "px-3")}
                    >
                      {n}
                    </Link>
                  </span>
                ))}
              {puslapis < puslapiu && (
                <Link href={adresas(q, busena, puslapis + 1)} aria-label={t("administravimas.kitas")} className={mygtukoKlases("antrinis", "px-2")}>
                  <ChevronRight aria-hidden="true" className="size-4" />
                </Link>
              )}
            </nav>
          )}
        </div>

        <p className="mt-8 text-sm text-neutral-600">{t("administravimas.pastaba")}</p>
      </main>
    </>
  );
}
