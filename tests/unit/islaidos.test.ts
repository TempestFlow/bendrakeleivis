// Išlaidų dalijimas, balansai, pervedimai ir atsiskaitymų riba (TS19–TS22, TS34).
import { describe, expect, test } from "vitest";
import { manoEfektas, nariuTvarka, nuskaitytiSuma, padalytiCentais, sumaLaukui, type Islaida } from "@/lib/islaidos";
import { islaidosSchema } from "@/lib/schemos/islaida";
import { balansaiCentais, likoPazymeti, manoSuvestine, pervedimai, type Atsiskaitymas } from "@/lib/skolos";

// Demonstraciniai „Kelionės į Romą“ duomenys (CLAUDE.md): nariai narių sąrašo tvarka
const J = "jonas", O = "ona", T = "tomas", E = "egle";
const TVARKA = [J, O, T, E];

function islaida(id: string, mokejo: string, centai: number, dalyviai: string[]): Islaida {
  const dalys = padalytiCentais(centai, dalyviai);
  return {
    id,
    mokejoId: mokejo,
    ivedeId: mokejo,
    centai,
    aprasymas: id,
    data: "2026-11-10",
    dalys: [...dalys].map(([naudotojasId, c]) => ({ naudotojasId, centai: c })),
  };
}

const ROMA: Islaida[] = [
  islaida("Apgyvendinimas", J, 32000, TVARKA),
  islaida("Skrydžio bilietai", O, 24000, [J, O, T]),
  islaida("Bilietai į Koliziejų", E, 7200, TVARKA),
];
const TOMO_LAUKIANTIS: Atsiskaitymas = { id: "a1", moketojasId: T, gavejasId: J, centai: 14200, busena: "laukia", data: "2026-12-03" };

describe("Išlaidos dalijimas (R6.1)", () => {
  test("TA30 Apvalinimas iki cento: 100,00 € / 3 = 33,34 + 33,33 + 33,33", () => {
    const dalys = padalytiCentais(10000, [J, O, E]);
    expect([...dalys]).toEqual([
      [J, 3334],
      [O, 3333],
      [E, 3333],
    ]);
    // Likęs centas – PIRMAJAM narių sąrašo tvarka
    expect(padalytiCentais(10001, [J, O, E]).get(O)).toBe(3334);
  });

  test("TA30 Dalių suma visada lygi išlaidos sumai (N11.5)", () => {
    let seklos = 7;
    const atsitiktinis = (n: number) => (seklos = (seklos * 1103515245 + 12345) % 2147483648) % n;
    for (let i = 0; i < 1000; i++) {
      const centai = 1 + atsitiktinis(1_000_000);
      const dalyviai = Array.from({ length: 1 + atsitiktinis(30) }, (_, k) => `n${k}`);
      const dalys = [...padalytiCentais(centai, dalyviai).values()];
      expect(dalys.reduce((s, x) => s + x, 0)).toBe(centai);
      expect(Math.max(...dalys) - Math.min(...dalys)).toBeLessThanOrEqual(1);
    }
  });

  test("TA30 Narių sąrašo tvarka – prisijungimo data, tada id", () => {
    const nariai = [
      { naudotojasId: "b", prisijungimoData: "2026-11-02T10:00:00+00:00" },
      { naudotojasId: "c", prisijungimoData: "2026-11-01T10:00:00+00:00" },
      { naudotojasId: "a", prisijungimoData: "2026-11-02T10:00:00+00:00" },
    ];
    expect(nariuTvarka(nariai).map((n) => n.naudotojasId)).toEqual(["c", "a", "b"]);
  });

  test("TA31 Suma iš formos: kablelis, taškas, ne daugiau 2 skaitmenų po kablelio", () => {
    expect(nuskaitytiSuma("12,50")).toBe(1250);
    expect(nuskaitytiSuma("12.5")).toBe(1250);
    expect(nuskaitytiSuma("1 200 €")).toBe(120000);
    expect(nuskaitytiSuma("0")).toBe(0);
    expect(nuskaitytiSuma("-5")).toBe(-500);
    expect(nuskaitytiSuma("12,345")).toBeNull();
    expect(nuskaitytiSuma("dvylika")).toBeNull();
    expect(nuskaitytiSuma("")).toBeNull();
    expect(sumaLaukui(10000)).toBe("100,00");
  });

  test("TA31 Formos patikra: suma turi būti didesnė už 0", () => {
    const laukai = {
      id: "00000000-0000-4000-8000-000000000001",
      aprasymas: "Vakarienė",
      data: "2026-12-04",
      mokejoId: "00000000-0000-4000-8000-000000000001",
      dalyviai: ["00000000-0000-4000-8000-000000000001"],
    };
    for (const suma of ["0", "-5", ""]) {
      const r = islaidosSchema.safeParse({ ...laukai, suma });
      expect(r.success).toBe(false);
      expect(r.error!.issues[0]).toMatchObject({ path: ["suma"], message: "Įveskite sumą, didesnę už 0" });
    }
    expect(islaidosSchema.safeParse({ ...laukai, suma: "72,00" }).data?.suma).toBe(7200);
    const beNariu = islaidosSchema.safeParse({ ...laukai, suma: "10", dalyviai: [] });
    expect(beNariu.error!.issues[0].message).toBe("Pasirinkite bent vieną narį");
  });

  test("TA29 „Jūsų dalis“, „Paskolinote“, „Nedalyvaujate“ (14 maketas)", () => {
    expect(manoEfektas(ROMA[0], J)).toEqual({ tipas: "paskolinote", centai: 24000 });
    expect(manoEfektas(ROMA[2], J)).toEqual({ tipas: "dalis", centai: 1800 });
    expect(manoEfektas(ROMA[1], E)).toEqual({ tipas: "nedalyvaujate", centai: 0 });
  });
});

