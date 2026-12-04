// Balsavimo rezultatas duomenų bazėje (verslo taisyklės 10–12, sprendimų medis 08).
// Kiekvienas testas susikuria savo kelionę, todėl jie nepriklauso vienas nuo kito.
import { beforeAll, describe, expect, test } from "vitest";
import { admin, atkurti, balsuoti, kaip, naujaKelione, pasiulyti, PASKYROS } from "./pagalba";

beforeAll(atkurti);

async function busena(id: string): Promise<string> {
  const { data } = await admin.from("pasiulymas").select("busena").eq("id", id).single();
  return data!.busena as string;
}

describe("Vieta ar veikla", () => {
  test("TA21 3:1 – pasiūlymas priimamas ir įrašomas dienos gale", async () => {
    const k = await naujaKelione("jonas", ["ona", "tomas", "egle"]);
    const pirmas = await pasiulyti("jonas", k, { tipas: "vieta", reiksme: "Panteonas", diena: 2 });
    for (const n of ["jonas", "ona", "tomas", "egle"] as const) await balsuoti(n, pirmas, "uz");

    const trastevere = await pasiulyti("ona", k, { tipas: "vieta", reiksme: "Trastevere", diena: 2 });
    expect((await balsuoti("jonas", trastevere, "uz")).data).toBe("balsuojama");
    await balsuoti("ona", trastevere, "uz");
    await balsuoti("tomas", trastevere, "pries");
    // Paskutinis balsas nulemia rezultatą
    const { data, error } = await balsuoti("egle", trastevere, "uz");
    expect(error).toBeNull();
    expect(data).toBe("priimtas");

    const { data: planas } = await admin
      .from("dienu_plano_irasas")
      .select("vieta, diena, eiles_nr")
      .eq("kelione_id", k)
      .order("eiles_nr");
    expect(planas).toEqual([
      { vieta: "Panteonas", diena: 2, eiles_nr: 1 },
      { vieta: "Trastevere", diena: 2, eiles_nr: 2 },
    ]);
  });

  test("TA22 2:2 – pasiūlymas atmetamas ir į planą nepatenka", async () => {
    const k = await naujaKelione("jonas", ["ona", "tomas", "egle"]);
    const id = await pasiulyti("tomas", k, { tipas: "vieta", reiksme: "Motoroleriai", diena: 1 });
    await balsuoti("jonas", id, "uz");
    await balsuoti("ona", id, "uz");
    await balsuoti("tomas", id, "pries");
    await balsuoti("egle", id, "pries");
    expect(await busena(id)).toBe("atmestas");

    const { data } = await admin.from("dienu_plano_irasas").select("id").eq("kelione_id", k);
    expect(data).toEqual([]);
  });

  test("TA21 Pašalinus nebalsavusį narį rezultatas perskaičiuojamas", async () => {
    const k = await naujaKelione("jonas", ["ona", "tomas", "egle"]);
    const id = await pasiulyti("ona", k, { tipas: "vieta", reiksme: "Forumas", diena: 1 });
    await balsuoti("jonas", id, "uz");
    await balsuoti("ona", id, "uz");
    await balsuoti("tomas", id, "pries");
    expect(await busena(id)).toBe("balsuojama"); // Eglė dar nebalsavo

    const { error } = await (await kaip("jonas")).rpc("pasalinti_nari", {
      p_kelione_id: k,
      p_naudotojas_id: PASKYROS.egle.id,
    });
    expect(error).toBeNull();
    expect(await busena(id)).toBe("priimtas"); // 2:1 iš 3 likusių
  });
});

