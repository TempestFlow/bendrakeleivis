// Balsavimo rezultatas, pasiūlymo forma ir vietų paieška – grynosios funkcijos (R4.1–R4.5).
import { describe, expect, test } from "vitest";
import {
  apklausosRezultatas,
  apklausosVaizdas,
  filtruotiVietas,
  kelionesDienos,
  priminimasDarBus,
  priminimoLaikas,
  vietosBalsai,
  vietosRezultatas,
  vietuFiltruSkaiciai,
} from "@/lib/balsavimas";
import type { KelionesEilute, NarioEilute, PasiulymoEilute } from "@/lib/demesys";
import { laukuKlaidos } from "@/lib/schemos/paskyra";
import { pasiulymoSchema } from "@/lib/schemos/pasiulymas";
import { nominatimVietos, paieskosTekstas } from "@/lib/vietos";

const [J, O, T, E] = ["jonas", "ona", "tomas", "egle"];
const narys = (id: string, vardas: string, data: string): NarioEilute => ({
  naudotojasId: id,
  vardas,
  role: id === J ? "organizatorius" : "dalyvis",
  narystesBusena: "aktyvi",
  paskyrosBusena: "aktyvi",
  prisijungimoData: data,
});
const nariai = [narys(J, "Jonas", "2026-11-01"), narys(O, "Ona", "2026-11-02"), narys(T, "Tomas", "2026-11-03"), narys(E, "Eglė", "2026-11-04")];
const visi = new Set([J, O, T, E]);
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
let n = 0;
const pas = (tipas: PasiulymoEilute["tipas"], reiksme: string, busena: PasiulymoEilute["busena"], uz: string[], pries: string[] = []): PasiulymoEilute => ({
  id: `p${++n}`,
  tipas,
  reiksme,
  busena,
  autoriusId: O,
  sukurta: `2026-11-${String(10 + n).padStart(2, "0")}T10:00:00Z`,
  komentaras: null,
  diena: tipas === "vieta" ? 1 : null,
  platuma: null,
  ilguma: null,
  balsai: [...uz.map((id) => ({ naudotojasId: id, reiksme: "uz" as const })), ...pries.map((id) => ({ naudotojasId: id, reiksme: "pries" as const }))],
});

// Demonstraciniai „Kelionės į Romą“ pasiūlymai (kaip 12 makete)
const demo = [
  pas("kryptis", "Roma", "priimtas", [J, O, T]),
  pas("kryptis", "Barselona", "atmestas", [E]),
  pas("datos", "2027-06-10/2027-06-17", "balsuojama", [O, T]),
  pas("datos", "2027-07-01/2027-07-08", "balsuojama", [E]),
  pas("vieta", "Trevi fontanas", "priimtas", [J, O, T, E]),
  pas("vieta", "Ispaniški laiptai", "priimtas", [J, T, E], [O]),
  pas("vieta", "Navonos aikštė", "priimtas", [J, O, T, E]),
  pas("vieta", "Panteonas", "priimtas", [J, O, T, E]),
  pas("vieta", "Vakarinė ekskursija motoroleriais", "atmestas", [T], [J, O, E]),
  pas("vieta", "Vatikano muziejai", "balsuojama", [J], [T]),
  pas("vieta", "Koliziejus", "balsuojama", [O, T]),
];

describe("Vietos ar veiklos balsavimas", () => {
  test("TA21 3:1 – pasiūlymas priimamas (3 > 2)", () => {
    expect(vietosRezultatas(3, 1, 4)).toBe("priimtas");
  });
  test("TA22 2:2 – pasiūlymas atmetamas (už ne daugiau nei pusė)", () => {
    expect(vietosRezultatas(2, 2, 4)).toBe("atmestas");
    expect(vietosRezultatas(1, 3, 4)).toBe("atmestas");
  });
  test("TA22 Balsavo ne visi – balsavimas tęsiasi", () => {
    expect(vietosRezultatas(3, 0, 4)).toBe("balsuojama");
    expect(vietosRezultatas(0, 0, 0)).toBe("balsuojama");
  });
  test("TA21 Koliziejus: už Ona ir Tomas, nebalsavo Jonas ir Eglė", () => {
    const koliziejus = demo.find((p) => p.reiksme === "Koliziejus")!;
    expect(vietosBalsai(koliziejus, visi)).toEqual({ uz: [O, T], pries: [], nebalsavo: [J, E] });
  });
  test("TA21 Pašalinto nario balsas nebeskaičiuojamas, kol balsuojama", () => {
    const koliziejus = demo.find((p) => p.reiksme === "Koliziejus")!;
    expect(vietosBalsai(koliziejus, new Set([J, O, E])).uz).toEqual([O]);
  });
});

