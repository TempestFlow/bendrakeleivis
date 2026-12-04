// Administratoriaus paskyrų paieška per Supabase (tas pats filtras, kaip /admin/paskyros).
import { beforeAll, describe, expect, test } from "vitest";
import { ilikeSablonas } from "@/lib/paieska";
import { atkurti, kaip } from "./pagalba";

beforeAll(atkurti);

async function ieskoti(tekstas: string) {
  const adm = await kaip("admin");
  const s = ilikeSablonas(tekstas);
  return adm.from("naudotojas").select("vardas, el_pastas").or(`vardas.ilike.${s},el_pastas.ilike.${s}`);
}

describe("Paskyrų paieška", () => {
  test("TA6 Paieška „ona“ randa tik paskyras, kurių vardas ar el. paštas turi „ona“", async () => {
    const { data, error } = await ieskoti("ona");
    expect(error).toBeNull();
    const vardai = data!.map((p) => p.vardas).sort();
    expect(vardai).toEqual(["Jonas", "Ona"]);
    // Didžiosios raidės nesvarbu
    expect((await ieskoti("ONA")).data).toHaveLength(2);
  });

  test("TA48 SQL injekcija ir specialūs simboliai paieškoje nieko nesugadina", async () => {
    for (const tekstas of ["' OR 1=1; --", "%", "_", "a,b", 'x"),vardas.ilike.*', "\\"]) {
      const { data, error } = await ieskoti(tekstas);
      expect(error, tekstas).toBeNull();
      expect(data, tekstas).toEqual([]);
    }
  });
});