describe("Kryptis ir datos", () => {
  test("TA24 Datų išrinkimas: 3 už pirmą, 1 už antrą", async () => {
    const k = await naujaKelione("jonas", ["ona", "tomas", "egle"]);
    const birzelis = await pasiulyti("ona", k, { tipas: "datos", reiksme: "2027-06-10/2027-06-17" });
    const liepa = await pasiulyti("egle", k, { tipas: "datos", reiksme: "2027-07-01/2027-07-08" });
    await balsuoti("jonas", birzelis, "uz");
    await balsuoti("ona", birzelis, "uz");
    await balsuoti("egle", liepa, "uz");
    expect(await busena(birzelis)).toBe("balsuojama");
    await balsuoti("tomas", birzelis, "uz");

    expect(await busena(birzelis)).toBe("priimtas");
    expect(await busena(liepa)).toBe("atmestas");
    const { data: kelione } = await admin.from("kelione").select("pradzios_data, pabaigos_data").eq("id", k).single();
    expect(kelione).toEqual({ pradzios_data: "2027-06-10", pabaigos_data: "2027-06-17" });

    // Naujų datų siūlyti nebegalima
    const ona = await kaip("ona");
    const nauja = await ona.from("pasiulymas").insert({ kelione_id: k, tipas: "datos", reiksme: "2027-09-01/2027-09-03" });
    expect(nauja.error?.hint).toBe("datos_isrinktos");
  });

  test("TA25 Lygiosios: sprendžia tik organizatorius", async () => {
    const k = await naujaKelione("jonas", ["ona", "tomas", "egle"]);
    const roma = await pasiulyti("ona", k, { tipas: "kryptis", reiksme: "Roma" });
    const barselona = await pasiulyti("egle", k, { tipas: "kryptis", reiksme: "Barselona" });
    await balsuoti("jonas", roma, "uz");
    await balsuoti("ona", roma, "uz");

    // Kol balsavo ne visi, organizatorius rinktis negali
    const perAnksti = await (await kaip("jonas")).rpc("pasirinkti_lygiuju_varianta", { p_pasiulymas_id: roma });
    expect(perAnksti.error?.hint).toBe("ne_lygiosios");

    await balsuoti("tomas", barselona, "uz");
    await balsuoti("egle", barselona, "uz");
    expect(await busena(roma)).toBe("balsuojama"); // 2:2 – laukiama organizatoriaus

    const dalyvis = await (await kaip("ona")).rpc("pasirinkti_lygiuju_varianta", { p_pasiulymas_id: roma });
    expect(dalyvis.error?.code).toBe("42501");

    const org = await (await kaip("jonas")).rpc("pasirinkti_lygiuju_varianta", { p_pasiulymas_id: barselona });
    expect(org.error).toBeNull();
    expect(await busena(barselona)).toBe("priimtas");
    expect(await busena(roma)).toBe("atmestas");
    const { data } = await admin.from("kelione").select("kryptis").eq("id", k).single();
    expect(data!.kryptis).toBe("Barselona");
  });

  test("TA25 Užsiblokavus balsavusiam nariui rezultatas perskaičiuojamas", async () => {
    // Mantas – testui užblokuojamas, po to atblokuojamas (ban Auth tarnyboje neliečiamas)
    const k = await naujaKelione("lina", ["mantas", "ruta"]);
    const palanga = await pasiulyti("lina", k, { tipas: "kryptis", reiksme: "Palanga" });
    const nida = await pasiulyti("ruta", k, { tipas: "kryptis", reiksme: "Nida" });
    await balsuoti("lina", palanga, "uz");
    await balsuoti("ruta", nida, "uz");
    expect(await busena(palanga)).toBe("balsuojama"); // Mantas nebalsavo

    await admin.from("naudotojas").update({ busena: "uzblokuota" }).eq("id", PASKYROS.mantas.id);
    // Liko 2 balsuotojai, abu balsavo, 1:1 – lygiosios
    expect(await busena(palanga)).toBe("balsuojama");
    await admin.from("naudotojas").update({ busena: "aktyvi" }).eq("id", PASKYROS.mantas.id);
    await balsuoti("mantas", nida, "uz");
    expect(await busena(nida)).toBe("priimtas");
  });
});