describe("Krypties ir datų apklausa", () => {
  test("TA24 3 už pirmą, 1 už antrą – laimi pirmas", () => {
    expect(apklausosRezultatas([{ id: "a", balsai: 3 }, { id: "b", balsai: 1 }], 4, 4)).toEqual({ busena: "laimetojas", laimetojas: "a" });
  });
  test("TA25 2:2 – lygiosios tarp abiejų variantų", () => {
    expect(apklausosRezultatas([{ id: "a", balsai: 2 }, { id: "b", balsai: 2 }, { id: "c", balsai: 0 }], 4, 4)).toEqual({
      busena: "lygiosios",
      lyderiai: ["a", "b"],
    });
  });
  test("TA24 Balsavo 3 iš 4 – apklausa vyksta", () => {
    expect(apklausosRezultatas([{ id: "a", balsai: 2 }, { id: "b", balsai: 1 }], 3, 4)).toEqual({ busena: "vyksta" });
  });
  test("TA24 Demonstracinės datos Jonui: balsavo 3 iš 4, Jonas dar nebalsavo", () => {
    const v = apklausosVaizdas(roma, "datos", demo, nariai, J);
    expect(v.isrinkta).toBe(false);
    if (v.isrinkta) return;
    expect([v.balsavo, v.is, v.manoBalsas]).toEqual([3, 4, null]);
    expect(v.variantai.map((x) => x.uz.length)).toEqual([2, 1]);
    expect(apklausosVaizdas(roma, "datos", demo, nariai, O)).toMatchObject({ manoBalsas: demo[2].id });
  });
  test("TA18 Kryptis Roma – išrinkta balsuojant (3 iš 4 balsų)", () => {
    expect(apklausosVaizdas(roma, "kryptis", demo, nariai, J)).toEqual({ isrinkta: true, reiksme: "Roma", balsu: { laimejo: 3, is: 4 } });
    expect(apklausosVaizdas(roma, "kryptis", [], nariai, J)).toEqual({ isrinkta: true, reiksme: "Roma", balsu: null });
  });
});

describe("Vietų sąrašas ir priminimas", () => {
  test("TA21 Filtrai Jonui: Visi 7, Laukia mano balso 1, Priimti 4, Atmesti 1", () => {
    expect(vietuFiltruSkaiciai(demo, J, visi)).toEqual({ visi: 7, laukia: 1, priimti: 4, atmesti: 1 });
    expect(filtruotiVietas(demo, "laukia", J, visi).map((p) => p.reiksme)).toEqual(["Koliziejus"]);
    // Ištrintas pasiūlymas nerodomas niekur (TA20)
    const suIstrintu = [...demo, pas("vieta", "Ištrinta", "istrintas", [])];
    expect(vietuFiltruSkaiciai(suIstrintu, J, visi).visi).toBe(7);
  });
  test("TA43 Priminimas nebalsavusiems – po 48 val.", () => {
    expect(priminimoLaikas("2026-12-04T08:40:00Z").toISOString()).toBe("2026-12-06T08:40:00.000Z");
    expect(priminimasDarBus("2026-12-04T08:40:00Z", Date.parse("2026-12-05T00:00:00Z"))).toBe(true);
    expect(priminimasDarBus("2026-12-04T08:40:00Z", Date.parse("2026-12-07T00:00:00Z"))).toBe(false);
  });
  test("TA17 Dienų pasirinkimas: kelionės trukmė arba 14, kol datos neišrinktos", () => {
    expect(kelionesDienos({ pradziosData: "2027-06-10", pabaigosData: "2027-06-17" })).toBe(8);
    expect(kelionesDienos({ pradziosData: null, pabaigosData: null })).toBe(14);
  });
});

