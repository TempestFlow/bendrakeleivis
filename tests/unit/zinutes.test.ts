// Pokalbis ir pranešimai: naujų žinučių skaitiklis, žinutės ilgis, el. laiškų turinys (TS24, TS28).
import { describe, expect, test } from "vitest";
import { atsiskaitymoLaiskas, pasiulymoAprasymas, pasiulymoLaiskas, rezultatuLaiskas } from "@/lib/laiskai";
import { zinutesSchema } from "@/lib/schemos/zinute";
import { matytaIki, naujuSkaicius, type ZinuciuLaikai } from "@/lib/zinutes";

const ID = "00000000-0000-4000-8000-000000000001";

// Jono demonstracinis pokalbis: Ona 10:42, Tomas 10:45, Jonas 10:47, Eglė 10:50 (ištrinta), Eglė 10:52
const JONO: ZinuciuLaikai = {
  kitu: ["2026-12-04T08:42:00Z", "2026-12-04T08:45:00Z", "2026-12-04T08:50:00Z", "2026-12-04T08:52:00Z"],
  savoPaskutine: "2026-12-04T08:47:00Z",
  prisijungimas: "2026-11-01T10:00:00Z",
};

describe("Naujų žinučių skaitiklis (taisyklė 18)", () => {
  test("TA42 Be naršyklės įrašo naujomis laikomos žinutės po paskutinės savo žinutės (15 maketas – 2)", () => {
    expect(naujuSkaicius(JONO, null)).toBe(2);
  });

  test("TA42 Naršyklėje įsimintas „matyta iki“ laikas", () => {
    expect(naujuSkaicius(JONO, "2026-12-04T08:52:00Z")).toBe(0);
    expect(naujuSkaicius(JONO, "2026-12-04T08:51:00Z")).toBe(1);
    // Senesnis įrašas nei mano žinutė – galioja mano žinutė (rašiau kitame įrenginyje)
    expect(naujuSkaicius(JONO, "2026-12-04T08:00:00Z")).toBe(2);
  });

  test("TA42 Naujai prisijungusiam senos žinutės nėra naujos; neteisingas įrašas ignoruojamas", () => {
    const naujas = { ...JONO, savoPaskutine: null, prisijungimas: "2026-12-04T08:48:00Z" };
    expect(naujuSkaicius(naujas, null)).toBe(2);
    expect(naujuSkaicius(naujas, "nesamone")).toBe(2);
    expect(matytaIki(null, { savoPaskutine: null, prisijungimas: null })).toBe(0);
  });
});

describe("Žinutės ilgis (R8.1)", () => {
  test("TA38 Tuščios ar per ilgos žinutės išsiųsti negalima", () => {
    const tikrinti = (tekstas: string) => zinutesSchema.safeParse({ id: ID, kelionesId: ID, tekstas });
    expect(tikrinti("").error?.issues[0].message).toBe("Įrašykite žinutės tekstą");
    expect(tikrinti("   \n ").success).toBe(false);
    expect(tikrinti("a".repeat(1001)).error?.issues[0].message).toBe("Žinutė per ilga – daugiausia 1000 simbolių");
    expect(tikrinti("a".repeat(1000)).success).toBe(true);
    // Tarpai kraštuose nukerpami
    expect(tikrinti("  Labas  ").data?.tekstas).toBe("Labas");
  });
});

describe("El. laiškai (P3)", () => {
  test("TA42 Laiškas apie naują pasiūlymą: tema, aprašymas ir nuoroda balsuoti", () => {
    const laiskas = pasiulymoLaiskas({
      kelione: "Kelionė į Romą",
      autorius: "Ona",
      pasiulymas: pasiulymoAprasymas({ tipas: "vieta", reiksme: "Koliziejus", diena: 2 }),
      komentaras: "Bilietus geriau pirkti iš anksto.",
      nuoroda: "http://localhost:3000/keliones/x/pasiulymai",
    });
    expect(laiskas.tema).toBe("Naujas pasiūlymas kelionėje „Kelionė į Romą“");
    expect(laiskas.tekstas).toContain("Ona pasiūlė: Koliziejus (2 diena).");
    expect(laiskas.tekstas).toContain("Komentaras: Bilietus geriau pirkti iš anksto.");
    expect(laiskas.html).toContain('href="http://localhost:3000/keliones/x/pasiulymai"');
    expect(pasiulymoAprasymas({ tipas: "datos", reiksme: "2027-06-10/2027-06-17", diena: null })).toBe("datos – 2027-06-10 – 2027-06-17");
  });

  test("TA48 Laiškuose naudotojų tekstai ekranuojami", () => {
    const laiskas = rezultatuLaiskas({ kelione: '<script>alert(1)</script>', eilutes: ['„<img src=x onerror=alert(1)>“ atmestas'], nuoroda: "http://x" });
    expect(laiskas.html).not.toContain("<script>");
    expect(laiskas.html).not.toContain("<img");
    expect(laiskas.html).toContain("&lt;img src=x onerror=alert(1)&gt;");
  });

  test("TA34 Atsiskaitymo laiškai: gavėjui – patvirtinti, mokėtojui – rezultatas", () => {
    const bendra = { kelione: "Kelionė į Romą", moketojas: "Tomas", gavejas: "Jonas", suma: "142,00 €", nuoroda: "http://x" };
    expect(atsiskaitymoLaiskas({ ...bendra, ivykis: "pazymetas" }).tema).toBe("Tomas pažymėjo, kad grąžino 142,00 €");
    expect(atsiskaitymoLaiskas({ ...bendra, ivykis: "patvirtintas" }).tekstas).toContain("Jonas patvirtino, kad gavo jūsų grąžintus 142,00 €");
    expect(atsiskaitymoLaiskas({ ...bendra, ivykis: "atmestas" }).tema).toBe("Atsiskaitymas atmestas: 142,00 €");
  });
});
