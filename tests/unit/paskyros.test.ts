// Paskyrų grynosios funkcijos: užraktas (N12.5), formų patikra (R1.1), paieška (N12.6), klaidų tekstai.
import { describe, expect, test } from "vitest";
import { authKlaida, dbKlaida } from "@/lib/klaidos";
import { saugusKelias } from "@/lib/nukreipimas";
import { ilikeSablonas } from "@/lib/paieska";
import { laukuKlaidos, naujoSlaptazodzioSchema, registracijosSchema } from "@/lib/schemos/paskyra";
import { z } from "@/lib/schemos/zod";
import { likoMinuciu, poNesekmingoBandymo, reikiaIsvalyti, uzraktoTrukme, type UzraktoBusena } from "@/lib/uzraktas";

describe("Prisijungimo užraktas", () => {
  const dabar = new Date("2026-12-04T10:00:00Z");

  test("TA47 Penktas nesėkmingas bandymas iš eilės užrakina 15 min.", () => {
    let busena: UzraktoBusena = {};
    for (let i = 1; i <= 4; i++) {
      const r = poNesekmingoBandymo(busena, dabar, 15);
      expect(r.uzrakinta).toBe(false);
      expect(r.busena.nesekmingi_bandymai).toBe(i);
      busena = r.busena;
    }
    const penktas = poNesekmingoBandymo(busena, dabar, 15);
    expect(penktas.uzrakinta).toBe(true);
    expect(penktas.busena).toEqual({ nesekmingi_bandymai: 0, uzrakinta_iki: "2026-12-04T10:15:00.000Z" });
  });

  test("TA47 Užrakto laikas skaičiuojamas minutėmis ir pasibaigia", () => {
    const busena = { uzrakinta_iki: "2026-12-04T10:15:00.000Z" };
    expect(likoMinuciu(busena, dabar)).toBe(15);
    expect(likoMinuciu(busena, new Date("2026-12-04T10:14:30Z"))).toBe(1);
    expect(likoMinuciu(busena, new Date("2026-12-04T10:15:00Z"))).toBeNull();
    expect(likoMinuciu({}, dabar)).toBeNull();
  });

  test("TA47 Užrakto trukmę galima sutrumpinti testams, numatyta – 15 min.", () => {
    expect(uzraktoTrukme(undefined)).toBe(15);
    expect(uzraktoTrukme("0.1")).toBe(0.1);
    expect(uzraktoTrukme("nesąmonė")).toBe(15);
    expect(reikiaIsvalyti({ nesekmingi_bandymai: 2 })).toBe(true);
    expect(reikiaIsvalyti({ nesekmingi_bandymai: 0, uzrakinta_iki: null })).toBe(false);
  });
});

describe("Registracijos forma", () => {
  const geri = { vardas: "Eglė", elPastas: " Egle@Example.com ", slaptazodis: "12345678", sutinku: true };

  test("TA1 Teisingi duomenys priimami, el. paštas – mažosiomis raidėmis", () => {
    const r = registracijosSchema.safeParse(geri);
    expect(r.success).toBe(true);
    expect(r.data?.elPastas).toBe("egle@example.com");
  });

  test("TA2 7 simbolių slaptažodis, tuščias vardas, blogas el. paštas ir be sutikimo – klaidos prie laukų", () => {
    const r = registracijosSchema.safeParse({ vardas: " ", elPastas: "egle", slaptazodis: "1234567", sutinku: false });
    expect(r.success).toBe(false);
    expect(laukuKlaidos(r.error!)).toEqual({
      vardas: "Įveskite vardą",
      elPastas: "Įveskite el. paštą, pvz., vardas@pastas.lt",
      slaptazodis: "Slaptažodis turi būti ne trumpesnis nei 8 simboliai",
      sutinku: "Pažymėkite, kad sutinkate su privatumo politika",
    });
  });

  test("TA40 Naujas slaptažodis turi sutapti su pakartotu", () => {
    const r = naujoSlaptazodzioSchema.safeParse({ slaptazodis: "NaujasSlapt1", pakartotas: "Kitas" });
    expect(laukuKlaidos(r.error!)).toEqual({ pakartotas: "Slaptažodžiai nesutampa – įveskite tą patį dar kartą" });
  });
});

describe("Paieška ir klaidų tekstai", () => {
  test("TA48 Paieškos tekstas ekranuojamas: kabutės, kableliai, % ir _ nieko nereiškia", () => {
    expect(ilikeSablonas("ona")).toBe('"%ona%"');
    expect(ilikeSablonas("' OR 1=1; --")).toBe(`"%' OR 1=1; --%"`);
    expect(ilikeSablonas('50%_"a"')).toBe('"%50\\\\%\\\\_\\"a\\"%"');
    expect(ilikeSablonas("a,b)")).toBe('"%a,b)%"');
  });

  test("TA4 Supabase klaidos rodomos lietuviškai, nežinoma – bendru tekstu", () => {
    expect(authKlaida("invalid_credentials")).toBe("Neteisingas el. paštas arba slaptažodis");
    expect(authKlaida("kazkas_naujo")).toBe("Nepavyko išsaugoti, bandykite dar kartą");
    expect(dbKlaida({ hint: "narys_neatsiskaites" })).toBe("Narys dar neatsiskaitęs – pašalinti galima tik tada, kai jo balansas 0,00 €.");
    expect(dbKlaida({ hint: "toString" })).toBe("Nepavyko išsaugoti, bandykite dar kartą");
    expect(dbKlaida(null)).toBe("Nepavyko išsaugoti, bandykite dar kartą");
  });
});

describe("Grįžimas po prisijungimo", () => {
  test("TA3 Po prisijungimo grąžinama tik į savo svetainės puslapį", () => {
    expect(saugusKelias("/keliones/123?skirtukas=1#p-1")).toBe("/keliones/123?skirtukas=1#p-1");
    expect(saugusKelias("/prisijungti/naujas-slaptazodis")).toBe("/prisijungti/naujas-slaptazodis");
    // Naršyklė šiuos adresus supranta kaip kitą svetainę – jų neleidžiame
    for (const kitur of ["//kitas.lt", "/\\kitas.lt", "/\t/kitas.lt", "/\n/kitas.lt", "https://kitas.lt", "kitas.lt", ""]) {
      expect(saugusKelias(kitur)).toBeNull();
    }
    expect(saugusKelias(null)).toBeNull();
  });

  test("TA55 Zod klaidos be mūsų teksto vis tiek lietuviškos", () => {
    const r = z.object({ id: z.uuid() }).safeParse({ id: "ne-uuid" });
    expect(r.error!.issues[0].message).not.toMatch(/invalid/i);
  });
});