describe("Pasiūlymo forma", () => {
  const laukai = { tipas: "vieta", pavadinimas: "", miestas: "", pradzia: "", pabaiga: "", diena: "2", komentaras: "", platuma: "", ilguma: "" };

  test("TA17 Vieta su koordinatėmis ir komentaru", () => {
    const r = pasiulymoSchema.parse({ ...laukai, pavadinimas: " Trastevere ", komentaras: "Vakarienė", platuma: "41.8867", ilguma: "12.4694" });
    expect(r).toEqual({ tipas: "vieta", reiksme: "Trastevere", komentaras: "Vakarienė", diena: 2, platuma: 41.8867, ilguma: 12.4694 });
  });
  test("TA17 Vieta be koordinačių (paieška neveikė) – leidžiama", () => {
    expect(pasiulymoSchema.parse({ ...laukai, pavadinimas: "Vakarienė" })).toMatchObject({ platuma: null, ilguma: null });
  });
  test("TA17 Vietai privalomi pavadinimas ir diena – klaidos prie laukų", () => {
    const r = pasiulymoSchema.safeParse({ ...laukai, diena: "0" });
    expect(r.success).toBe(false);
    if (!r.success) expect(Object.keys(laukuKlaidos(r.error)).sort()).toEqual(["diena", "pavadinimas"]);
  });
  test("TA24 Datos: ISO intervalas, pabaiga ne ankstesnė už pradžią", () => {
    expect(pasiulymoSchema.parse({ ...laukai, tipas: "datos", pradzia: "2027-08-01", pabaiga: "2027-08-05" })).toMatchObject({
      reiksme: "2027-08-01/2027-08-05",
      diena: null,
    });
    const r = pasiulymoSchema.safeParse({ ...laukai, tipas: "datos", pradzia: "2027-08-05", pabaiga: "2027-08-01" });
    expect(r.success).toBe(false);
    if (!r.success) expect(laukuKlaidos(r.error).pabaiga).toBe("Pabaigos data negali būti ankstesnė už pradžios datą");
  });
  test("TA18 Kryptis: miestas privalomas, koordinatės neįrašomos", () => {
    expect(pasiulymoSchema.parse({ ...laukai, tipas: "kryptis", miestas: "Barselona", platuma: "1", ilguma: "2" })).toMatchObject({
      reiksme: "Barselona",
      platuma: null,
      diena: null,
    });
    expect(pasiulymoSchema.safeParse({ ...laukai, tipas: "kryptis" }).success).toBe(false);
  });
});

describe("Vietų paieška", () => {
  test("TA19 Per trumpa ar tuščia užklausa nesiunčiama", () => {
    expect(paieskosTekstas("")).toBeNull();
    expect(paieskosTekstas(" a ")).toBeNull();
    expect(paieskosTekstas("  Trastevere   Roma ")).toBe("Trastevere Roma");
  });
  test("TA19 Nominatim atsakymas paverčiamas, netinkami įrašai praleidžiami", () => {
    const vietos = nominatimVietos([
      { name: "Trastevere", display_name: "Trastevere, Roma, Lazio, Italia", lat: "41.8867", lon: "12.4694" },
      { name: "", display_name: "Stazione Roma Trastevere, Roma", lat: "41.87", lon: "12.46" },
      { display_name: "Be koordinačių" },
      { name: "<b>x</b>", display_name: "Bloga", lat: "200", lon: "0" },
    ]);
    expect(vietos).toEqual([
      { pavadinimas: "Trastevere", adresas: "Trastevere, Roma, Lazio, Italia", platuma: 41.8867, ilguma: 12.4694 },
      { pavadinimas: "Stazione Roma Trastevere", adresas: "Stazione Roma Trastevere, Roma", platuma: 41.87, ilguma: 12.46 },
    ]);
    expect(nominatimVietos({ error: "x" })).toEqual([]);
  });
});
