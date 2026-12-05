// Išlaidos, balansai ir atsiskaitymai duomenų bazėje (TS19–TS23).
import { beforeEach, describe, expect, test } from "vitest";
import { centais, nariuTvarka, type Islaida } from "@/lib/islaidos";
import { balansaiCentais, type Atsiskaitymas } from "@/lib/skolos";
import { admin, atkurti, balansai, kaip, KELIONES, naujaKelione, PASKYROS } from "./pagalba";

// Prieš kiekvieną testą – demonstraciniai duomenys iš naujo, kad testai nepriklausytų nuo tvarkos
beforeEach(atkurti);

const { jonas, ona, tomas, egle } = PASKYROS;

describe("Išlaidų dalijimas ir balansai", () => {
  test("TA33 Demonstracinių duomenų balansai: +142, +62, −26, −178, suma 0", async () => {
    const b = await balansai(KELIONES.roma);
    expect(b).toEqual({ [jonas.id]: 142, [ona.id]: 62, [egle.id]: -26, [tomas.id]: -178 });

    // Tą patį vaizdą narys mato per RLS
    const { data } = await (await kaip("egle"))
      .from("nariu_balansai")
      .select("naudotojas_id, balansas")
      .eq("kelione_id", KELIONES.roma);
    expect(data).toHaveLength(4);
  });

  test("TA33 Suvestinė TypeScript'e (lib/skolos.ts) sutampa su DB vaizdu nariu_balansai", async () => {
    const [{ data: nariai }, { data: islaidos }, { data: atsiskaitymai }] = await Promise.all([
      admin.from("naryste").select("naudotojas_id, prisijungimo_data").eq("kelione_id", KELIONES.roma),
      admin.from("islaida").select("id, mokejo_id, ivede_id, suma, aprasymas, data, islaidos_dalis(naudotojas_id, suma)").eq("kelione_id", KELIONES.roma),
      admin.from("atsiskaitymas").select("id, moketojas_id, gavejas_id, suma, busena, data").eq("kelione_id", KELIONES.roma),
    ]);
    const tvarka = nariuTvarka(nariai!.map((n) => ({ naudotojasId: n.naudotojas_id, prisijungimoData: n.prisijungimo_data }))).map((n) => n.naudotojasId);
    const ts = balansaiCentais(
      tvarka,
      islaidos!.map(
        (x): Islaida => ({
          id: x.id,
          mokejoId: x.mokejo_id,
          ivedeId: x.ivede_id,
          centai: centais(x.suma),
          aprasymas: x.aprasymas,
          data: x.data,
          dalys: x.islaidos_dalis.map((d: { naudotojas_id: string; suma: number }) => ({ naudotojasId: d.naudotojas_id, centai: centais(d.suma) })),
        }),
      ),
      atsiskaitymai!.map(
        (a): Atsiskaitymas => ({ id: a.id, moketojasId: a.moketojas_id, gavejasId: a.gavejas_id, centai: centais(a.suma), busena: a.busena, data: a.data }),
      ),
    );
    const db = await balansai(KELIONES.roma);
    expect(Object.fromEntries([...ts].map(([id, c]) => [id, c / 100]))).toEqual(db);
  });

  test("TA30 100,00 € / 3 = 33,34 + 33,33 + 33,33 (likęs centas – anksčiausiai prisijungusiam)", async () => {
    const k = await naujaKelione("jonas", ["ona", "tomas"]);
    const { data: id, error } = await (await kaip("ona")).rpc("issaugoti_islaida", {
      p_islaida_id: null,
      p_kelione_id: k,
      p_mokejo_id: ona.id,
      p_suma: 100,
      p_aprasymas: "Vakarienė",
      p_data: "2026-12-01",
      p_dalyviai: [tomas.id, ona.id, jonas.id],
    });
    expect(error).toBeNull();
    const { data: dalys } = await admin.from("islaidos_dalis").select("naudotojas_id, suma").eq("islaida_id", id);
    const pagalNari = Object.fromEntries(dalys!.map((d) => [d.naudotojas_id, Number(d.suma)]));
    expect(pagalNari).toEqual({ [jonas.id]: 33.34, [ona.id]: 33.33, [tomas.id]: 33.33 });

    const { data: islaida } = await admin.from("islaida").select("ivede_id").eq("id", id).single();
    expect(islaida!.ivede_id).toBe(ona.id);
  });

  test("TA29 Išlaidos negalima dalyti su ne nariu", async () => {
    const { error } = await (await kaip("jonas")).rpc("issaugoti_islaida", {
      p_islaida_id: null,
      p_kelione_id: KELIONES.roma,
      p_mokejo_id: jonas.id,
      p_suma: 10,
      p_aprasymas: "Kava",
      p_data: "2026-12-01",
      p_dalyviai: [jonas.id, PASKYROS.lina.id],
    });
    expect(error?.hint).toBe("netinkami_dalyviai");
  });
});

