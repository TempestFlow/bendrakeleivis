"use client";

import { useEffect } from "react";
import { Mygtukas } from "@/components/ui/Mygtukas";
import { t } from "@/lib/i18n";

// Netikėta klaida: naudotojui – trumpas lietuviškas paaiškinimas be techninių terminų (N4.3),
// o techninė informacija – tik žurnale (N9.4).
export default function Klaida({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="turinys" className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center gap-4 px-4 py-16">
      <h1 className="text-2xl font-bold">{t("klaidos.klaidaAntraste")}</h1>
      <p className="text-neutral-700">{t("klaidos.klaidaTekstas")}</p>
      <Mygtukas variantas="pagrindinis" onClick={reset}>
        {t("klaidos.bandytiDarKarta")}
      </Mygtukas>
    </main>
  );
}
