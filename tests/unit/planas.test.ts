// Dienų plano grynosios funkcijos (R5.1–R5.3).
import { describe, expect, test } from "vitest";
import { dienomis, dienosStilius, laikoTekstas, perkelti, planoDienuSkaicius, type PlanoIrasas } from "@/lib/planas";
import { arTeisingasLaikas, planoIrasoSchema } from "@/lib/schemos/planas";

const irasas = (id: string, diena: number, eilesNr: number, vieta: string): PlanoIrasas => ({
  id,
  diena,
  eilesNr,
  vieta,
  laikas: null,
  autoriusId: null,
  platuma: null,
  ilguma: null,
});
// Demonstracinis „Kelionės į Romą“ planas (eilės tvarka DB gali būti su tarpais)
const romosPlanas = [
  irasas("c", 1, 5, "Navonos aikštė"),
  irasas("a", 1, 1, "Trevi fontanas"),
  irasas("d", 2, 1, "Panteonas"),
  irasas("b", 1, 2, "Ispaniški laiptai"),
];
const nerinktos = { pradziosData: null, pabaigosData: null };

describe("Dienų skaičius ir grupavimas", () => {
  test("TA27 Romai – 3 dienos: plane 1–2 diena, Vatikano muziejai siūlomi 3 dienai", () => {
    const pasiulymai = [{ tipas: "vieta" as const, busena: "balsuojama" as const, diena: 3 }, { tipas: "vieta" as const, busena: "istrintas" as const, diena: 9 }];
    expect(planoDienuSkaicius(nerinktos, romosPlanas, pasiulymai)).toBe(3);
    expect(planoDienuSkaicius(nerinktos, [], [])).toBe(1);
    expect(planoDienuSkaicius({ pradziosData: "2027-06-10", pabaigosData: "2027-06-17" }, romosPlanas, [])).toBe(8);
  });
  test("TA27 Įrašai sugrupuojami pagal dieną lankymo tvarka, tuščia diena irgi rodoma", () => {
    const dienos = dienomis(romosPlanas, 3);
    expect(dienos.map((d) => [d.diena, d.irasai.map((x) => x.vieta)])).toEqual([
      [1, ["Trevi fontanas", "Ispaniški laiptai", "Navonos aikštė"]],
      [2, ["Panteonas"]],
      [3, []],
    ]);
  });
});

describe("Plano keitimas", () => {
  test("TA28 Perkėlimas sąraše (tempimas ir „Aukštyn“/„Žemyn“)", () => {
    expect(perkelti(["a", "b", "c"], 1, 0)).toEqual(["b", "a", "c"]);
    expect(perkelti(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(perkelti(["a", "b", "c"], 2, 3)).toEqual(["a", "b", "c"]);
  });
  test("TA28 Laikas VV:MM ir diena iš galimų", () => {
    expect(["09:00", "23:59", "00:00"].every(arTeisingasLaikas)).toBe(true);
    expect(["24:00", "9:5", "9:00", "12:60", "abc"].some(arTeisingasLaikas)).toBe(false);
    const schema = planoIrasoSchema(3);
    expect(schema.parse({ diena: "3", laikas: " 10:00 " })).toEqual({ diena: 3, laikas: "10:00" });
    expect(schema.parse({ diena: "1", laikas: "" })).toEqual({ diena: 1, laikas: null });
    expect(schema.safeParse({ diena: "4", laikas: "" }).success).toBe(false);
    expect(schema.safeParse({ diena: "0", laikas: "" }).success).toBe(false);
    expect(schema.safeParse({ diena: "1", laikas: "25:00" }).success).toBe(false);
    expect(laikoTekstas("09:00:00")).toBe("09:00");
    expect(laikoTekstas(null)).toBeNull();
  });
  test("TA27 Skirtingų dienų žymekliai skiriasi (pilnas / tuščiaviduris ir spalva)", () => {
    const stiliai = [1, 2, 3, 4, 5, 6, 7, 8].map((d) => JSON.stringify(dienosStilius(d)));
    expect(new Set(stiliai).size).toBe(8);
    expect(dienosStilius(1).fonas).not.toBe("#ffffff");
    expect(dienosStilius(2).fonas).toBe("#ffffff");
  });
});
