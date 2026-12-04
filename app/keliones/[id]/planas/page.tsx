import { t } from "@/lib/i18n";

// Laikinas langas – bus sukurtas kitame etape (5–8 etapai pagal CLAUDE.md).
export default function Kuriama() {
  return (
    <main id="turinys" className="mx-auto w-full max-w-7xl px-4 pt-6 pb-28 md:pb-10">
      <p className="text-neutral-700">{t("kuriama.tekstas")}</p>
    </main>
  );
}
