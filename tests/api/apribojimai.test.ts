// Duomenų bazės apribojimai: pakartotinis balsas, neteisingos reikšmės,
// dublikatai, svetimų įrašų keitimas (TS13, TS14, TS20, TS36).
import { beforeAll, describe, expect, test } from "vitest";
import { admin, anonimas, atkurti, balansai, kaip, KELIONES, naujaKelione, pasiulyti, PASKYROS } from "./pagalba";

beforeAll(atkurti);

async function pasiulymoId(reiksme: string): Promise<string> {
  const { data } = await admin
    .from("pasiulymas")
    .select("id")
    .eq("kelione_id", KELIONES.roma)
    .eq("reiksme", reiksme)
    .single();
  return data!.id as string;
}

describe("Balsai", () => {
  test("TA23 Pakartotinį balsą atmeta duomenų bazė", async () => {
    const koliziejus = await pasiulymoId("Koliziejus");
    const ona = await kaip("ona"); // Ona už Koliziejų jau balsavo

    const perFunkcija = await ona.rpc("balsuoti", { p_pasiulymas_id: koliziejus, p_reiksme: "pries" });
    expect(perFunkcija.error?.code).toBe("23505");

    // Tiesiai į lentelę balsų įrašyti negalima visai (tik per balsuoti()).
    const tiesiogiai = await ona
      .from("balsas")
      .insert({ pasiulymas_id: koliziejus, naudotojas_id: PASKYROS.ona.id, reiksme: "pries" });
    expect(tiesiogiai.error).not.toBeNull();

    // Net ir apeinant RLS antrą balsą atmeta pirminis raktas.
    const apeinant = await admin
      .from("balsas")
      .insert({ pasiulymas_id: koliziejus, naudotojas_id: PASKYROS.ona.id, reiksme: "pries" });
    expect(apeinant.error?.code).toBe("23505");

    const { data } = await admin.from("balsas").select("reiksme").eq("pasiulymas_id", koliziejus);
    expect(data).toHaveLength(2); // Ona ir Tomas – kaip buvo
  });

  test("TA23 Krypties ar datų apklausoje balsuojama tik už vieną variantą", async () => {
    // „Kelionė į Romą“: Ona jau balsavo už 2027-06-10 datas
    const liepa = await pasiulymoId("2027-07-01/2027-07-08");
    const { error } = await (await kaip("ona")).rpc("balsuoti", { p_pasiulymas_id: liepa, p_reiksme: "uz" });
    expect(error?.code).toBe("23505");
  });
});

