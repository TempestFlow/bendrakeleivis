// Balsavimo rezultatai sąsajai (R4.4, R4.5, verslo taisyklės 10–12).
// Tikrąjį rezultatą nustato duomenų bazės funkcijos (supabase/migrations: perskaiciuoti_pasiulyma,
// perskaiciuoti_apklausa) – čia tos pačios taisyklės parašytos TypeScript, kad langas galėtų
// parodyti būseną („Lygiosios – pasirinkite variantą“, „Balsavo 3 iš 4“) ir kad jas būtų galima
// patikrinti vienetų testais. Visos funkcijos grynosios – be duomenų bazės.
import { arIsrinkta, balsuotojai, type Apklausa, type KelionesEilute, type NarioEilute, type PasiulymoEilute } from "@/lib/demesys";
import { datuIntervalas } from "@/lib/formatai";

// ---------------------------------------------------------------------
// Vieta ar veikla: „už“ arba „prieš“
// ---------------------------------------------------------------------

export type VietosRezultatas = "balsuojama" | "priimtas" | "atmestas";

/**
 * Taisyklė 10: kol balsavo ne visi aktyvūs nariai – balsuojama. Balsavus visiems pasiūlymas
 * priimamas, jei „už“ daugiau nei pusė visų balsų (3:1 – priimtas), kitaip atmetamas (2:2).
 */
export function vietosRezultatas(uz: number, pries: number, balsuotoju: number): VietosRezultatas {
  if (balsuotoju === 0 || uz + pries < balsuotoju) return "balsuojama";
  return uz > (uz + pries) / 2 ? "priimtas" : "atmestas";
}

/**
 * Kas balsavo „už“, „prieš“ ir kas dar nebalsavo (naudotojų id).
 * Kol balsuojama, skaičiuojami tik dabartiniai balsuotojai (kaip ir DB funkcijoje);
 * baigtam balsavimui rodomi visi atiduoti balsai (pvz., „už 1, prieš 3“).
 */
export function vietosBalsai(p: PasiulymoEilute, kasBalsuoja: Set<string>) {
  const galioja = (id: string) => p.busena !== "balsuojama" || kasBalsuoja.has(id);
  const uz = p.balsai.filter((b) => b.reiksme === "uz" && galioja(b.naudotojasId)).map((b) => b.naudotojasId);
  const pries = p.balsai.filter((b) => b.reiksme === "pries" && galioja(b.naudotojasId)).map((b) => b.naudotojasId);
  const balsavo = new Set([...uz, ...pries]);
  const nebalsavo = p.busena === "balsuojama" ? [...kasBalsuoja].filter((id) => !balsavo.has(id)) : [];
  return { uz, pries, nebalsavo };
}

// ---------------------------------------------------------------------
// Kryptis ir datos: kiekvienas narys – už vieną variantą
// ---------------------------------------------------------------------

export type ApklausosRezultatas =
  | { busena: "vyksta" }
  | { busena: "laimetojas"; laimetojas: string }
  | { busena: "lygiosios"; lyderiai: string[] };

/**
 * Taisyklė 11: kol balsavo ne visi – apklausa vyksta. Balsavus visiems vienintelis daugiausia
 * balsų surinkęs variantas laimi; jei tokių keli – lygiosios (sprendžia organizatorius).
 */
export function apklausosRezultatas(
  variantai: { id: string; balsai: number }[],
  balsavo: number,
  balsuotoju: number,
): ApklausosRezultatas {
  if (balsuotoju === 0 || variantai.length === 0 || balsavo < balsuotoju) return { busena: "vyksta" };
  const daugiausia = Math.max(...variantai.map((v) => v.balsai));
  const lyderiai = variantai.filter((v) => v.balsai === daugiausia).map((v) => v.id);
  return lyderiai.length === 1 ? { busena: "laimetojas", laimetojas: lyderiai[0] } : { busena: "lygiosios", lyderiai };
}

export type ApklausosVariantas = {
  id: string;
  reiksme: string;
  autoriusId: string;
  /** Kas balsavo už šį variantą (tik dabartiniai balsuotojai). */
  uz: string[];
};

export type ApklausosVaizdas =
  | {
      isrinkta: true;
      reiksme: string;
      /** null – kryptį ar datas nurodė organizatorius kurdamas kelionę (balsavimo nebuvo). */
      balsu: { laimejo: number; is: number } | null;
    }
  | {
      isrinkta: false;
      variantai: ApklausosVariantas[];
      balsavo: number;
      is: number;
      /** Variantas, už kurį balsavo naudotojas (null – dar nebalsavo). */
      manoBalsas: string | null;
      rezultatas: ApklausosRezultatas;
    };

