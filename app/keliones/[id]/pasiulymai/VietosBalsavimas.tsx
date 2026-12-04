"use client";

import { Mygtukas } from "@/components/ui/Mygtukas";
import { t } from "@/lib/i18n";
import { balsuoti } from "@/lib/veiksmai/pasiulymai";
import { useVeiksmas } from "@/components/ui/useVeiksmas";

/** „Už“ / „Prieš“ vietos ar veiklos pasiūlymui (R4.4). Balso pakeisti negalima – po balsavimo mygtukų nebėra. */
export function VietosBalsavimas({ kelionesId, pasiulymasId, pavadinimas }: { kelionesId: string; pasiulymasId: string; pavadinimas: string }) {
  const { vykdoma, vykdyti } = useVeiksmas();
  return (
    <div className="grid w-full grid-cols-2 gap-3 sm:w-28 sm:grid-cols-1">
      <Mygtukas
        aria-label={t("pasiulymai.balsuotiUz", { pavadinimas })}
        disabled={vykdoma}
        onClick={() => vykdyti(() => balsuoti(kelionesId, pasiulymasId, "uz"))}
      >
        {t("pasiulymai.uz")}
      </Mygtukas>
      <Mygtukas
        aria-label={t("pasiulymai.balsuotiPries", { pavadinimas })}
        disabled={vykdoma}
        onClick={() => vykdyti(() => balsuoti(kelionesId, pasiulymasId, "pries"))}
      >
        {t("pasiulymai.pries")}
      </Mygtukas>
    </div>
  );
}
