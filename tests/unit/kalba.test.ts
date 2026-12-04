// Kalbos failas (N10.3) ir t() funkcija. TA55 dalis – tekstai lietuviški, daugiskaitos formos teisingos.
import { describe, expect, test } from "vitest";
import { t, type Raktas } from "@/lib/i18n";

describe("Kalbos failas", () => {
  test("TA55 Tekstas randamas pagal raktą ir įstatomi parametrai", () => {
    expect(t("skirtukai.dienuPlanas")).toBe("Dienų planas");
    expect(t("kelione.datosRenkamosBalsavo", { balsavo: 3, is: 4 })).toBe("datos renkamos (balsavo 3 iš 4)");
  });

  test("TA55 Lietuviškos daugiskaitos formos: 1 narys, 4 nariai, 10 narių, 21 narys", () => {
    const formos = [0, 1, 2, 4, 9, 10, 11, 15, 20, 21, 22, 30, 101, 111].map((n) => t("kelione.nariai", { n }));
    expect(formos).toEqual([
      "0 narių",
      "1 narys",
      "2 nariai",
      "4 nariai",
      "9 nariai",
      "10 narių",
      "11 narių",
      "15 narių",
      "20 narių",
      "21 narys",
      "22 nariai",
      "30 narių",
      "101 narys",
      "111 narių",
    ]);
  });

  test("TA55 Nežinomas raktas – aiški klaida, o ne tuščias tekstas", () => {
    expect(() => t("nera.tokio" as Raktas)).toThrow("Kalbos faile nėra rakto");
  });
});
