// Eilučių lygio saugumas ir rolių teisės (TS31).
import { beforeAll, describe, expect, test } from "vitest";
import { admin, anonimas, atkurti, kaip, KELIONES, PASKYROS } from "./pagalba";

beforeAll(atkurti);

describe("Ne nario prieiga", () => {
  test("TA45 Ne narys per API negauna kelionės ir jos išlaidų", async () => {
    const lina = await kaip("lina"); // Lina nėra „Kelionės į Romą“ narė

    const islaidos = await lina.from("islaida").select("*").eq("kelione_id", KELIONES.roma);
    expect(islaidos.error).toBeNull();
    expect(islaidos.data).toEqual([]);

    const kelione = await lina.from("kelione").select("*").eq("id", KELIONES.roma);
    expect(kelione.data).toEqual([]);

    const zinutes = await lina.from("pokalbio_zinute").select("*").eq("kelione_id", KELIONES.roma);
    expect(zinutes.data).toEqual([]);

    // O savo kelionę („Savaitgalis prie jūros“) mato
    const sava = await lina.from("kelione").select("id").eq("id", KELIONES.jura);
    expect(sava.data).toHaveLength(1);
  });

  test("TA45 Neprisijungęs lankytojas lentelių nemato, bet gauna kvietimo juostos informaciją", async () => {
    const svecias = anonimas();
    const naudotojai = await svecias.from("naudotojas").select("*");
    expect(naudotojai.data ?? []).toEqual([]);

    const { data, error } = await svecias.rpc("kvietimo_informacija", { p_kodas: "7fQ2mX9pLs4dR8vT" });
    expect(error).toBeNull();
    expect(data).toEqual([
      { pavadinimas: "Kelionė į Romą", organizatorius: "Jonas", nariu_skaicius: 4, galioja: true },
    ]);
  });

  test("TA45 Naudotojas mato tik bendrų kelionių narius", async () => {
    const lina = await kaip("lina");
    const tomas = await lina.from("naudotojas").select("id").eq("id", PASKYROS.tomas.id);
    expect(tomas.data).toEqual([]); // bendros kelionės nėra
    const jonas = await lina.from("naudotojas").select("id").eq("id", PASKYROS.jonas.id);
    expect(jonas.data).toHaveLength(1); // „Savaitgalis prie jūros“
  });
});

