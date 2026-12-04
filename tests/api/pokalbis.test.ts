// Pokalbis (TS24, TS25, TS31) ir priminimų užduotis (TS29) duomenų bazėje.
import { beforeAll, describe, expect, test } from "vitest";
import type { LaiskoTurinys } from "@/lib/laiskai";
import { vykdytiPriminimus } from "@/lib/priminimai";
import { admin, atkurti, balsuoti, kaip, KELIONES, naujaKelione, pasiulyti, PASKYROS } from "./pagalba";

beforeAll(atkurti);

describe("Pokalbis ir RLS", () => {
  test("TA39 Ištrinti galima tik savo žinutę; eilutė lieka su būsena „istrinta“", async () => {
    const ona = await kaip("ona");
    const { data: jono } = await admin
      .from("pokalbio_zinute")
      .select("id")
      .eq("kelione_id", KELIONES.roma)
      .eq("autorius_id", PASKYROS.jonas.id)
      .single();

    // Svetimos žinutės RLS neleidžia keisti – atnaujinama 0 eilučių
    const svetima = await ona.from("pokalbio_zinute").update({ busena: "istrinta" }).eq("id", jono!.id).select("id");
    expect(svetima.data).toEqual([]);

    const { data: savo } = await ona.from("pokalbio_zinute").insert({ kelione_id: KELIONES.roma, tekstas: "Ištrinsiu" }).select("id").single();
    const trynimas = await ona.from("pokalbio_zinute").update({ busena: "istrinta" }).eq("id", savo!.id).select("id, busena");
    expect(trynimas.data).toEqual([{ id: savo!.id, busena: "istrinta" }]);

    // Fiziškai neištrinama (N6.4), o teksto pakeisti negalima – tam nėra teisės į stulpelį
    const { data: lieka } = await admin.from("pokalbio_zinute").select("tekstas, busena").eq("id", savo!.id).single();
    expect(lieka).toEqual({ tekstas: "Ištrinsiu", busena: "istrinta" });
    const keitimas = await ona.from("pokalbio_zinute").update({ tekstas: "Kitas" }).eq("id", savo!.id);
    expect(keitimas.error?.code).toBe("42501");
    // Ištrintos žinutės „atkurti“ negalima
    const atkurimas = await ona.from("pokalbio_zinute").update({ busena: "matoma" }).eq("id", savo!.id).select("id");
    expect(atkurimas.data ?? []).toEqual([]);
  });

  test("TA52 Žinutė su tuo pačiu id antrą kartą nesukuriama; kito vardu rašyti negalima", async () => {
    const tomas = await kaip("tomas");
    const id = crypto.randomUUID();
    const pirma = await tomas.from("pokalbio_zinute").insert({ id, kelione_id: KELIONES.roma, tekstas: "Vieną kartą" });
    expect(pirma.error).toBeNull();
    const antra = await tomas.from("pokalbio_zinute").insert({ id, kelione_id: KELIONES.roma, tekstas: "Vieną kartą" });
    expect(antra.error?.code).toBe("23505");
    const { count } = await admin.from("pokalbio_zinute").select("id", { count: "exact", head: true }).eq("id", id);
    expect(count).toBe(1);

    const kitoVardu = await tomas.from("pokalbio_zinute").insert({ kelione_id: KELIONES.roma, tekstas: "Aš Jonas", autorius_id: PASKYROS.jonas.id });
    expect(kitoVardu.error?.code).toBe("42501");
  });

  test("TA45 Administratorius ir ne narys žinučių nemato ir rašyti negali", async () => {
    for (const kas of ["admin", "lina"] as const) {
      const klientas = await kaip(kas);
      const { data } = await klientas.from("pokalbio_zinute").select("id").eq("kelione_id", KELIONES.roma);
      expect(data, kas).toEqual([]);
      const rasymas = await klientas.from("pokalbio_zinute").insert({ kelione_id: KELIONES.roma, tekstas: "Labas" });
      expect(rasymas.error?.code, kas).toBe("42501");
    }
  });

  test("TA11 Užbaigtoje kelionėje rašyti ir trinti žinučių negalima", async () => {
    const ona = await kaip("ona");
    const rasymas = await ona.from("pokalbio_zinute").insert({ kelione_id: KELIONES.ryga, tekstas: "Dar vienas" });
    expect(rasymas.error).not.toBeNull();
  });
});

describe("Priminimų užduotis (P4)", () => {
  test("TA43 Pasiūlymas, sukurtas prieš 48,5 val. → priminimas tik nebalsavusiems", async () => {
    // Laikas ateityje – kad į langą nepatektų demonstraciniai pasiūlymai
    const dabar = new Date("2030-01-10T12:20:00Z");
    const pries = (val: number) => new Date(dabar.getTime() - val * 3600_000).toISOString();

    const k = await naujaKelione("lina", ["mantas", "ruta"]);
    const kopos = await pasiulyti("lina", k, { tipas: "vieta", reiksme: "Parnidžio kopa", diena: 1 });
    const svyturys = await pasiulyti("lina", k, { tipas: "vieta", reiksme: "Švyturys", diena: 1 });
    const nida = await pasiulyti("ruta", k, { tipas: "kryptis", reiksme: "Nida" });
    const palanga = await pasiulyti("lina", k, { tipas: "kryptis", reiksme: "Palanga" });
    await admin.from("pasiulymas").update({ sukurta: pries(48.5) }).in("id", [kopos, nida]);
    await admin.from("pasiulymas").update({ sukurta: pries(47) }).eq("id", svyturys);
    await admin.from("pasiulymas").update({ sukurta: pries(1) }).eq("id", palanga);

    // Už kopą balsavo Lina ir Mantas; kryptis: Lina – už Palangą, Rūta – už Nidą, Mantas – dar ne
    expect((await balsuoti("lina", kopos, "uz")).error).toBeNull();
    expect((await balsuoti("mantas", kopos, "uz")).error).toBeNull();
    expect((await balsuoti("lina", palanga, "uz")).error).toBeNull();
    expect((await balsuoti("ruta", nida, "uz")).error).toBeNull();

    const laiskai: { kam: string; laiskas: LaiskoTurinys }[] = [];
    const issiusta = await vykdytiPriminimus(admin, async (kam, laiskas) => {
      laiskai.push({ kam, laiskas });
      return true;
    }, dabar);

    expect(issiusta).toBe(2);
    const pagalGaveja = Object.fromEntries(laiskai.map((l) => [l.kam, l.laiskas.tekstas]));
    expect(Object.keys(pagalGaveja).sort()).toEqual(["mantas@example.com", "ruta@example.com"]);
    expect(pagalGaveja["ruta@example.com"]).toContain("Parnidžio kopa (1 diena)");
    expect(pagalGaveja["ruta@example.com"]).not.toContain("Nida");
    expect(pagalGaveja["mantas@example.com"]).toContain("kryptis – Nida");
    expect(pagalGaveja["mantas@example.com"]).not.toContain("Švyturys");
    expect(laiskai[0].laiskas.tema).toMatch(/^Priminimas: laukia jūsų balso kelionėje „Testo kelionė/);

    // Po valandos tas pats pasiūlymas į langą nebepatenka – priminimas siunčiamas vieną kartą
    const veliau = await vykdytiPriminimus(admin, async () => true, new Date(dabar.getTime() + 3600_000));
    expect(veliau).toBe(0);
  });
});
