"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, LayoutDashboard, MessageCircle, Vote, Wallet, type LucideIcon } from "lucide-react";
import { Skaitiklis } from "@/components/ui/Skaitiklis";
import { useMatytaIki } from "@/components/zinutes/useMatytaIki";
import { t } from "@/lib/i18n";
import { naujuSkaicius, type ZinuciuLaikai } from "@/lib/zinutes";

export type SkirtukuSkaitikliai = { pasiulymai: number; islaidos: number; pokalbis?: number };

type Skirtukas = { kelias: string; pavadinimas: string; trumpas: string; Ikona: LucideIcon; kiekis: number };

/**
 * Kelionės skirtukai su skaitikliais. Kompiuteryje – skirtukai po antrašte,
 * telefone (< 768 px) – apatinė juosta su piktogramomis (17 maketas).
 */
export function KelionesSkirtukai({
  kelionesId,
  skaitikliai,
  zinutes,
}: {
  kelionesId: string;
  skaitikliai: SkirtukuSkaitikliai;
  /** Žinučių laikai – naujų žinučių skaičius skaičiuojamas čia, pagal naršyklės localStorage. */
  zinutes?: ZinuciuLaikai;
}) {
  const kelias = usePathname();
  const bazinis = `/keliones/${kelionesId}`;
  const matyta = useMatytaIki(kelionesId);
  // Atidarytame pokalbyje visos žinutės matomos – skaitiklio nerodome (15 maketas)
  const pokalbyje = kelias.startsWith(`${bazinis}/pokalbis`);
  const naujosZinutes = pokalbyje ? 0 : zinutes ? naujuSkaicius(zinutes, matyta) : (skaitikliai.pokalbis ?? 0);

  const skirtukai: Skirtukas[] = [
    { kelias: "", pavadinimas: t("skirtukai.apzvalga"), trumpas: t("skirtukai.apzvalga"), Ikona: LayoutDashboard, kiekis: 0 },
    { kelias: "/pasiulymai", pavadinimas: t("skirtukai.pasiulymai"), trumpas: t("skirtukai.pasiulymai"), Ikona: Vote, kiekis: skaitikliai.pasiulymai },
    { kelias: "/planas", pavadinimas: t("skirtukai.dienuPlanas"), trumpas: t("skirtukai.planas"), Ikona: CalendarDays, kiekis: 0 },
    { kelias: "/islaidos", pavadinimas: t("skirtukai.islaidos"), trumpas: t("skirtukai.islaidos"), Ikona: Wallet, kiekis: skaitikliai.islaidos },
    { kelias: "/pokalbis", pavadinimas: t("skirtukai.pokalbis"), trumpas: t("skirtukai.pokalbis"), Ikona: MessageCircle, kiekis: naujosZinutes },
  ];

  const aktyvus = (s: Skirtukas) => (s.kelias === "" ? kelias === bazinis : kelias.startsWith(bazinis + s.kelias));
  const skaitiklioTekstas = (kiekis: number) => (kiekis > 0 ? <span className="sr-only">, {t("skirtukai.skaitiklis", { n: kiekis })}</span> : null);

  return (
    <>
      {/* Kompiuteris */}
      <nav aria-label={t("skirtukai.kelionesSkirtukai")} className="mt-3 hidden border-b-2 border-neutral-900 md:block">
        <ul className="mx-auto flex max-w-7xl gap-0 px-4">
          {skirtukai.map((s) => {
            const yra = aktyvus(s);
            return (
              <li key={s.kelias} className="-mb-0.5">
                <Link
                  href={bazinis + s.kelias}
                  aria-current={yra ? "page" : undefined}
                  className={`-mr-0.5 flex items-center gap-2 rounded-t-md border-2 border-neutral-900 px-5 py-2.5 ${
                    yra ? "border-b-white bg-white font-bold" : "bg-neutral-100 hover:bg-neutral-200"
                  }`}
                >
                  {s.pavadinimas}
                  <Skaitiklis kiekis={s.kiekis} />
                  {skaitiklioTekstas(s.kiekis)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Telefonas: apatinė juosta */}
      <nav aria-label={t("skirtukai.kelionesSkirtukai")} className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-neutral-900 bg-white md:hidden">
        <ul className="grid grid-cols-5">
          {skirtukai.map((s) => {
            const yra = aktyvus(s);
            return (
              <li key={s.kelias}>
                <Link
                  href={bazinis + s.kelias}
                  aria-current={yra ? "page" : undefined}
                  className={`flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1.5 text-xs ${yra ? "font-bold text-akcentas" : "text-neutral-800"}`}
                >
                  <span className="relative">
                    <s.Ikona aria-hidden="true" className="size-6" strokeWidth={yra ? 2.5 : 2} />
                    <Skaitiklis kiekis={s.kiekis} className="absolute -top-2 -right-3" />
                  </span>
                  {s.trumpas}
                  {skaitiklioTekstas(s.kiekis)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
