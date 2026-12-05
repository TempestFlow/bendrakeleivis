// Kelionės, kvietimai, nariai, dienų planas ir užbaigimas duomenų bazėje (TS5–TS10, TS18).
import { beforeAll, describe, expect, test } from "vitest";
import { ROMOS_KVIETIMO_KODAS } from "@/scripts/demo/duomenys";
import { admin, atkurti, balansai, kaip, KELIONES, naujaKelione, PASKYROS } from "./pagalba";

beforeAll(atkurti);

describe("Kelionės kūrimas ir kvietimai", () => {
  test("TA9 Pabaigos data negali būti ankstesnė už pradžią", async () => {
    const { error } = await (await kaip("jonas")).rpc("sukurti_kelione", {
      p_pavadinimas: "Atgal laiku",
      p_kryptis: null,
      p_pradzios_data: "2027-06-17",
      p_pabaigos_data: "2027-06-10",
    });
    expect(error?.hint).toBe("datos_atvirkscios");
  });

  test("TA8 Sukūręs kelionę naudotojas tampa organizatoriumi", async () => {
    const tomas = await kaip("tomas");
    const { data: id, error } = await tomas.rpc("sukurti_kelione", { p_pavadinimas: "Kelionė be krypties" });
    expect(error).toBeNull();
    const { data } = await tomas.from("naryste").select("naudotojas_id, role").eq("kelione_id", id);
    expect(data).toEqual([{ naudotojas_id: PASKYROS.tomas.id, role: "organizatorius" }]);
  });

  test("TA14 Prisijungęs pagal kvietimą naudotojas tampa dalyviu", async () => {
    const agne = await kaip("agne");
    const { data, error } = await agne.rpc("prisijungti_pagal_kvietima", { p_kodas: "7fQ2mX9pLs4dR8vT" });
    expect(error).toBeNull();
    expect(data).toBe(KELIONES.roma);
    const { data: naryste } = await agne
      .from("naryste")
      .select("role, busena")
      .eq("kelione_id", KELIONES.roma)
      .eq("naudotojas_id", PASKYROS.agne.id)
      .single();
    expect(naryste).toEqual({ role: "dalyvis", busena: "aktyvi" });

    // Dalyvis kvietimų nemato ir kurti negali – tai organizatoriaus teisė
    const kvietimai = await agne.from("kvietimas").select("*").eq("kelione_id", KELIONES.roma);
    expect(kvietimai.data).toEqual([]);
    const naujas = await agne.from("kvietimas").insert({ kelione_id: KELIONES.roma, kodas: "AAAAAAAAAAAAAAAA" });
    expect(naujas.error?.code).toBe("42501");
  });

  test("TA15 Pasibaigęs kvietimas nebegalioja", async () => {
    const k = await naujaKelione("jonas", []);
    await admin.from("kvietimas").insert({
      kelione_id: k,
      kodas: "SenasKodas123456",
      galiojimo_data: new Date(Date.now() - 1000).toISOString(),
    });
    const { error } = await (await kaip("ruta")).rpc("prisijungti_pagal_kvietima", { p_kodas: "SenasKodas123456" });
    expect(error?.hint).toBe("kvietimas_nebegalioja");
    const { data } = await (await kaip("ruta")).rpc("kvietimo_informacija", { p_kodas: "SenasKodas123456" });
    expect(data[0].galioja).toBe(false);
  });

  test("TA13 Kvietimo kodas turi būti 16 raidžių ir skaitmenų", async () => {
    const k = await naujaKelione("jonas", []);
    const { error } = await (await kaip("jonas")).from("kvietimas").insert({ kelione_id: k, kodas: "per-trumpas" });
    expect(error?.code).toBe("23514");
  });
});

