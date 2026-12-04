"use client";

import { useMatytaIki } from "@/components/zinutes/useMatytaIki";
import { t } from "@/lib/i18n";
import { naujuSkaicius, type ZinuciuLaikai } from "@/lib/zinutes";

/** Kelionės kortelės eilutė „2 naujos žinutės“ (10 maketas). Skaičius – pagal naršyklės localStorage. */
export function NaujuZinuciuEilute({ kelionesId, zinutes }: { kelionesId: string; zinutes: ZinuciuLaikai }) {
  const n = naujuSkaicius(zinutes, useMatytaIki(kelionesId));
  return n > 0 ? <li>{t("keliones.naujosZinutes", { n })}</li> : null;
}
