// Išlaidų skaičiavimai (R6.1, verslo taisyklė 14). Grynosios funkcijos – naudojamos ir
// naršyklėje (formoje dalys rodomos iš karto), ir serveryje, ir vienetų testuose.
// Visos sumos skaičiuojamos CENTAIS (sveikaisiais skaičiais), kad neliktų apvalinimo klaidų:
// 0,1 + 0,2 eurais JavaScript'e nėra lygu 0,3, o 10 + 20 centų – visada 30.

/** Didžiausia suma, telpanti į DB tipą numeric(10, 2): 99 999 999,99 €. */
export const DIDZIAUSIA_SUMA_CENTAIS = 9_999_999_999;

/** Išlaida su dalimis, kaip ją naudoja sąsaja ir skolų suvestinė. */
export type Islaida = {
  id: string;
  mokejoId: string;
  ivedeId: string;
  /** Suma centais. */
  centai: number;
  aprasymas: string;
  /** Data MMMM-MM-DD. */
  data: string;
  /** Kiekvieno nario dalis centais. */
  dalys: { naudotojasId: string; centai: number }[];
};

/** Eurai (iš DB – skaičius arba tekstas „12.50“) → centai. */
export function centais(eurais: number | string): number {
  return Math.round(Number(eurais) * 100);
}

/**
 * Suma iš formos teksto → centai. Priima „12,50“, „12.5“, „1 200“, „12,50 €“.
 * Grąžina null, jei tai ne skaičius, daugiau nei 2 skaitmenys po kablelio arba suma per didelė.
 * Neigiamą sumą grąžina neigiamą – patikra „> 0“ daroma formos schemoje.
 */
export function nuskaitytiSuma(tekstas: string): number | null {
  const svarus = tekstas.replace(/[\s €]/g, "").replace(",", ".").replace("−", "-");
  if (!/^-?\d+(\.\d{1,2})?$/.test(svarus)) return null;
  const [sveikoji, trupmena = ""] = svarus.replace("-", "").split(".");
  const rezultatas = Number(sveikoji) * 100 + Number(trupmena.padEnd(2, "0"));
  if (rezultatas > DIDZIAUSIA_SUMA_CENTAIS) return null;
  return svarus.startsWith("-") ? -rezultatas : rezultatas;
}

/** Centai → tekstas formos laukui („100,00“). */
export function sumaLaukui(centai: number): string {
  return (centai / 100).toFixed(2).replace(".", ",");
}

/**
 * Narių sąrašo tvarka (taisyklė 14): narystės prisijungimo data, tada naudotojo id.
 * Ta pati tvarka kaip DB funkcijoje issaugoti_islaida (order by prisijungimo_data, naudotojas_id).
 * Id lyginami paprastai (ne localeCompare), kaip Postgres lygina uuid.
 */
export function nariuTvarka<T extends { naudotojasId: string; prisijungimoData: string }>(nariai: T[]): T[] {
  return [...nariai].sort(
    (a, b) =>
      Date.parse(a.prisijungimoData) - Date.parse(b.prisijungimoData) ||
      (a.naudotojasId < b.naudotojasId ? -1 : a.naudotojasId > b.naudotojasId ? 1 : 0),
  );
}

/**
 * Išlaidos dalijimas LYGIAI (R6.1, TA30).
 * dalis = floor(centai / n); likę centai (centai mod n) po 1 atiduodami pirmiesiems nariams
 * pagal narių sąrašo tvarką. Pvz., 10000 ct / 3 = 3334 + 3333 + 3333.
 * Dalių suma visada lygi išlaidos sumai (N11.5).
 *
 * @param dalyviai narių id, JAU surikiuoti narių sąrašo tvarka (žr. nariuTvarka)
 */
export function padalytiCentais(centai: number, dalyviai: string[]): Map<string, number> {
  const n = dalyviai.length;
  const dalys = new Map<string, number>();
  if (n === 0) return dalys;
  const dalis = Math.floor(centai / n);
  const likutis = centai % n;
  dalyviai.forEach((id, i) => dalys.set(id, dalis + (i < likutis ? 1 : 0)));
  return dalys;
}

/** Ką išlaida reiškia man (14 maketas): „Jūsų dalis“, „Paskolinote“ arba „Nedalyvaujate“. */
export type ManoEfektas = { tipas: "dalis" | "paskolinote" | "nedalyvaujate"; centai: number };

export function manoEfektas(islaida: Islaida, naudotojasId: string): ManoEfektas {
  const manoDalis = islaida.dalys.find((d) => d.naudotojasId === naudotojasId)?.centai ?? 0;
  if (islaida.mokejoId === naudotojasId) {
    // Mokėjau aš: kitiems paskolinau visą sumą, išskyrus savo dalį
    const paskolinau = islaida.centai - manoDalis;
    return paskolinau > 0 ? { tipas: "paskolinote", centai: paskolinau } : { tipas: "dalis", centai: manoDalis };
  }
  return islaida.dalys.some((d) => d.naudotojasId === naudotojasId)
    ? { tipas: "dalis", centai: manoDalis }
    : { tipas: "nedalyvaujate", centai: 0 };
}