describe("Atsiskaitymai", () => {
  test("TA34 Dalinis grąžinimas: daugiau nei likusi skola pažymėti neleidžiama", async () => {
    const eg = await kaip("egle");
    const pirmas = await eg.rpc("pazymeti_atsiskaityma", { p_kelione_id: KELIONES.roma, p_gavejas_id: ona.id, p_suma: 10 });
    expect(pirmas.error).toBeNull();
    const antras = await eg.rpc("pazymeti_atsiskaityma", { p_kelione_id: KELIONES.roma, p_gavejas_id: ona.id, p_suma: 20 });
    expect(antras.error?.hint).toBe("per_didele_suma"); // liko tik 16,00 €

    const { data } = await admin.from("atsiskaitymas").select("busena, suma").eq("id", pirmas.data).single();
    expect(data).toEqual({ busena: "laukia", suma: 10 });
  });

  test("TA36 Svetimo atsiskaitymo patvirtinti negalima; atmestas skolos nekeičia", async () => {
    // Eglė pažymi, kad grąžino Onai 10,00 € (laukia Onos patvirtinimo)
    const { data: id, error: pazymejimas } = await (await kaip("egle")).rpc("pazymeti_atsiskaityma", {
      p_kelione_id: KELIONES.roma,
      p_gavejas_id: ona.id,
      p_suma: 10,
    });
    expect(pazymejimas).toBeNull();
    const laukiantis = { id: id as string };

    const jono = await (await kaip("jonas")).rpc("atsakyti_i_atsiskaityma", {
      p_atsiskaitymas_id: laukiantis!.id,
      p_patvirtinti: true,
    });
    expect(jono.error?.code).toBe("42501");
    // Tiesiai lentelėje keisti irgi negalima
    const tiesiogiai = await (await kaip("egle")).from("atsiskaitymas").update({ busena: "patvirtintas" }).eq("id", laukiantis!.id);
    expect(tiesiogiai.error?.code).toBe("42501");

    const onos = await (await kaip("ona")).rpc("atsakyti_i_atsiskaityma", {
      p_atsiskaitymas_id: laukiantis!.id,
      p_patvirtinti: false,
    });
    expect(onos.error).toBeNull();
    const { data } = await admin.from("atsiskaitymas").select("busena").eq("id", laukiantis!.id).single();
    expect(data!.busena).toBe("atmestas");
    expect((await balansai(KELIONES.roma))[egle.id]).toBe(-26);

    // Į jau atsakytą atsiskaitymą antrą kartą atsakyti negalima
    const vel = await (await kaip("ona")).rpc("atsakyti_i_atsiskaityma", {
      p_atsiskaitymas_id: laukiantis!.id,
      p_patvirtinti: true,
    });
    expect(vel.error?.hint).toBe("jau_atsakyta");
  });

  test("TA35 Jonas patvirtina Tomo atsiskaitymą: Tomas −36,00, Jonas 0,00", async () => {
    const { data: tomo } = await admin
      .from("atsiskaitymas")
      .select("id")
      .eq("kelione_id", KELIONES.roma)
      .eq("moketojas_id", tomas.id)
      .single();
    const { error } = await (await kaip("jonas")).rpc("atsakyti_i_atsiskaityma", {
      p_atsiskaitymas_id: tomo!.id,
      p_patvirtinti: true,
    });
    expect(error).toBeNull();
    const b = await balansai(KELIONES.roma);
    expect(b[tomas.id]).toBe(-36);
    expect(b[jonas.id]).toBe(0);
  });
});

