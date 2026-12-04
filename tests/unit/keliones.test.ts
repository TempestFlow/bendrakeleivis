// Kelionių grynosios funkcijos: kvietimo kodas, formų patikra, laiškas, „Reikia jūsų dėmesio“.
import { describe, expect, test } from "vitest";
import {
  datuBalsavimas,
  demesioIrasai,
  skirtukuSkaitikliai,
  variantuBalsai,
  type KelionesEilute,
  type NarioEilute,
  type PasiulymoEilute,
} from "@/lib/demesys";
import { kodasIsTeksto, sukurtiKvietimoKoda } from "@/lib/kvietimoKodas";
import { ekranuotiHtml, kvietimoLaiskas } from "@/lib/laiskai";
import { laukuKlaidos } from "@/lib/schemos/paskyra";
import { naujosKelionesSchema, rezervacijosSchema } from "@/lib/schemos/kelione";

describe("Kvietimo kodas", () => {
  test("TA13 1000 kvietimo kodų – po 16 simbolių [A-Za-z0-9] ir nesikartoja", () => {
    const kodai = Array.from({ length: 1000 }, sukurtiKvietimoKoda);
    for (const kodas of kodai) expect(kodas).toMatch(/^[A-Za-z0-9]{16}$/);
    expect(new Set(kodai).size).toBe(1000);
  });

  test("TA13 Kodas atpažįstamas ir iš visos kvietimo nuorodos", () => {
    expect(kodasIsTeksto(" 7fQ2mX9pLs4dR8vT ")).toBe("7fQ2mX9pLs4dR8vT");
    expect(kodasIsTeksto("https://bendrakeleivis.lt/k/7fQ2mX9pLs4dR8vT/")).toBe("7fQ2mX9pLs4dR8vT");
    expect(kodasIsTeksto("7fQ2mX9pLs4dR8v")).toBeNull();
    expect(kodasIsTeksto("https://kitas.lt/7fQ2mX9pLs4dR8vT")).toBeNull();
    expect(kodasIsTeksto("7fQ2mX9pLs4dR8v!")).toBeNull();
  });
});

describe("Naujos kelionės forma", () => {
  test("TA8 Kryptis ir datos nebūtinos", () => {
    const r = naujosKelionesSchema.safeParse({ pavadinimas: " Savaitgalis Taline ", kryptis: "", pradzia: "", pabaiga: "" });
    expect(r.data).toEqual({ pavadinimas: "Savaitgalis Taline", kryptis: null, pradzia: null, pabaiga: null });
  });

  test("TA9 Pabaiga ankstesnė už pradžią – klaida prie pabaigos datos", () => {
    const r = naujosKelionesSchema.safeParse({ pavadinimas: "Roma", kryptis: "", pradzia: "2027-06-10", pabaiga: "2027-06-05" });
    expect(laukuKlaidos(r.error!)).toEqual({ pabaiga: "Pabaigos data negali būti ankstesnė už pradžios datą" });
  });

  test("TA9 Viena data, neegzistuojanti data ir tuščias pavadinimas atmetami", () => {
    expect(laukuKlaidos(naujosKelionesSchema.safeParse({ pavadinimas: "A", kryptis: "", pradzia: "2027-06-10", pabaiga: "" }).error!)).toEqual({
      pabaiga: "Nurodykite ir pabaigos datą arba palikite abi tuščias",
    });
    expect(laukuKlaidos(naujosKelionesSchema.safeParse({ pavadinimas: " ", kryptis: "", pradzia: "2027-02-30", pabaiga: "2027-03-01" }).error!)).toEqual({
      pavadinimas: "Įveskite kelionės pavadinimą",
      pradzia: "Įveskite datą formatu MMMM-MM-DD",
    });
  });
});

