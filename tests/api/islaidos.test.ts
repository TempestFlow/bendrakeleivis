// Išlaidos, balansai ir atsiskaitymai duomenų bazėje (TS19–TS23).
import { beforeAll, describe, expect, test } from "vitest";
import { admin, atkurti, balansai, kaip, KELIONES, naujaKelione, PASKYROS } from "./pagalba";

beforeAll(atkurti);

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
    const { data: laukiantis } = await admin
      .from("atsiskaitymas")
      .select("id")
      .eq("kelione_id", KELIONES.roma)
      .eq("moketojas_id", egle.id)
      .eq("gavejas_id", ona.id)
      .eq("busena", "laukia")
      .single();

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
