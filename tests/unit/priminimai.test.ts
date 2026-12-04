// Priminimas nebalsavusiems po 48 val. (TS29, P4, verslo taisyklė 19).
import { describe, expect, test } from "vitest";
import { priminimuGavejai, priminimuLangas, type PriminimoPasiulymas } from "@/lib/priminimai";

const K = "kelione";
const p = (id: string, tipas: PriminimoPasiulymas["tipas"]): PriminimoPasiulymas => ({ id, kelioneId: K, tipas, reiksme: id, diena: tipas === "vieta" ? 2 : null });
const nariai = ["jonas", "ona", "tomas", "egle"].map((naudotojasId) => ({ kelioneId: K, naudotojasId }));

describe("Priminimų užduotis", () => {
  test("TA43 Langas – prieš 48–49 val., skaičiuojant nuo pilnos valandos", () => {
    const { nuo, iki } = priminimuLangas(new Date("2026-12-04T14:00:07Z"));
    expect(nuo.toISOString()).toBe("2026-12-02T13:00:00.000Z");
    expect(iki.toISOString()).toBe("2026-12-02T14:00:00.000Z");
    // Paleidus 14:59 – tas pats langas, 15:00 – kitas, besiribojantis su ankstesniu (be tarpų ir persidengimų)
    expect(priminimuLangas(new Date("2026-12-04T14:59:59Z")).iki).toEqual(iki);
    expect(priminimuLangas(new Date("2026-12-04T15:00:00Z")).nuo).toEqual(iki);
  });

  test("TA43 Vieta: priminimas tik nebalsavusiems nariams", () => {
    const koliziejus = p("koliziejus", "vieta");
    const balsai = [
      { pasiulymasId: "koliziejus", naudotojasId: "ona" },
      { pasiulymasId: "koliziejus", naudotojasId: "tomas" },
    ];
    const gavejai = priminimuGavejai([koliziejus], [koliziejus], balsai, nariai);
    expect(gavejai.map((g) => g.naudotojasId).sort()).toEqual(["egle", "jonas"]);
    expect(gavejai[0].pasiulymai).toEqual([koliziejus]);
  });

  test("TA43 Kryptis ir datos: balsavęs už bet kurį to tipo variantą priminimo negauna", () => {
    const birzelis = p("birzelis", "datos");
    const liepa = p("liepa", "datos");
    const vatikanas = p("vatikanas", "vieta");
    const balsai = [
      { pasiulymasId: "birzelis", naudotojasId: "ona" },
      { pasiulymasId: "birzelis", naudotojasId: "tomas" },
      { pasiulymasId: "liepa", naudotojasId: "egle" },
      { pasiulymasId: "vatikanas", naudotojasId: "jonas" },
      { pasiulymasId: "vatikanas", naudotojasId: "tomas" },
    ];
    // Lange – tik birželio datos ir Vatikanas; liepos variantas sukurtas vėliau
    const gavejai = priminimuGavejai([birzelis, vatikanas], [birzelis, liepa, vatikanas], balsai, nariai);
    const pagalNari = Object.fromEntries(gavejai.map((g) => [g.naudotojasId, g.pasiulymai.map((x) => x.id)]));
    // Jonas nebalsavo už datas; Ona ir Eglė – už Vatikaną. Vienam nariui – vienas laiškas su visais pasiūlymais
    expect(pagalNari).toEqual({ jonas: ["birzelis"], ona: ["vatikanas"], egle: ["vatikanas"] });
  });

  test("TA43 Visi balsavę – laiškų nėra", () => {
    const vieta = p("v", "vieta");
    const balsai = nariai.map((n) => ({ pasiulymasId: "v", naudotojasId: n.naudotojasId }));
    expect(priminimuGavejai([vieta], [vieta], balsai, nariai)).toEqual([]);
  });
});