describe("Apribojimai", () => {
  test("TA52 Duomenų bazė atmeta išlaidą su suma 0", async () => {
    const tiesiogiai = await admin.from("islaida").insert({
      kelione_id: KELIONES.roma,
      mokejo_id: PASKYROS.jonas.id,
      ivede_id: PASKYROS.jonas.id,
      suma: 0,
      aprasymas: "Nulis",
    });
    expect(tiesiogiai.error?.code).toBe("23514"); // CHECK (suma > 0)

    const perFunkcija = await (await kaip("jonas")).rpc("issaugoti_islaida", {
      p_islaida_id: null,
      p_kelione_id: KELIONES.roma,
      p_mokejo_id: PASKYROS.jonas.id,
      p_suma: 0,
      p_aprasymas: "Nulis",
      p_data: "2026-12-01",
      p_dalyviai: [PASKYROS.jonas.id],
    });
    expect(perFunkcija.error?.code).toBe("23514");
  });

  test("TA52 Antros paskyros su tuo pačiu el. paštu sukurti negalima", async () => {
    const registracija = await anonimas().auth.signUp({
      email: "jonas@example.com",
      password: "KitasSlaptazodis1",
      options: { data: { vardas: "Antras Jonas" } },
    });
    // Auth tarnyba arba praneša klaidą, arba (apsauga nuo paskyrų spėliojimo) negrąžina naujos sesijos
    expect(registracija.error !== null || registracija.data.session === null).toBe(true);

    const dublikatas = await admin.from("naudotojas").insert({
      id: crypto.randomUUID(),
      vardas: "Antras Jonas",
      el_pastas: "jonas@example.com",
    });
    expect(dublikatas.error?.code).toBe("23505"); // UNIQUE (el_pastas)

    const { data } = await admin.from("naudotojas").select("id").eq("el_pastas", "jonas@example.com");
    expect(data).toHaveLength(1);
  });

  test("TA52 Kitos neteisingos reikšmės atmetamos (tuščia žinutė, 1001 simbolis, vieta be dienos)", async () => {
    const ona = await kaip("ona");
    const tuscia = await ona.from("pokalbio_zinute").insert({ kelione_id: KELIONES.roma, tekstas: "" });
    expect(tuscia.error?.code).toBe("23514");
    const ilga = await ona.from("pokalbio_zinute").insert({ kelione_id: KELIONES.roma, tekstas: "a".repeat(1001) });
    expect(ilga.error?.code).toBe("23514");
    const beDienos = await ona
      .from("pasiulymas")
      .insert({ kelione_id: KELIONES.roma, tipas: "vieta", reiksme: "Trastevere" });
    expect(beDienos.error?.code).toBe("23514");
    for (const blogos of ["2027-06-17/2027-06-10", "2027-02-30/2027-03-02", "birželio 10–17"]) {
      const datos = await ona.from("pasiulymas").insert({ kelione_id: KELIONES.roma, tipas: "datos", reiksme: blogos });
      expect(datos.error?.code, blogos).toBe("23514");
    }
  });

  test("TA38 Duomenų bazė atmeta žinutę vien iš tarpų", async () => {
    const ona = await kaip("ona");
    const tarpai = await ona.from("pokalbio_zinute").insert({ kelione_id: KELIONES.roma, tekstas: "   \n  " });
    expect(tarpai.error?.code).toBe("23514");
  });

  test("TA18 Duomenų bazė atmeta ilgesnę nei 100 simbolių kryptį (ji netilptų į kelionę)", async () => {
    const k = await naujaKelione("lina", ["mantas"]);
    const ilga = await (await kaip("mantas")).from("pasiulymas").insert({ kelione_id: k, tipas: "kryptis", reiksme: "R".repeat(101) });
    expect(ilga.error?.code).toBe("23514");
    const tinkama = await (await kaip("mantas")).from("pasiulymas").insert({ kelione_id: k, tipas: "kryptis", reiksme: "R".repeat(100) });
    expect(tinkama.error).toBeNull();
  });

  test("TA52 Lygiagrečiai pateiktas tas pats pasiūlymas, rezervacija ir atsiskaitymas sukuriami vieną kartą", async () => {
    const k = await naujaKelione("jonas", ["ona"]);
    const jonas = await kaip("jonas");
    const ona = await kaip("ona");

    // Pasiūlymas: dvi vienu metu atėjusios užklausos (didžiosios raidės ir tarpai nesvarbu)
    const pasiulymai = await Promise.all([
      ona.from("pasiulymas").insert({ kelione_id: k, tipas: "vieta", reiksme: "Trastevere", diena: 2 }),
      ona.from("pasiulymas").insert({ kelione_id: k, tipas: "vieta", reiksme: " trastevere ", diena: 2 }),
    ]);
    expect(pasiulymai.filter((r) => r.error?.code === "23505")).toHaveLength(1);
    // Ta pati vieta kitai dienai – kitas pasiūlymas
    expect((await ona.from("pasiulymas").insert({ kelione_id: k, tipas: "vieta", reiksme: "Trastevere", diena: 3 })).error).toBeNull();

    // Rezervacijos nuoroda
    const nuoroda = { kelione_id: k, pavadinimas: "Viešbutis", nuoroda: "https://booking.com/viesbutis" };
    const rezervacijos = await Promise.all([jonas.from("rezervacijos_nuoroda").insert(nuoroda), jonas.from("rezervacijos_nuoroda").insert(nuoroda)]);
    expect(rezervacijos.filter((r) => r.error?.code === "23505")).toHaveLength(1);

    // Atsiskaitymas su tuo pačiu id (forma jį sugeneruoja vieną kartą)
    await ona.rpc("issaugoti_islaida", {
      p_islaida_id: null,
      p_kelione_id: k,
      p_mokejo_id: PASKYROS.ona.id,
      p_suma: 20,
      p_aprasymas: "Kava",
      p_data: "2026-12-01",
      p_dalyviai: [PASKYROS.jonas.id, PASKYROS.ona.id],
    });
    const id = crypto.randomUUID();
    const laukai = { p_kelione_id: k, p_gavejas_id: PASKYROS.ona.id, p_suma: 4, p_id: id };
    const [pirmas, antras] = await Promise.all([jonas.rpc("pazymeti_atsiskaityma", laukai), jonas.rpc("pazymeti_atsiskaityma", laukai)]);
    expect(pirmas.error).toBeNull();
    expect(antras.error).toBeNull();
    expect(antras.data).toBe(id);
    const { data: atsiskaitymai } = await admin.from("atsiskaitymas").select("id").eq("kelione_id", k);
    expect(atsiskaitymai).toEqual([{ id }]);
    // Svetimo atsiskaitymo id panaudoti negalima
    const svetimas = await ona.rpc("pazymeti_atsiskaityma", { ...laukai, p_gavejas_id: PASKYROS.jonas.id });
    expect(svetimas.error?.hint).toBe("ne_jusu_atsiskaitymas");

    // Kelionė tuo pačiu pavadinimu tam pačiam organizatoriui
    const pavadinimas = `Dublikatas ${Date.now()}`;
    const keliones = await Promise.all([
      jonas.rpc("sukurti_kelione", { p_pavadinimas: pavadinimas }),
      jonas.rpc("sukurti_kelione", { p_pavadinimas: pavadinimas.toUpperCase() }),
    ]);
    expect(keliones.filter((r) => r.error?.code === "23505")).toHaveLength(1);
  });

  test("TA18 Kryptį siūlyti po išrinkimo neleidžiama", async () => {
    const ona = await kaip("ona");
    const { error } = await ona
      .from("pasiulymas")
      .insert({ kelione_id: KELIONES.roma, tipas: "kryptis", reiksme: "Paryžius" });
    expect(error?.hint).toBe("kryptis_isrinkta");

    // Datos dar renkamos – jas siūlyti galima
    const datos = await ona
      .from("pasiulymas")
      .insert({ kelione_id: KELIONES.roma, tipas: "datos", reiksme: "2027-08-01/2027-08-05" });
    expect(datos.error).toBeNull();
  });

  test("TA20 Pasiūlymą keičia ir ištrina tik autorius, kol balsuojama", async () => {
    const kelione = await naujaKelione("jonas", ["ona", "tomas"]);
    const id = await pasiulyti("ona", kelione, { tipas: "vieta", reiksme: "Trastevere", diena: 2 });

    // Svetimas keitimas nieko nepakeičia
    const svetimas = await (await kaip("tomas")).from("pasiulymas").update({ reiksme: "Kita" }).eq("id", id).select();
    expect(svetimas.data ?? []).toEqual([]);

    const ona = await kaip("ona");
    const savas = await ona.from("pasiulymas").update({ diena: 3, komentaras: "Vakare" }).eq("id", id).select();
    expect(savas.data).toHaveLength(1);

    const istrintas = await ona.from("pasiulymas").update({ busena: "istrintas" }).eq("id", id).select();
    expect(istrintas.data?.[0].busena).toBe("istrintas");

    // Ištrinto pasiūlymo nebegalima nei keisti, nei už jį balsuoti
    const veliau = await ona.from("pasiulymas").update({ reiksme: "Vėl" }).eq("id", id).select();
    expect(veliau.data ?? []).toEqual([]);
    const balsas = await (await kaip("jonas")).rpc("balsuoti", { p_pasiulymas_id: id, p_reiksme: "uz" });
    expect(balsas.error?.hint).toBe("balsavimas_baigtas");
  });
});