describe("Skolų suvestinė (R6.3)", () => {
  test("TA33 Demonstracinių duomenų balansai ir pervedimai", () => {
    const balansai = balansaiCentais(TVARKA, ROMA, [TOMO_LAUKIANTIS]);
    // Laukiantis atsiskaitymas balansų nekeičia
    expect(Object.fromEntries(balansai)).toEqual({ [J]: 14200, [O]: 6200, [T]: -17800, [E]: -2600 });
    expect([...balansai.values()].reduce((s, x) => s + x, 0)).toBe(0);

    expect(pervedimai(balansai, TVARKA)).toEqual([
      { isId: T, kamId: J, centai: 14200 },
      { isId: T, kamId: O, centai: 3600 },
      { isId: E, kamId: O, centai: 2600 },
    ]);

    // Jono plytelės (14 maketas): 632,00 · 320,00 · 178,00 · 142,00
    expect(manoSuvestine(J, ROMA, balansai)).toEqual({ visos: 63200, sumokejau: 32000, manoDalis: 17800, balansas: 14200 });
    // Eglės (17 maketas b): jūsų dalis 98,00, turite grąžinti 26,00
    expect(manoSuvestine(E, ROMA, balansai)).toMatchObject({ manoDalis: 9800, balansas: -2600 });
  });

  test("TA35 Patvirtintas atsiskaitymas keičia balansus: Tomas −36,00, Jonas 0,00", () => {
    const balansai = balansaiCentais(TVARKA, ROMA, [{ ...TOMO_LAUKIANTIS, busena: "patvirtintas" }]);
    expect(balansai.get(T)).toBe(-3600);
    expect(balansai.get(J)).toBe(0);
    expect(pervedimai(balansai, TVARKA)).toEqual([
      { isId: T, kamId: O, centai: 3600 },
      { isId: E, kamId: O, centai: 2600 },
    ]);
  });

  test("TA36 Atmestas atsiskaitymas skolos nekeičia", () => {
    const balansai = balansaiCentais(TVARKA, ROMA, [{ ...TOMO_LAUKIANTIS, busena: "atmestas" }]);
    expect(balansai.get(T)).toBe(-17800);
  });

  test("TA33 Lygios sumos – pirmesnis narių sąrašo tvarka", () => {
    const balansai = new Map([
      ["a", 500],
      ["b", 500],
      ["c", -500],
      ["d", -500],
    ]);
    expect(pervedimai(balansai, ["d", "c", "b", "a"])).toEqual([
      { isId: "d", kamId: "b", centai: 500 },
      { isId: "c", kamId: "a", centai: 500 },
    ]);
    expect(pervedimai(new Map([["a", 0]]), ["a"])).toEqual([]);
  });

  test("TA34 Dalinis grąžinimas: Eglė pažymėjo 10,00 €, liko 16,00 €", () => {
    const pervedimas = { isId: E, kamId: O, centai: 2600 };
    const pazymeta: Atsiskaitymas = { id: "a2", moketojasId: E, gavejasId: O, centai: 1000, busena: "laukia", data: "2026-12-04" };
    expect(likoPazymeti(pervedimas, [])).toBe(2600);
    expect(likoPazymeti(pervedimas, [pazymeta, TOMO_LAUKIANTIS])).toBe(1600);
    // Atmesti ir patvirtinti neskaičiuojami kaip laukiantys
    expect(likoPazymeti(pervedimas, [{ ...pazymeta, busena: "atmestas" }])).toBe(2600);
    expect(likoPazymeti({ isId: T, kamId: J, centai: 14200 }, [TOMO_LAUKIANTIS])).toBe(0);
    expect(likoPazymeti(undefined, [])).toBe(0);
  });

  test("TA50 Suvestinės greitis: 30 narių, 500 išlaidų – greičiau nei per 1 s", () => {
    const nariai = Array.from({ length: 30 }, (_, i) => `narys-${String(i).padStart(2, "0")}`);
    const islaidos = Array.from({ length: 500 }, (_, i) =>
      islaida(`i${i}`, nariai[i % 30], 1000 + ((i * 7919) % 50000), nariai.filter((_, k) => (k + i) % 3 !== 0)),
    );
    const atsiskaitymai: Atsiskaitymas[] = Array.from({ length: 100 }, (_, i) => ({
      id: `a${i}`,
      moketojasId: nariai[i % 30],
      gavejasId: nariai[(i + 1) % 30],
      centai: 500,
      busena: i % 2 ? "patvirtintas" : "laukia",
      data: "2026-12-04",
    }));

    const pradzia = performance.now();
    const balansai = balansaiCentais(nariai, islaidos, atsiskaitymai);
    const siulomi = pervedimai(balansai, nariai);
    const trukme = performance.now() - pradzia;

    expect(trukme).toBeLessThan(1000);
    expect([...balansai.values()].reduce((s, x) => s + x, 0)).toBe(0);
    // Po visų pervedimų visų balansai tampa 0
    const po = new Map(balansai);
    for (const p of siulomi) {
      po.set(p.isId, po.get(p.isId)! + p.centai);
      po.set(p.kamId, po.get(p.kamId)! - p.centai);
    }
    expect([...po.values()].every((b) => b === 0)).toBe(true);
    expect(siulomi.length).toBeLessThan(30);
  });
});
