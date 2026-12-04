import Link from "next/link";
import { mygtukoKlases } from "@/components/ui/Mygtukas";
import { t } from "@/lib/i18n";

// Kelionės nėra arba naudotojas nėra aktyvus jos narys (pvz., pašalintas) – TA45.
// Neatskleidžiame, ar tokia kelionė apskritai yra.
export default function KelioneNerasta() {
  return (
    <main id="turinys" className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center gap-4 px-4 py-16">
      <h1 className="text-2xl font-bold">{t("kelionesNerasta.antraste")}</h1>
      <p className="text-neutral-700">{t("kelionesNerasta.tekstas")}</p>
      <Link href="/keliones" className={mygtukoKlases("pagrindinis")}>
        {t("klaidos.griztiIKeliones")}
      </Link>
    </main>
  );
}