describe("Išlaidos keitimas", () => {
  test("TA32 Tomas negali pakeisti Onos išlaidos, Ona – gali", async () => {
    const { data: islaida } = await admin
      .from("islaida")
      .select("id")
      .eq("kelione_id", KELIONES.roma)
      .eq("aprasymas", "Skrydžio bilietai")
      .single();
    const dalyviai = [PASKYROS.jonas.id, PASKYROS.ona.id, PASKYROS.tomas.id];
    const keitimas = {
      p_islaida_id: islaida!.id,
      p_kelione_id: KELIONES.roma,
      p_mokejo_id: PASKYROS.ona.id,
      p_suma: 270,
      p_aprasymas: "Skrydžio bilietai",
      p_data: "2026-11-12",
      p_dalyviai: dalyviai,
    };

    const tomas = await kaip("tomas");
    const tiesiogiai = await tomas.from("islaida").update({ suma: 270 }).eq("id", islaida!.id).select();
    expect(tiesiogiai.error?.code).toBe("42501"); // išlaidos keičiamos tik per issaugoti_islaida()
    const trynimas = await tomas.from("islaida").delete().eq("id", islaida!.id).select();
    expect(trynimas.data ?? []).toEqual([]);
    const perFunkcija = await tomas.rpc("issaugoti_islaida", keitimas);
    expect(perFunkcija.error?.code).toBe("42501");

    let { data: dabar } = await admin.from("islaida").select("suma").eq("id", islaida!.id).single();
    expect(Number(dabar!.suma)).toBe(240);

    const ona = await kaip("ona");
    const onosKeitimas = await ona.rpc("issaugoti_islaida", keitimas);
    expect(onosKeitimas.error).toBeNull();
    ({ data: dabar } = await admin.from("islaida").select("suma").eq("id", islaida!.id).single());
    expect(Number(dabar!.suma)).toBe(270);

    // Suvestinė perskaičiuota: kiekvienam iš trijų tenka po 90,00 €
    const b = await balansai(KELIONES.roma);
    expect(b[PASKYROS.ona.id]).toBe(82); // 270 − 80 − 90 − 18
    expect(Object.values(b).reduce((s, x) => s + x, 0)).toBeCloseTo(0, 2);
  });
});
