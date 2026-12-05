import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { Inter } from "next/font/google";
import { PranesimasIsAdreso } from "@/components/PranesimasIsAdreso";
import { RysioBusena } from "@/components/isdestymas/RysioBusena";
import { TrumpuPranesimuTiekejas } from "@/components/ui/TrumpiPranesimai";
import { t } from "@/lib/i18n";
import "./globals.css";

// Šriftas parsiunčiamas kompiliuojant ir talpinamas kartu su svetaine (naršyklė į „Google“ nesikreipia).
// „latin-ext“ – lietuviškoms raidėms.
const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: { default: t("programa.pavadinimas"), template: `%s · ${t("programa.pavadinimas")}` },
  description: t("programa.aprasymas"),
};

export default function SakniesIsdestymas({ children }: { children: ReactNode }) {
  return (
    <html lang="lt" className={`${inter.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        {/* Klaviatūros naudotojams – peršokti per meniu tiesiai į turinį */}
        <a
          href="#turinys"
          className="sr-only z-50 rounded bg-white px-4 py-2 font-medium focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          {t("programa.pereitiPrieTurinio")}
        </a>
        <TrumpuPranesimuTiekejas>
          {/* Nutrūkus interneto ryšiui – įspėjimas visuose languose (N11.6) */}
          <RysioBusena />
          {children}
          {/* Trumpas pranešimas po nukreipimo (?pranesimas=…), pvz., „Paskyra ištrinta“ */}
          <Suspense fallback={null}>
            <PranesimasIsAdreso />
          </Suspense>
        </TrumpuPranesimuTiekejas>
      </body>
    </html>
  );
}