describe("Rezervacijos nuoroda ir kvietimo laiškas", () => {
  test("TA44 Priimamos tik http(s) nuorodos", () => {
    expect(rezervacijosSchema.safeParse({ pavadinimas: "Draudimas", nuoroda: "https://draudimas.lt/polisas?id=5" }).success).toBe(true);
    expect(rezervacijosSchema.safeParse({ pavadinimas: "Draudimas", nuoroda: "http://booking.com" }).success).toBe(true);
    for (const bloga of ["javascript:alert(1)", "booking.com", "ftp://failai.lt/a", "https://"]) {
      const r = rezervacijosSchema.safeParse({ pavadinimas: "X", nuoroda: bloga });
      expect(laukuKlaidos(r.error!), bloga).toEqual({ nuoroda: "Įklijuokite visą nuorodą, prasidedančią https://" });
    }
  });

  test("TA48 Kvietimo laiške kelionės pavadinimas ir vardas ekranuojami", () => {
    const laiskas = kvietimoLaiskas({
      organizatorius: "Jonas <b>",
      pavadinimas: '<script>alert("x")</script>',
      nuoroda: "https://bendrakeleivis.lt/k/7fQ2mX9pLs4dR8vT",
      galiojaIki: "2026-12-11T10:00:00Z",
    });
    expect(laiskas.html).not.toContain("<script>");
    expect(laiskas.html).toContain("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
    expect(laiskas.html).toContain('href="https://bendrakeleivis.lt/k/7fQ2mX9pLs4dR8vT"');
    expect(laiskas.tema).toBe('Jonas <b> kviečia jus į kelionę „<script>alert("x")</script>“');
    expect(laiskas.tekstas).toContain("Kvietimas galioja iki 2026-12-11.");
    expect(ekranuotiHtml(`&'`)).toBe("&amp;&#39;");
  });
});

// Romos kelionė kaip demonstraciniuose duomenyse (supaprastinta)
const J = "jonas", O = "ona", T = "tomas", E = "egle";
const roma: KelionesEilute = {
  id: "roma",
  pavadinimas: "Kelionė į Romą",
  organizatoriusId: J,
  kryptis: "Roma",
  pradziosData: null,
  pabaigosData: null,
  busena: "planuojama",
  uzbaigimoData: null,
};
const narys = (id: string, vardas: string, data: string, kita: Partial<NarioEilute> = {}): NarioEilute => ({
  naudotojasId: id,
  vardas,
  role: id === J ? "organizatorius" : "dalyvis",
  narystesBusena: "aktyvi",
  paskyrosBusena: "aktyvi",
  prisijungimoData: data,
  ...kita,
});
const nariai = [narys(J, "Jonas", "2026-11-01"), narys(O, "Ona", "2026-11-02"), narys(T, "Tomas", "2026-11-03"), narys(E, "Eglė", "2026-11-04")];
const pasiulymas = (id: string, tipas: PasiulymoEilute["tipas"], reiksme: string, busena: PasiulymoEilute["busena"], uz: string[], pries: string[] = [], autorius = O): PasiulymoEilute => ({
  id,
  tipas,
  reiksme,
  busena,
  autoriusId: autorius,
  sukurta: `2026-11-2${id.length}`,
  komentaras: null,
  diena: tipas === "vieta" ? 1 : null,
  platuma: null,
  ilguma: null,
  balsai: [...uz.map((n) => ({ naudotojasId: n, reiksme: "uz" as const })), ...pries.map((n) => ({ naudotojasId: n, reiksme: "pries" as const }))],
});
const pasiulymai = [
  pasiulymas("roma", "kryptis", "Roma", "priimtas", [J, O, T]),
  pasiulymas("barselona", "kryptis", "Barselona", "atmestas", [E]),
  pasiulymas("birzelis", "datos", "2027-06-10/2027-06-17", "balsuojama", [O, T]),
  pasiulymas("liepa", "datos", "2027-07-01/2027-07-08", "balsuojama", [E]),
  pasiulymas("koliziejus", "vieta", "Koliziejus", "balsuojama", [O, T]),
  pasiulymas("vatikanas", "vieta", "Vatikano muziejai", "balsuojama", [J], [T], J),
];
const atsiskaitymai = [{ id: "a1", moketojasId: T, gavejasId: J, suma: 142, busena: "laukia" as const }];

describe("Reikia jūsų dėmesio", () => {
  test("TA42 Jonui: datų balsavimas (3 iš 4), Koliziejus ir Tomo grąžinimas – kaip 11 makete", () => {
    const irasai = demesioIrasai({ kelione: roma, nariai, pasiulymai, atsiskaitymai, naudotojasId: J });
    expect(irasai).toEqual([
      { tipas: "apklausa", apklausa: "datos", balsavo: 3, is: 4 },
      { tipas: "vieta", pasiulymasId: "koliziejus", pavadinimas: "Koliziejus", autorius: "Ona" },
      { tipas: "atsiskaitymas", atsiskaitymasId: "a1", moketojas: "Tomas", suma: 142 },
    ]);
    expect(skirtukuSkaitikliai(irasai)).toEqual({ pasiulymai: 2, islaidos: 1 });
    expect(datuBalsavimas(roma, nariai, pasiulymai)).toEqual({ balsavo: 3, is: 4 });
  });

  test("TA42 Tomas jau balsavo visur (ir „prieš“ Vatikaną) – jo dėmesio nereikia", () => {
    expect(demesioIrasai({ kelione: roma, nariai, pasiulymai, atsiskaitymai, naudotojasId: T })).toEqual([]);
  });

  test("TA25 Balsavus visiems ir esant lygiosioms organizatoriui rodoma „pasirinkite“", () => {
    const lygios = [
      ...pasiulymai.filter((p) => p.tipas !== "datos"),
      pasiulymas("birzelis", "datos", "2027-06-10/2027-06-17", "balsuojama", [O, T]),
      pasiulymas("liepa", "datos", "2027-07-01/2027-07-08", "balsuojama", [E, J]),
    ];
    expect(demesioIrasai({ kelione: roma, nariai, pasiulymai: lygios, atsiskaitymai: [], naudotojasId: J })).toContainEqual({
      tipas: "lygiosios",
      apklausa: "datos",
    });
    expect(demesioIrasai({ kelione: roma, nariai, pasiulymai: lygios, atsiskaitymai: [], naudotojasId: O })).not.toContainEqual(
      expect.objectContaining({ tipas: "lygiosios" }),
    );
  });

  test("TA42 Užblokuoto ir pašalinto nario balso nelaukiama; užbaigtoje kelionėje dėmesio nereikia", () => {
    const kiti = [
      ...nariai.slice(0, 3),
      narys(E, "Eglė", "2026-11-04", { paskyrosBusena: "uzblokuota" }),
      narys("petras", "Petras", "2026-11-05", { narystesBusena: "pasalintas" }),
    ];
    expect(datuBalsavimas(roma, kiti, pasiulymai)).toEqual({ balsavo: 2, is: 3 });
    expect(demesioIrasai({ kelione: { ...roma, busena: "uzbaigta" }, nariai, pasiulymai, atsiskaitymai, naudotojasId: J })).toEqual([]);
  });

  test("TA10 „Kas jau nuspręsta“: Roma 3 · Barselona 1", () => {
    expect(variantuBalsai(pasiulymai, "kryptis", false).map((v) => `${v.reiksme} ${v.balsai}`)).toEqual(["Roma 3", "Barselona 1"]);
    expect(variantuBalsai(pasiulymai, "datos", true).map((v) => v.balsai)).toEqual([2, 1]);
  });
});