describe("Narių šalinimas", () => {
  test("TA16 Pašalinti galima tik atsiskaičiusį narį (balansas 0,00 €)", async () => {
    const jonas = await kaip("jonas");
    const tomas = await jonas.rpc("pasalinti_nari", { p_kelione_id: KELIONES.roma, p_naudotojas_id: PASKYROS.tomas.id });
    expect(tomas.error?.hint).toBe("narys_neatsiskaites"); // Tomas −178,00 €
    const ona = await jonas.rpc("pasalinti_nari", { p_kelione_id: KELIONES.roma, p_naudotojas_id: PASKYROS.ona.id });
    expect(ona.error?.hint).toBe("narys_neatsiskaites"); // Onai turi grąžinti +62,00 €

    // Rūta prisijungia pagal kvietimą – jos balansas 0,00 €, todėl pašalinti galima
    const rutosKlientas = await kaip("ruta");
    expect((await rutosKlientas.rpc("prisijungti_pagal_kvietima", { p_kodas: ROMOS_KVIETIMO_KODAS })).error).toBeNull();
    const ruta = await jonas.rpc("pasalinti_nari", { p_kelione_id: KELIONES.roma, p_naudotojas_id: PASKYROS.ruta.id });
    expect(ruta.error).toBeNull();
    const { data } = await rutosKlientas.from("kelione").select("id").eq("id", KELIONES.roma);
    expect(data).toEqual([]); // pašalinta Rūta kelionės nebemato
    const { data: naryste } = await admin.from("naryste").select("busena").eq("kelione_id", KELIONES.roma).eq("naudotojas_id", PASKYROS.ruta.id).single();
    expect(naryste!.busena).toBe("pasalintas");

    const saves = await jonas.rpc("pasalinti_nari", { p_kelione_id: KELIONES.roma, p_naudotojas_id: PASKYROS.jonas.id });
    expect(saves.error?.hint).toBe("negalima_saves");
  });

  test("TA16 Nario su laukiančiu atsiskaitymu pašalinti negalima, net jei balansas 0,00 €", async () => {
    const k = await naujaKelione("lina", ["jonas", "ona"]);
    const ona = await kaip("ona");
    const { data: islaidaId, error } = await ona.rpc("issaugoti_islaida", {
      p_islaida_id: null,
      p_kelione_id: k,
      p_mokejo_id: PASKYROS.ona.id,
      p_suma: 10,
      p_aprasymas: "Kava",
      p_data: "2026-12-01",
      p_dalyviai: [PASKYROS.jonas.id, PASKYROS.ona.id],
    });
    expect(error).toBeNull();
    // Jonas pažymi, kad grąžino 5,00 €, o Ona po to ištrina išlaidą
    const pazymeta = await (await kaip("jonas")).rpc("pazymeti_atsiskaityma", { p_kelione_id: k, p_gavejas_id: PASKYROS.ona.id, p_suma: 5 });
    expect(pazymeta.error).toBeNull();
    expect((await ona.from("islaida").delete().eq("id", islaidaId)).error).toBeNull();
    expect((await balansai(k))[PASKYROS.jonas.id]).toBe(0);

    const lina = await kaip("lina");
    const jonas = await lina.rpc("pasalinti_nari", { p_kelione_id: k, p_naudotojas_id: PASKYROS.jonas.id });
    expect(jonas.error?.hint).toBe("narys_neatsiskaites");
    const onosSalinimas = await lina.rpc("pasalinti_nari", { p_kelione_id: k, p_naudotojas_id: PASKYROS.ona.id });
    expect(onosSalinimas.error?.hint).toBe("narys_neatsiskaites"); // Ona – laukiančio atsiskaitymo gavėja
  });

  test("TA16 Pašalintas narys negrįžta pagal bendrą nuorodą, grįžta tik pagal naują asmeninį kvietimą", async () => {
    const k = await naujaKelione("lina", ["mantas"]);
    const lina = await kaip("lina");
    const mantas = await kaip("mantas");
    // Ankstesnis asmeninis kvietimas Mantui (sukurtas prieš jam prisijungiant) – jis irgi nebetinka
    const senas = "SenasKvietimas01";
    await admin.from("kvietimas").insert({
      kelione_id: k,
      kodas: senas,
      el_pastas: PASKYROS.mantas.elPastas,
      galiojimo_data: new Date(Date.now() + 6 * 24 * 3600_000).toISOString(), // sukurtas prieš parą
    });
    expect((await lina.rpc("pasalinti_nari", { p_kelione_id: k, p_naudotojas_id: PASKYROS.mantas.id })).error).toBeNull();

    // Bendra nuoroda (ta pati, pagal kurią prisijungė) ir senas kvietimas – ne
    const { data: bendras } = await admin.from("kvietimas").select("kodas").eq("kelione_id", k).is("el_pastas", null).single();
    expect((await mantas.rpc("prisijungti_pagal_kvietima", { p_kodas: bendras!.kodas })).error?.hint).toBe("pasalintas");
    expect((await mantas.rpc("prisijungti_pagal_kvietima", { p_kodas: senas })).error?.hint).toBe("pasalintas");
    expect((await mantas.from("kelione").select("id").eq("id", k)).data).toEqual([]);

    // Naujas kvietimas kitam el. paštui – irgi ne
    await lina.from("kvietimas").insert({ kelione_id: k, kodas: "KitamAdresui0001", el_pastas: "kitas@example.com" });
    expect((await mantas.rpc("prisijungti_pagal_kvietima", { p_kodas: "KitamAdresui0001" })).error?.hint).toBe("pasalintas");

    // Organizatorius iš naujo pakviečia Mantą jo el. paštu – grįžta
    await lina.from("kvietimas").insert({ kelione_id: k, kodas: "NaujasMantui0001", el_pastas: PASKYROS.mantas.elPastas });
    expect((await mantas.rpc("prisijungti_pagal_kvietima", { p_kodas: "NaujasMantui0001" })).error).toBeNull();
    const { data: naryste } = await admin.from("naryste").select("busena").eq("kelione_id", k).eq("naudotojas_id", PASKYROS.mantas.id).single();
    expect(naryste!.busena).toBe("aktyvi");
    expect((await mantas.from("kelione").select("id").eq("id", k)).data).toEqual([{ id: k }]);
  });
});

