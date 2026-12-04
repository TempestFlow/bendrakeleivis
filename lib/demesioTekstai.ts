// „Reikia jūsų dėmesio“ įrašų tekstai ir nuorodos (tie patys rodomi ir varpelyje).
import type { DemesioIrasas } from "@/lib/demesys";
import { suma } from "@/lib/formatai";
import { t } from "@/lib/i18n";

export type DemesioTekstai = {
  antraste: string;
  paaiskinimas: string;
  mygtukas: string;
  nuoroda: string;
};

export function demesioTekstai(irasas: DemesioIrasas, kelionesId: string): DemesioTekstai {
  const kelione = `/keliones/${kelionesId}`;
  switch (irasas.tipas) {
    case "apklausa":
      return {
        antraste: irasas.apklausa === "kryptis" ? t("apzvalga.kryptiesBalsavimas") : t("apzvalga.datuBalsavimas"),
        paaiskinimas: t("apzvalga.balsavoLaukiama", { balsavo: irasas.balsavo, is: irasas.is }),
        mygtukas: t("apzvalga.balsuoti"),
        nuoroda: `${kelione}/pasiulymai#apklausa-${irasas.apklausa}`,
      };
    case "lygiosios":
      return {
        antraste: irasas.apklausa === "kryptis" ? t("apzvalga.kryptiesLygiosios") : t("apzvalga.datuLygiosios"),
        paaiskinimas: t("apzvalga.lygiosiosPaaiskinimas"),
        mygtukas: t("apzvalga.pasirinkti"),
        nuoroda: `${kelione}/pasiulymai#apklausa-${irasas.apklausa}`,
      };
    case "vieta":
      return {
        antraste: t("apzvalga.vietosPasiulymas", { pavadinimas: irasas.pavadinimas }),
        paaiskinimas: t("apzvalga.siuloNebalsavote", { autorius: irasas.autorius }),
        mygtukas: t("apzvalga.balsuoti"),
        nuoroda: `${kelione}/pasiulymai#p-${irasas.pasiulymasId}`,
      };
    case "atsiskaitymas":
      return {
        antraste: t("apzvalga.pazymejoGrazino", { moketojas: irasas.moketojas, suma: suma(irasas.suma) }),
        paaiskinimas: t("apzvalga.patvirtinkite"),
        mygtukas: t("apzvalga.perziureti"),
        nuoroda: `${kelione}/islaidos`,
      };
  }
}

/** Unikalus įrašo raktas (React sąrašams ir varpeliui). */
export function demesioRaktas(irasas: DemesioIrasas): string {
  switch (irasas.tipas) {
    case "apklausa":
    case "lygiosios":
      return `${irasas.tipas}-${irasas.apklausa}`;
    case "vieta":
      return `vieta-${irasas.pasiulymasId}`;
    case "atsiskaitymas":
      return `atsiskaitymas-${irasas.atsiskaitymasId}`;
  }
}