describe("Išlaidos keitimas ir apribojimai", () => {
  test("TA32 Ona keičia savo išlaidą, Tomas jos keisti ir ištrinti negali", async () => {
    const { data: skrydis } = await admin
      .from("islaida")
      .select("id")
      .eq("kelione_id", KELIONES.roma)
      .eq("aprasymas", "Skrydžio bilietai")
      .single();
    const laukai = {
      p_islaida_id: skrydis!.id,
      p_kelione_id: KELIONES.roma,
      p_mokejo_id: ona.id,
      p_suma: 270,
      p_aprasymas: "Skrydžio bilietai",
      p_data: "2026-11-12",
      p_dalyviai: [jonas.id, ona.id, tomas.id],
    };

    // Tomas – ne įvedęs narys: nei per funkciją, nei tiesiai lentelėje
    const tomo = await (await kaip("tomas")).rpc("issaugoti_islaida", laukai);
    expect(tomo.error?.hint).toBe("ne_jusu_islaida");
    const tiesiogiai = await (await kaip("tomas")).from("islaida").update({ suma: 1 }).eq("id", skrydis!.id).select("id");
    expect(tiesiogiai.data ?? []).toEqual([]);
    const trynimas = await (await kaip("tomas")).from("islaida").delete().eq("id", skrydis!.id).select("id");
    expect(trynimas.data).toEqual([]);

    // Ona – gali; dalys ir balansai perskaičiuojami (270 / 3 = 90)
    const onos = await (await kaip("ona")).rpc("issaugoti_islaida", laukai);
    expect(onos.error).toBeNull();
    expect(onos.data).toBe(skrydis!.id);
    const { data: dalys } = await admin.from("islaidos_dalis").select("suma").eq("islaida_id", skrydis!.id);
    expect(dalys!.map((d) => Number(d.suma))).toEqual([90, 90, 90]);
    const b = await balansai(KELIONES.roma);
    expect(b[ona.id]).toBe(82); // 270 − 90 − 18 − 80
    expect(Object.values(b).reduce((s, x) => s + x, 0)).toBeCloseTo(0, 2);
  });

  test("TA52 Suma 0 atmetama, o dvigubas išsaugojimas su tuo pačiu id sukuria vieną išlaidą", async () => {
    const k = await naujaKelione("jonas", ["ona"]);
    const jono = await kaip("jonas");
    const laukai = {
      p_kelione_id: k,
      p_mokejo_id: jonas.id,
      p_aprasymas: "Vakarienė",
      p_data: "2026-12-04",
      p_dalyviai: [jonas.id, ona.id],
    };

    const nulis = await jono.rpc("issaugoti_islaida", { ...laukai, p_islaida_id: null, p_suma: 0 });
    expect(nulis.error?.hint).toBe("netinkama_suma");
    // Tiesiai į lentelę įrašyti negalima (tik per funkciją), o CHECK suma > 0 saugo bet kuriuo atveju
    const tiesiogiai = await jono.from("islaida").insert({ kelione_id: k, mokejo_id: jonas.id, ivede_id: jonas.id, suma: 0, aprasymas: "Nulis" });
    expect(tiesiogiai.error).not.toBeNull();
    const adminu = await admin.from("islaida").insert({ kelione_id: k, mokejo_id: jonas.id, ivede_id: jonas.id, suma: 0, aprasymas: "Nulis" });
    expect(adminu.error?.code).toBe("23514");

    // Du tokie pat pateikimai vienu metu (dvigubas paspaudimas) – viena išlaida
    const id = crypto.randomUUID();
    const [pirmas, antras] = await Promise.all([
      jono.rpc("issaugoti_islaida", { ...laukai, p_islaida_id: id, p_suma: 45.5 }),
      jono.rpc("issaugoti_islaida", { ...laukai, p_islaida_id: id, p_suma: 45.5 }),
    ]);
    expect(pirmas.error).toBeNull();
    expect(antras.error).toBeNull();
    const { data: islaidos } = await admin.from("islaida").select("id, suma").eq("kelione_id", k);
    expect(islaidos).toEqual([{ id, suma: 45.5 }]);
    const { data: dalys } = await admin.from("islaidos_dalis").select("suma").eq("islaida_id", id);
    expect(dalys!.map((d) => Number(d.suma)).sort()).toEqual([22.75, 22.75]);

    // Svetimas id (kitos kelionės išlaida) – nerandama
    const { data: roma } = await admin.from("islaida").select("id").eq("kelione_id", KELIONES.roma).limit(1).single();
    const svetima = await jono.rpc("issaugoti_islaida", { ...laukai, p_islaida_id: roma!.id, p_suma: 1 });
    expect(svetima.error?.hint).toBe("islaida_nerasta");
  });
});
