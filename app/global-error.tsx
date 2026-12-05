"use client";

// Klaida pačiame šakniniame išdėstyme (app/layout.tsx), kai net app/error.tsx negali būti parodytas.
// Be šio failo Next.js rodytų savo angliško teksto puslapį („This page couldn't load“), todėl
// čia – tas pats lietuviškas paaiškinimas be techninių terminų (N1.1, N4.3).
// Šis komponentas pakeičia visą išdėstymą, todėl turi savo <html> ir <body>.
import { useEffect } from "react";
import { Mygtukas } from "@/components/ui/Mygtukas";
import { t } from "@/lib/i18n";
import "./globals.css";

export default function VisuotineKlaida({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="lt">
      <body className="flex min-h-full flex-col">
        <main id="turinys" className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center gap-4 px-4 py-16">
          <h1 className="text-2xl font-bold">{t("klaidos.klaidaAntraste")}</h1>
          <p className="text-neutral-700">{t("klaidos.klaidaTekstas")}</p>
          <Mygtukas variantas="pagrindinis" onClick={reset}>
            {t("klaidos.bandytiDarKarta")}
          </Mygtukas>
        </main>
      </body>
    </html>
  );
}