describe("Dienų planas", () => {
  test("TA28 Organizatorius keičia tvarką, dieną ir laiką bei šalina veiklą", async () => {
    const jonas = await kaip("jonas");
    const { data: pirma } = await admin
      .from("dienu_plano_irasas")
      .select("id, vieta")
      .eq("kelione_id", KELIONES.roma)
      .eq("diena", 1)
      .order("eiles_nr");
    const [trevi, laiptai, navona] = pirma!;

    // Tempimu sukeičiamos dvi pirmos veiklos
    const tvarka = await jonas.rpc("perrikiuoti_plana", {
      p_kelione_id: KELIONES.roma,
      p_diena: 1,
      p_irasai: [laiptai.id, trevi.id, navona.id],
    });
    expect(tvarka.error).toBeNull();

    // Vienai nustatoma 3 diena ir 10:00, kita ištrinama
    const perkelti = await jonas.rpc("perrikiuoti_plana", { p_kelione_id: KELIONES.roma, p_diena: 3, p_irasai: [navona.id] });
    expect(perkelti.error).toBeNull();
    const laikas = await jonas.from("dienu_plano_irasas").update({ laikas: "10:00" }).eq("id", navona.id).select();
    expect(laikas.data).toHaveLength(1);
    const trynimas = await jonas.from("dienu_plano_irasas").delete().eq("id", trevi.id).select();
    expect(trynimas.data).toHaveLength(1);

    // Dalyvis mato pakeitimus
    const { data: matoTomas } = await (await kaip("tomas"))
      .from("dienu_plano_irasas")
      .select("vieta, diena, eiles_nr, laikas")
      .eq("kelione_id", KELIONES.roma)
      .order("diena")
      .order("eiles_nr");
    expect(matoTomas).toEqual([
      { vieta: "Ispaniški laiptai", diena: 1, eiles_nr: 1, laikas: "11:00:00" },
      { vieta: "Panteonas", diena: 2, eiles_nr: 1, laikas: "10:00:00" },
      { vieta: "Navonos aikštė", diena: 3, eiles_nr: 1, laikas: "10:00:00" },
    ]);
  });
});

describe("Užbaigta kelionė", () => {
  test("TA11 Užbaigtoje kelionėje nieko keisti negalima, įskaitant pokalbį", async () => {
    const ona = await kaip("ona");
    const zinute = await ona.from("pokalbio_zinute").insert({ kelione_id: KELIONES.ryga, tekstas: "Labas" });
    expect(zinute.error?.hint).toBe("kelione_uzbaigta");

    const islaida = await ona.rpc("issaugoti_islaida", {
      p_islaida_id: null,
      p_kelione_id: KELIONES.ryga,
      p_mokejo_id: PASKYROS.ona.id,
      p_suma: 5,
      p_aprasymas: "Kava",
      p_data: "2026-08-02",
      p_dalyviai: [PASKYROS.ona.id],
    });
    expect(islaida.error?.hint).toBe("kelione_uzbaigta");

    // Peržiūrėti galima
    const { data } = await ona.from("pokalbio_zinute").select("tekstas").eq("kelione_id", KELIONES.ryga);
    expect(data).toHaveLength(1);
  });

  test("TA11 Kelionę užbaigia tik organizatorius", async () => {
    const k = await naujaKelione("jonas", ["ona"]);
    const dalyvis = await (await kaip("ona")).rpc("uzbaigti_kelione", { p_kelione_id: k });
    expect(dalyvis.error?.code).toBe("42501");
    const org = await (await kaip("jonas")).rpc("uzbaigti_kelione", { p_kelione_id: k });
    expect(org.error).toBeNull();
    const { data } = await admin.from("kelione").select("busena, uzbaigimo_data").eq("id", k).single();
    expect(data!.busena).toBe("uzbaigta");
    expect(data!.uzbaigimo_data).not.toBeNull();
  });
});

describe("Paskyros", () => {
  test("TA1 Registruojantis sukuriamas naudotojo įrašas su vardu", async () => {
    const elPastas = `naujas-${Date.now()}@testas.lt`;
    const { data, error } = await admin.auth.admin.createUser({
      email: elPastas,
      password: "Slaptazodis1",
      email_confirm: true,
      user_metadata: { vardas: "Naujas Narys" },
    });
    expect(error).toBeNull();
    const { data: naudotojas } = await admin.from("naudotojas").select("*").eq("id", data.user!.id).single();
    expect(naudotojas).toMatchObject({
      vardas: "Naujas Narys",
      el_pastas: elPastas,
      sistemos_role: "naudotojas",
      busena: "aktyvi",
    });
    await admin.auth.admin.deleteUser(data.user!.id);
    await admin.from("naudotojas").delete().eq("id", data.user!.id);
  });
});
