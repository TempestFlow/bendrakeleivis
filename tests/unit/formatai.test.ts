// TA55 „Kalba ir formatai“ yra rankinis atvejis (peržiūrimi visi langai), o čia automatiškai
// patikrinama jo dalis – datų, laiko ir sumų formatai bei lietuviškas rikiavimas (N1.3, N1.4).
import { describe, expect, test } from "vitest";
import {
  data,
  dataIrLaikas,
  datuIntervalas,
  inicialas,
  laikas,
  palygintiLietuviskai,
  suma,
  sumaCentais,
  sumaSuZenklu,
} from "@/lib/formatai";

// Intl lietuviškai tarp sumos ir € deda nedalomą tarpą (U+00A0), o minusą rašo „−“ (U+2212).
const NBSP = " ";

describe("Sumos", () => {
  test("TA55 Suma eurais su dviem skaitmenimis po kablelio: 12,50 €", () => {
    expect(suma(12.5)).toBe(`12,50${NBSP}€`);
    expect(suma("240")).toBe(`240,00${NBSP}€`);
    expect(sumaCentais(3334)).toBe(`33,34${NBSP}€`);
  });

  test("TA55 Neigiama suma rodoma su „−“, o nulis – be ženklo", () => {
    expect(suma(-26)).toBe(`−26,00${NBSP}€`);
    expect(suma(-0)).toBe(`0,00${NBSP}€`);
    expect(suma(-0.001)).toBe(`0,00${NBSP}€`);
  });

  test("TA55 Balansas su ženklu: +142,00 €, −178,00 €, 0,00 €", () => {
    expect(sumaSuZenklu(142)).toBe(`+142,00${NBSP}€`);
    expect(sumaSuZenklu(-178)).toBe(`−178,00${NBSP}€`);
    expect(sumaSuZenklu(0)).toBe(`0,00${NBSP}€`);
  });

  test("TA55 Tūkstančiai atskiriami tarpu: 1 248,00 €", () => {
    expect(suma(1248)).toBe(`1${NBSP}248,00${NBSP}€`);
  });
});

describe("Datos ir laikas", () => {
  test("TA55 Data rodoma MMMM-MM-DD formatu", () => {
    expect(data("2027-06-10")).toBe("2027-06-10");
    expect(datuIntervalas("2027-06-10", "2027-06-17")).toBe("2027-06-10 – 2027-06-17");
  });

  test("TA55 Laikas 24 val. formatu Lietuvos laiku (žiemą UTC+2, vasarą UTC+3)", () => {
    expect(laikas("2026-12-04T08:40:00Z")).toBe("10:40");
    expect(laikas("2027-06-10T11:30:00Z")).toBe("14:30");
    expect(laikas("09:00:00")).toBe("09:00");
    expect(dataIrLaikas("2026-12-04T08:40:00Z")).toBe("2026-12-04 10:40");
  });

  test("TA55 Data nepasislenka per vidurnaktį dėl laiko zonos", () => {
    // 22:30 UTC Lietuvoje jau kita diena
    expect(data("2026-11-14T22:30:00Z")).toBe("2026-11-15");
  });
});

describe("Lietuvių kalba", () => {
  test("TA55 Sąrašai rikiuojami pagal lietuvių abėcėlę (N1.3)", () => {
    const vardai = ["Žilvinas", "Zita", "Agnė", "Šarūnas", "Ąžuolas", "Čiurlionis", "Cecilija", "Jonas", "Ignas", "Yla"];
    expect([...vardai].sort(palygintiLietuviskai)).toEqual([
      "Agnė",
      "Ąžuolas",
      "Cecilija",
      "Čiurlionis",
      "Ignas",
      "Yla",
      "Jonas",
      "Šarūnas",
      "Zita",
      "Žilvinas",
    ]);
  });

  test("TA55 Inicialas – pirmoji vardo raidė, ir lietuviška", () => {
    expect(inicialas("Eglė")).toBe("E");
    expect(inicialas("šarūnas")).toBe("Š");
    expect(inicialas("  ")).toBe("?");
  });
});