/** Krypties ar datų apklausos kortelės duomenys. */
export function apklausosVaizdas(
  kelione: KelionesEilute,
  apklausa: Apklausa,
  pasiulymai: PasiulymoEilute[],
  nariai: NarioEilute[],
  naudotojasId: string,
): ApklausosVaizdas {
  const sioTipo = pasiulymai.filter((p) => p.tipas === apklausa && p.busena !== "istrintas");

  if (arIsrinkta(kelione, apklausa)) {
    const reiksme = apklausa === "kryptis" ? kelione.kryptis! : datuIntervalas(kelione.pradziosData!, kelione.pabaigosData!);
    const laimejes = sioTipo.find((p) => p.busena === "priimtas");
    const uz = (p: PasiulymoEilute) => p.balsai.filter((b) => b.reiksme === "uz").length;
    const balsu = laimejes ? { laimejo: uz(laimejes), is: sioTipo.reduce((s, p) => s + uz(p), 0) } : null;
    return { isrinkta: true, reiksme, balsu };
  }

  const kasBalsuoja = balsuotojai(nariai);
  const variantai: ApklausosVariantas[] = sioTipo
    .filter((p) => p.busena === "balsuojama")
    .map((p) => ({
      id: p.id,
      reiksme: p.reiksme,
      autoriusId: p.autoriusId,
      uz: p.balsai.filter((b) => b.reiksme === "uz" && kasBalsuoja.has(b.naudotojasId)).map((b) => b.naudotojasId),
    }));
  const balsavusieji = new Set(variantai.flatMap((v) => v.uz));
  const manoBalsas = variantai.find((v) => v.uz.includes(naudotojasId))?.id ?? null;
  const rezultatas = apklausosRezultatas(
    variantai.map((v) => ({ id: v.id, balsai: v.uz.length })),
    balsavusieji.size,
    kasBalsuoja.size,
  );
  return { isrinkta: false, variantai, balsavo: balsavusieji.size, is: kasBalsuoja.size, manoBalsas, rezultatas };
}

// ---------------------------------------------------------------------
// Pagalbinės
// ---------------------------------------------------------------------

/** Kaip rodyti pasiūlymo reikšmę: datos „2027-06-10/2027-06-17“ → „2027-06-10 – 2027-06-17“. */
export function pasiulymoReiksme(tipas: PasiulymoEilute["tipas"], reiksme: string): string {
  if (tipas !== "datos") return reiksme;
  const [pradzia, pabaiga] = reiksme.split("/");
  return datuIntervalas(pradzia, pabaiga);
}

/** Priminimas nebalsavusiems siunčiamas praėjus 48 val. nuo pasiūlymo pateikimo (P4, taisyklė 19). */
export function priminimoLaikas(sukurta: string): Date {
  return new Date(Date.parse(sukurta) + 48 * 60 * 60 * 1000);
}

/** Ar priminimas dar tik bus išsiųstas (rodoma kortelėje „Priminimas nebalsavusiems – …“). */
export function priminimasDarBus(sukurta: string, dabar: number = Date.now()): boolean {
  return priminimoLaikas(sukurta).getTime() > dabar;
}

/** Kiek dienų galima pasirinkti vietos pasiūlymui: kelionės trukmė, kol datos neišrinktos – 14. */
export function kelionesDienos(kelione: Pick<KelionesEilute, "pradziosData" | "pabaigosData">): number {
  if (!kelione.pradziosData || !kelione.pabaigosData) return 14;
  const dienos = (Date.parse(kelione.pabaigosData) - Date.parse(kelione.pradziosData)) / 86_400_000 + 1;
  return Math.min(Math.max(Math.round(dienos), 1), 60);
}

export const VIETU_FILTRAI = ["visi", "laukia", "priimti", "atmesti"] as const;
export type VietuFiltras = (typeof VIETU_FILTRAI)[number];

/** Ar naudotojas dar turi balsuoti už šią vietą. */
function laukiaMano(p: PasiulymoEilute, naudotojasId: string, kasBalsuoja: Set<string>) {
  return p.busena === "balsuojama" && kasBalsuoja.has(naudotojasId) && !p.balsai.some((b) => b.naudotojasId === naudotojasId);
}

/** Vietų ir veiklų sąrašas pagal filtrą (be ištrintų), seniausi pirmi. */
export function filtruotiVietas(
  pasiulymai: PasiulymoEilute[],
  filtras: VietuFiltras,
  naudotojasId: string,
  kasBalsuoja: Set<string>,
): PasiulymoEilute[] {
  return pasiulymai
    .filter((p) => p.tipas === "vieta" && p.busena !== "istrintas")
    .filter((p) => {
      switch (filtras) {
        case "visi":
          return true;
        case "laukia":
          return laukiaMano(p, naudotojasId, kasBalsuoja);
        case "priimti":
          return p.busena === "priimtas";
        case "atmesti":
          return p.busena === "atmestas";
      }
    })
    // Naujausi pasiūlymai viršuje (12 maketas: Koliziejus, tada Vatikano muziejai)
    .sort((a, b) => b.sukurta.localeCompare(a.sukurta));
}

/** Filtrų skaičiai: „Visi (7) · Laukia mano balso (1) · Priimti (4) · Atmesti (1)“. */
export function vietuFiltruSkaiciai(pasiulymai: PasiulymoEilute[], naudotojasId: string, kasBalsuoja: Set<string>) {
  return Object.fromEntries(
    VIETU_FILTRAI.map((f) => [f, filtruotiVietas(pasiulymai, f, naudotojasId, kasBalsuoja).length]),
  ) as Record<VietuFiltras, number>;
}