describe("Rolių teisės", () => {
  test("TA46 Dalyvis per API negali keisti dienų plano", async () => {
    const tomas = await kaip("tomas");
    const { data: pries } = await admin
      .from("dienu_plano_irasas")
      .select("id, laikas")
      .eq("kelione_id", KELIONES.roma)
      .eq("vieta", "Trevi fontanas")
      .single();

    const keitimas = await tomas
      .from("dienu_plano_irasas")
      .update({ laikas: "23:00" })
      .eq("id", pries!.id)
      .select();
    expect(keitimas.data ?? []).toEqual([]);

    const trynimas = await tomas.from("dienu_plano_irasas").delete().eq("id", pries!.id).select();
    expect(trynimas.data ?? []).toEqual([]);

    const tvarka = await tomas.rpc("perrikiuoti_plana", {
      p_kelione_id: KELIONES.roma,
      p_diena: 1,
      p_irasai: [pries!.id],
    });
    expect(tvarka.error?.code).toBe("42501");

    const { data: po } = await admin.from("dienu_plano_irasas").select("laikas").eq("id", pries!.id).single();
    expect(po!.laikas).toBe("09:00:00");
  });

  test("TA46 Dalyvis per API negali pašalinti nario", async () => {
    const tomas = await kaip("tomas");
    const { error } = await tomas.rpc("pasalinti_nari", {
      p_kelione_id: KELIONES.roma,
      p_naudotojas_id: PASKYROS.ona.id,
    });
    expect(error?.code).toBe("42501");

    const { data } = await admin
      .from("naryste")
      .select("busena")
      .eq("kelione_id", KELIONES.roma)
      .eq("naudotojas_id", PASKYROS.ona.id)
      .single();
    expect(data!.busena).toBe("aktyvi");
  });

  test("TA44 Dalyvis mato rezervacijų nuorodas, bet negali jų pridėti ar pašalinti", async () => {
    const egle = await kaip("egle");
    const { data: nuorodos } = await egle.from("rezervacijos_nuoroda").select("id, pavadinimas").eq("kelione_id", KELIONES.roma);
    expect(nuorodos).toHaveLength(2);

    const pridejimas = await egle
      .from("rezervacijos_nuoroda")
      .insert({ kelione_id: KELIONES.roma, pavadinimas: "Mano", nuoroda: "https://pavyzdys.lt" });
    expect(pridejimas.error?.code).toBe("42501");

    // RLS netinkamam naudotojui eilučių „nerodo“ – ištrinama 0 eilučių
    const salinimas = await egle.from("rezervacijos_nuoroda").delete().eq("id", nuorodos![0].id).select("id");
    expect(salinimas.data).toEqual([]);
    const { data: liko } = await admin.from("rezervacijos_nuoroda").select("id").eq("kelione_id", KELIONES.roma);
    expect(liko).toHaveLength(2);
  });

  test("TA46 Dalyvis nemato kvietimų ir negali jų kurti ar užbaigti kelionės", async () => {
    const tomas = await kaip("tomas");
    const kvietimai = await tomas.from("kvietimas").select("kodas").eq("kelione_id", KELIONES.roma);
    expect(kvietimai.data).toEqual([]);

    const naujas = await tomas.from("kvietimas").insert({ kelione_id: KELIONES.roma, kodas: "AbCdEfGh12345678" });
    expect(naujas.error?.code).toBe("42501");

    const uzbaigimas = await tomas.rpc("uzbaigti_kelione", { p_kelione_id: KELIONES.roma });
    expect(uzbaigimas.error?.code).toBe("42501");
  });

  test("TA46 Administratorius negauna kelionių ir pokalbių duomenų", async () => {
    const adm = await kaip("admin");
    for (const lentele of ["kelione", "pokalbio_zinute", "islaida", "pasiulymas", "naryste", "atsiskaitymas"]) {
      const { data, error } = await adm.from(lentele).select("*");
      expect(error, lentele).toBeNull();
      expect(data, lentele).toEqual([]);
    }
    // Paskyrų sąrašą mato (administravimo langas)
    const { data: paskyros } = await adm.from("naudotojas").select("id");
    expect(paskyros!.length).toBeGreaterThanOrEqual(11);
  });

  test("TA46 Administratorius negali sukurti kelionės ir prisijungti pagal kvietimą", async () => {
    const adm = await kaip("admin");
    const kurimas = await adm.rpc("sukurti_kelione", { p_pavadinimas: "Administratoriaus kelionė" });
    expect(kurimas.error?.hint).toBe("administratorius");
    const prisijungimas = await adm.rpc("prisijungti_pagal_kvietima", { p_kodas: "7fQ2mX9pLs4dR8vT" });
    expect(prisijungimas.error?.hint).toBe("administratorius");

    // Net jei narystė atsirastų apeinant funkcijas – kelionės duomenų jis vis tiek nemato
    // ir nėra skaičiuojamas balsuotoju (yra_narys ir balsuotojai tikrina sistemos rolę)
    await admin.from("naryste").insert({ kelione_id: KELIONES.roma, naudotojas_id: PASKYROS.admin.id, role: "dalyvis" });
    try {
      for (const lentele of ["kelione", "pokalbio_zinute", "islaida", "pasiulymas"]) {
        const { data } = await adm.from(lentele).select("id");
        expect(data, lentele).toEqual([]);
      }
      const balsas = await adm.rpc("balsuoti", { p_pasiulymas_id: (await admin.from("pasiulymas").select("id").eq("reiksme", "Koliziejus").single()).data!.id, p_reiksme: "uz" });
      expect(balsas.error).not.toBeNull();
    } finally {
      await admin.from("naryste").delete().eq("kelione_id", KELIONES.roma).eq("naudotojas_id", PASKYROS.admin.id);
    }
  });

  test("TA46 Naudotojas negali sau suteikti administratoriaus rolės ar keisti būsenos", async () => {
    const tomas = await kaip("tomas");
    const role = await tomas
      .from("naudotojas")
      .update({ sistemos_role: "administratorius" })
      .eq("id", PASKYROS.tomas.id);
    expect(role.error?.code).toBe("42501");

    // Savo vardą keisti gali (P2)
    const vardas = await tomas.from("naudotojas").update({ vardas: "Tomas" }).eq("id", PASKYROS.tomas.id).select();
    expect(vardas.data).toHaveLength(1);
  });

  test("TA46 Narys negali pats pakeisti pasiūlymo būsenos į „priimtas“", async () => {
    const jonas = await kaip("jonas");
    const { data } = await admin
      .from("pasiulymas")
      .select("id")
      .eq("kelione_id", KELIONES.roma)
      .eq("reiksme", "Vatikano muziejai")
      .single();
    const keitimas = await jonas.from("pasiulymas").update({ busena: "priimtas" }).eq("id", data!.id);
    expect(keitimas.error).not.toBeNull();
  });

  test("TA46 Užblokuotas naudotojas negali prisijungti", async () => {
    const { error } = await anonimas().auth.signInWithPassword({
      email: PASKYROS.petras.elPastas!,
      password: "Demo12345",
    });
    expect(error).not.toBeNull();
  });
});
