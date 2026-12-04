// Demonstracinių duomenų atkūrimas (`npm run seed` ir testų paruošimas).
// Atkuria maketų būseną: paskyras, „Kelionę į Romą“, „Savaitgalį prie jūros“ ir
// užbaigtą „Kelionę į Rygą“. Galima leisti kelis kartus – pirmiausia ištrinama,
// kas liko nuo ankstesnio karto, todėl rezultatas visada tas pats.
//
// Naudojamas slaptas serverio raktas (service_role), nes paskyras reikia kurti
// per Auth administratoriaus API, o istorinius įrašus (pvz., jau priimtus
// pasiūlymus) – įrašyti tiesiogiai, apeinant RLS.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  DEMO_EL_PASTAI,
  DEMO_ID,
  DEMO_SLAPTAZODIS,
  KELIONES,
  PASKYROS,
  PETRO_BLOKAVIMO_DATA,
  ROMOS_KVIETIMO_KODAS,
} from "./duomenys";

export function sukurtiAdminKlienta(): SupabaseClient {
  const adresas = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const raktas = process.env.SUPABASE_SECRET_KEY;
  if (!adresas || !raktas) {
    throw new Error(
      "Trūksta NEXT_PUBLIC_SUPABASE_URL arba SUPABASE_SECRET_KEY. Nukopijuokite .env.example į .env.local ir įrašykite raktus (npx supabase status).",
    );
  }
  return createClient(adresas, raktas, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// ---------------------------------------------------------------------
// Laikas. Visi demonstraciniai laikai nurodyti Lietuvos laiku.
// ---------------------------------------------------------------------

/** Kiek minučių Vilniaus laikas lenkia UTC tuo momentu (vasarą 180, žiemą 120). */
function vilniausPoslinkis(momentas: Date): number {
  const dalis = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Vilnius",
    timeZoneName: "longOffset",
  })
    .formatToParts(momentas)
    .find((d) => d.type === "timeZoneName")!.value; // pvz., „GMT+02:00“
  const [, zenklas, val, min] = /GMT([+-])(\d{2}):(\d{2})/.exec(dalis)!;
  return (zenklas === "-" ? -1 : 1) * (Number(val) * 60 + Number(min));
}

/** „2026-11-10 10:00“ Lietuvos laiku → ISO laikas UTC. */
export function lt(vietinis: string): string {
  const [data, laikas] = vietinis.split(" ");
  const spejimas = new Date(`${data}T${laikas ?? "12:00"}:00Z`);
  return new Date(spejimas.getTime() - vilniausPoslinkis(spejimas) * 60_000).toISOString();
}

/**
 * „Šiandienos“ data pokalbiui ir naujausiam pasiūlymui (makete – 10:40–10:52).
 * Jei dabar dar nėra 11 val., imama vakarykštė diena, kad žinutės nebūtų ateityje.
 */
function demonstracineDiena(): string {
  const dabar = new Date();
  const valanda = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vilnius", hour: "2-digit", hour12: false }).format(dabar),
  );
  const diena = valanda >= 11 ? dabar : new Date(dabar.getTime() - 24 * 3600_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Vilnius" }).format(diena);
}

// ---------------------------------------------------------------------
// Pagalbinės funkcijos
// ---------------------------------------------------------------------

type Rezultatas = { error: { message: string } | null };

function tikrinti(rezultatas: Rezultatas, ka: string): void {
  if (rezultatas.error) {
    throw new Error(`Nepavyko: ${ka} – ${rezultatas.error.message}`);
  }
}

async function iterpti(admin: SupabaseClient, lentele: string, eilutes: object | object[]) {
  // defaultToNull: false – jei kai kurioje eilutėje lauko nėra, naudojama
  // stulpelio numatytoji reikšmė (pvz., busena = 'matoma'), o ne NULL.
  tikrinti(await admin.from(lentele).insert(eilutes, { defaultToNull: false }), `įrašyti į ${lentele}`);
}

/** Atsitiktinis 16 simbolių kodas antrai kelionei (Romos kodas – fiksuotas). */
function atsitiktinisKodas(): string {
  const raides = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const baitai = crypto.getRandomValues(new Uint32Array(16));
  return Array.from(baitai, (b) => raides[b % raides.length]).join("");
}

// ---------------------------------------------------------------------
// 1. Valymas
// ---------------------------------------------------------------------

async function istrintiSenus(admin: SupabaseClient): Promise<void> {
  // Naudotojų id: fiksuoti ir (jei kas nors užsiregistravo ranka) rasti pagal el. paštą.
  const { data: pagalPasta, error } = await admin
    .from("naudotojas")
    .select("id")
    .in("el_pastas", DEMO_EL_PASTAI);
  if (error) throw new Error(`Nepavyko rasti senų paskyrų – ${error.message}`);
  const idai = [...new Set([...DEMO_ID, ...(pagalPasta ?? []).map((n) => n.id as string)])];

  // Visos kelionės, kuriose dalyvauja demonstracinės paskyros (ir testų sukurtos).
  // Ištrynus kelionę, kaskada ištrina jos narystes, pasiūlymus, balsus, išlaidas ir t. t.
  const { data: narystes } = await admin.from("naryste").select("kelione_id").in("naudotojas_id", idai);
  const keliones = [
    ...new Set([...Object.values(KELIONES), ...(narystes ?? []).map((n) => n.kelione_id as string)]),
  ];
  tikrinti(await admin.from("kelione").delete().in("id", keliones), "ištrinti keliones");
  tikrinti(await admin.from("kelione").delete().in("organizatorius_id", idai), "ištrinti keliones");

  // Auth paskyros (pagal id ir pagal el. paštą).
  const { data: sarasas } = await admin.auth.admin.listUsers({ perPage: 1000 });
  for (const naudotojas of sarasas?.users ?? []) {
    if (idai.includes(naudotojas.id) || DEMO_EL_PASTAI.includes(naudotojas.email ?? "")) {
      tikrinti(await admin.auth.admin.deleteUser(naudotojas.id), `ištrinti ${naudotojas.email}`);
      idai.push(naudotojas.id);
    }
  }

  tikrinti(await admin.from("naudotojas").delete().in("id", idai), "ištrinti naudotojus");
}

// ---------------------------------------------------------------------
// 2. Paskyros
// ---------------------------------------------------------------------

async function sukurtiPaskyras(admin: SupabaseClient): Promise<void> {
  for (const paskyra of Object.values(PASKYROS)) {
    if (paskyra.elPastas === null) {
      // Ištrinta paskyra: auth įrašo nebėra, lieka tik „Buvęs narys“ (P2).
      await iterpti(admin, "naudotojas", {
        id: paskyra.id,
        vardas: paskyra.vardas,
        el_pastas: null,
        busena: "istrinta",
        registracijos_data: lt(paskyra.registracija),
      });
      continue;
    }

    // Auth paskyra; įrašą „naudotojas“ sukuria DB trigeris sukurti_naudotoja().
    tikrinti(
      await admin.auth.admin.createUser({
        id: paskyra.id,
        email: paskyra.elPastas,
        password: DEMO_SLAPTAZODIS,
        email_confirm: true,
        user_metadata: { vardas: paskyra.vardas },
      }),
      `sukurti paskyrą ${paskyra.elPastas}`,
    );

    tikrinti(
      await admin
        .from("naudotojas")
        .update({
          registracijos_data: lt(paskyra.registracija),
          paskutinis_prisijungimas: paskyra.paskutinisPrisijungimas ? lt(paskyra.paskutinisPrisijungimas) : null,
          sistemos_role: paskyra === PASKYROS.admin ? "administratorius" : "naudotojas",
        })
        .eq("id", paskyra.id),
      `atnaujinti ${paskyra.elPastas}`,
    );
  }

  // Petras užblokuotas: būsena DB ir draudimas prisijungti Auth tarnyboje.
  tikrinti(
    await admin
      .from("naudotojas")
      .update({ busena: "uzblokuota", blokavimo_data: lt(PETRO_BLOKAVIMO_DATA) })
      .eq("id", PASKYROS.petras.id),
    "užblokuoti Petrą",
  );
  tikrinti(
    await admin.auth.admin.updateUserById(PASKYROS.petras.id, { ban_duration: "876000h" }),
    "užblokuoti Petrą (Auth)",
  );
}

// ---------------------------------------------------------------------
// 3. „Kelionė į Romą“ – pagrindinė maketų kelionė
// ---------------------------------------------------------------------

async function sukurtiRoma(admin: SupabaseClient, siandien: string): Promise<void> {
  const { jonas, ona, tomas, egle } = PASKYROS;
  const k = KELIONES.roma;

  // Kryptis pradžioje neišrinkta – ji „išrenkama“ žemiau, kaip balsuojant.
  await iterpti(admin, "kelione", { id: k, pavadinimas: "Kelionė į Romą", organizatorius_id: jonas.id });

  // Narių tvarka svarbi išlaidų centų paskirstymui (prisijungimo data).
  await iterpti(admin, "naryste", [
    { kelione_id: k, naudotojas_id: jonas.id, role: "organizatorius", prisijungimo_data: lt("2026-11-01 10:00") },
    { kelione_id: k, naudotojas_id: ona.id, role: "dalyvis", prisijungimo_data: lt("2026-11-01 12:30") },
    { kelione_id: k, naudotojas_id: tomas.id, role: "dalyvis", prisijungimo_data: lt("2026-11-02 09:15") },
    { kelione_id: k, naudotojas_id: egle.id, role: "dalyvis", prisijungimo_data: lt("2026-11-02 19:40") },
  ]);

  await iterpti(admin, "kvietimas", {
    kelione_id: k,
    kodas: ROMOS_KVIETIMO_KODAS,
    galiojimo_data: new Date(Date.now() + 7 * 24 * 3600_000).toISOString(),
  });

  // Pasiūlymai: [id, autorius, tipas, reikšmė, diena, platuma, ilguma, būsena, sukurta, komentaras]
  type P = {
    id: string; autorius: string; tipas: "vieta" | "kryptis" | "datos"; reiksme: string;
    diena?: number; vieta?: [number, number]; busena: string; sukurta: string; komentaras?: string;
    uz: string[]; pries?: string[];
  };
  const pid = (n: number) => `00000000-0000-4000-a000-${n.toString().padStart(12, "0")}`;
  const pasiulymai: P[] = [
    // Kryptis: Roma 3, Barselona 1 → Roma išrinkta
    { id: pid(1), autorius: jonas.id, tipas: "kryptis", reiksme: "Roma", busena: "priimtas", sukurta: "2026-11-03 18:00", uz: [jonas.id, ona.id, tomas.id] },
    { id: pid(2), autorius: egle.id, tipas: "kryptis", reiksme: "Barselona", busena: "atmestas", sukurta: "2026-11-03 19:20", uz: [egle.id] },
    // Datos: renkamos, Jonas dar nebalsavo
    { id: pid(3), autorius: ona.id, tipas: "datos", reiksme: "2027-06-10/2027-06-17", busena: "balsuojama", sukurta: "2026-11-20 17:00", uz: [ona.id, tomas.id] },
    { id: pid(4), autorius: egle.id, tipas: "datos", reiksme: "2027-07-01/2027-07-08", busena: "balsuojama", sukurta: "2026-11-21 08:30", uz: [egle.id] },
    // Priimtos vietos (jau dienų plane)
    { id: pid(5), autorius: egle.id, tipas: "vieta", reiksme: "Trevi fontanas", diena: 1, vieta: [41.900932, 12.483313], busena: "priimtas", sukurta: "2026-11-15 20:00", uz: [jonas.id, ona.id, tomas.id, egle.id] },
    { id: pid(6), autorius: tomas.id, tipas: "vieta", reiksme: "Ispaniški laiptai", diena: 1, vieta: [41.905991, 12.482775], busena: "priimtas", sukurta: "2026-11-16 12:10", uz: [jonas.id, tomas.id, egle.id], pries: [ona.id] },
    { id: pid(7), autorius: jonas.id, tipas: "vieta", reiksme: "Navonos aikštė", diena: 1, vieta: [41.898976, 12.473074], busena: "priimtas", sukurta: "2026-11-17 09:45", uz: [jonas.id, ona.id, tomas.id, egle.id] },
    { id: pid(8), autorius: ona.id, tipas: "vieta", reiksme: "Panteonas", diena: 2, vieta: [41.898614, 12.476869], busena: "priimtas", sukurta: "2026-11-18 21:30", uz: [jonas.id, ona.id, tomas.id, egle.id] },
    // Atmesta: už 1, prieš 3
    { id: pid(9), autorius: tomas.id, tipas: "vieta", reiksme: "Vakarinė ekskursija motoroleriais", diena: 2, busena: "atmestas", sukurta: "2026-11-19 22:05", uz: [tomas.id], pries: [jonas.id, ona.id, egle.id] },
    // Balsuojamos
    { id: pid(10), autorius: jonas.id, tipas: "vieta", reiksme: "Vatikano muziejai", diena: 3, vieta: [41.906487, 12.453641], busena: "balsuojama", sukurta: "2026-12-02 19:30", uz: [jonas.id], pries: [tomas.id] },
    { id: pid(11), autorius: ona.id, tipas: "vieta", reiksme: "Koliziejus", diena: 2, vieta: [41.890210, 12.492231], busena: "balsuojama", sukurta: `${siandien} 10:40`, komentaras: "Bilietus geriau pirkti iš anksto.", uz: [ona.id, tomas.id] },
  ];

  await iterpti(
    admin,
    "pasiulymas",
    pasiulymai.map((p) => ({
      id: p.id,
      kelione_id: k,
      autorius_id: p.autorius,
      tipas: p.tipas,
      reiksme: p.reiksme,
      komentaras: p.komentaras ?? null,
      platuma: p.vieta?.[0] ?? null,
      ilguma: p.vieta?.[1] ?? null,
      diena: p.diena ?? null,
      busena: p.busena,
      sukurta: lt(p.sukurta),
    })),
  );
  await iterpti(
    admin,
    "balsas",
    pasiulymai.flatMap((p) => [
      ...p.uz.map((n) => ({ pasiulymas_id: p.id, naudotojas_id: n, reiksme: "uz" })),
      ...(p.pries ?? []).map((n) => ({ pasiulymas_id: p.id, naudotojas_id: n, reiksme: "pries" })),
    ]),
  );

  // Kryptis išrinkta balsuojant (Roma 3 : Barselona 1).
  tikrinti(await admin.from("kelione").update({ kryptis: "Roma" }).eq("id", k), "nustatyti kryptį");

  await iterpti(admin, "dienu_plano_irasas", [
    { kelione_id: k, pasiulymas_id: pid(5), diena: 1, eiles_nr: 1, vieta: "Trevi fontanas", laikas: "09:00" },
    { kelione_id: k, pasiulymas_id: pid(6), diena: 1, eiles_nr: 2, vieta: "Ispaniški laiptai", laikas: "11:00" },
    { kelione_id: k, pasiulymas_id: pid(7), diena: 1, eiles_nr: 3, vieta: "Navonos aikštė", laikas: "15:00" },
    { kelione_id: k, pasiulymas_id: pid(8), diena: 2, eiles_nr: 1, vieta: "Panteonas", laikas: "10:00" },
  ]);

  // Išlaidos. Dalys – kaip apskaičiuotų issaugoti_islaida() (lygiai, centais).
  const iid = (n: number) => `00000000-0000-4000-b000-${n.toString().padStart(12, "0")}`;
  await iterpti(admin, "islaida", [
    { id: iid(1), kelione_id: k, mokejo_id: jonas.id, ivede_id: jonas.id, suma: 320, aprasymas: "Apgyvendinimas", data: "2026-11-10" },
    { id: iid(2), kelione_id: k, mokejo_id: ona.id, ivede_id: ona.id, suma: 240, aprasymas: "Skrydžio bilietai", data: "2026-11-12" },
    { id: iid(3), kelione_id: k, mokejo_id: egle.id, ivede_id: egle.id, suma: 72, aprasymas: "Bilietai į Koliziejų", data: "2026-11-14" },
  ]);
  const visi = [jonas.id, ona.id, tomas.id, egle.id];
  await iterpti(admin, "islaidos_dalis", [
    ...visi.map((n) => ({ islaida_id: iid(1), naudotojas_id: n, suma: 80 })),
    ...[jonas.id, ona.id, tomas.id].map((n) => ({ islaida_id: iid(2), naudotojas_id: n, suma: 80 })),
    ...visi.map((n) => ({ islaida_id: iid(3), naudotojas_id: n, suma: 18 })),
  ]);

  // Tomas pažymėjo, kad grąžino Jonui 142,00 € – laukia Jono patvirtinimo.
  await iterpti(admin, "atsiskaitymas", {
    kelione_id: k, moketojas_id: tomas.id, gavejas_id: jonas.id, suma: 142,
    data: lt("2026-12-03 19:10"), busena: "laukia",
  });

  await iterpti(admin, "rezervacijos_nuoroda", [
    { kelione_id: k, pavadinimas: "Apgyvendinimas – Via Nazionale 12", nuoroda: "https://www.booking.com/hotel/it/via-nazionale-12.lt.html" },
    { kelione_id: k, pavadinimas: "Skrydis Vilnius–Roma", nuoroda: "https://www.ryanair.com/lt/lt" },
  ]);

  await iterpti(admin, "pokalbio_zinute", [
    { kelione_id: k, autorius_id: ona.id, tekstas: "Gal 2 dieną einame į Koliziejų? Pridėjau pasiūlymą.", issiusta: lt(`${siandien} 10:42`) },
    { kelione_id: k, autorius_id: tomas.id, tekstas: "Puiku, jau balsavau „už“.", issiusta: lt(`${siandien} 10:45`) },
    { kelione_id: k, autorius_id: jonas.id, tekstas: "Apgyvendinimą užsakiau – nuorodą įdėjau apžvalgoje.", issiusta: lt(`${siandien} 10:47`) },
    { kelione_id: k, autorius_id: egle.id, tekstas: "Gal vis dėlto birželio pradžioje?", issiusta: lt(`${siandien} 10:50`), busena: "istrinta" },
    { kelione_id: k, autorius_id: egle.id, tekstas: "Aš už liepos datas – birželį dirbu.", issiusta: lt(`${siandien} 10:52`) },
  ]);
}

// ---------------------------------------------------------------------
// 4. „Savaitgalis prie jūros“ – Jonas dalyvis, kryptis ir datos renkamos
// ---------------------------------------------------------------------

async function sukurtiJura(admin: SupabaseClient): Promise<void> {
  const { lina, mantas, ruta, agne, jonas } = PASKYROS;
  const k = KELIONES.jura;

  await iterpti(admin, "kelione", { id: k, pavadinimas: "Savaitgalis prie jūros", organizatorius_id: lina.id });
  await iterpti(admin, "naryste", [
    { kelione_id: k, naudotojas_id: lina.id, role: "organizatorius", prisijungimo_data: lt("2026-11-20 18:00") },
    { kelione_id: k, naudotojas_id: mantas.id, role: "dalyvis", prisijungimo_data: lt("2026-11-20 19:10") },
    { kelione_id: k, naudotojas_id: ruta.id, role: "dalyvis", prisijungimo_data: lt("2026-11-21 08:45") },
    { kelione_id: k, naudotojas_id: agne.id, role: "dalyvis", prisijungimo_data: lt("2026-11-21 12:00") },
    { kelione_id: k, naudotojas_id: jonas.id, role: "dalyvis", prisijungimo_data: lt("2026-11-22 20:30") },
  ]);
  await iterpti(admin, "kvietimas", {
    kelione_id: k,
    kodas: atsitiktinisKodas(),
    galiojimo_data: new Date(Date.now() + 7 * 24 * 3600_000).toISOString(),
  });

  const pid = (n: number) => `00000000-0000-4000-a000-0000000001${n.toString().padStart(2, "0")}`;
  await iterpti(admin, "pasiulymas", [
    { id: pid(1), kelione_id: k, autorius_id: lina.id, tipas: "kryptis", reiksme: "Palanga", sukurta: lt("2026-11-23 18:00") },
    { id: pid(2), kelione_id: k, autorius_id: ruta.id, tipas: "kryptis", reiksme: "Nida", sukurta: lt("2026-11-23 19:30") },
    { id: pid(3), kelione_id: k, autorius_id: mantas.id, tipas: "datos", reiksme: "2027-05-14/2027-05-16", sukurta: lt("2026-11-24 09:00") },
  ]);
  // Jonas jau balsavo ir už kryptį, ir už datas – jam čia nieko nelaukia, todėl
  // varpelis rodo 3, kaip 11 ir 14 maketuose. Agnė dėl krypties dar nebalsavo,
  // todėl kryptis tebėra renkama (Palanga 3, Nida 1, balsavo 4 iš 5).
  await iterpti(admin, "balsas", [
    { pasiulymas_id: pid(1), naudotojas_id: lina.id, reiksme: "uz" },
    { pasiulymas_id: pid(1), naudotojas_id: mantas.id, reiksme: "uz" },
    { pasiulymas_id: pid(1), naudotojas_id: jonas.id, reiksme: "uz" },
    { pasiulymas_id: pid(2), naudotojas_id: ruta.id, reiksme: "uz" },
    { pasiulymas_id: pid(3), naudotojas_id: mantas.id, reiksme: "uz" },
    { pasiulymas_id: pid(3), naudotojas_id: jonas.id, reiksme: "uz" },
  ]);
}

// ---------------------------------------------------------------------
// 5. „Kelionė į Rygą“ – užbaigta, tik peržiūrai
// ---------------------------------------------------------------------

async function sukurtiRyga(admin: SupabaseClient): Promise<void> {
  const { jonas, ona } = PASKYROS;
  const k = KELIONES.ryga;

  await iterpti(admin, "kelione", {
    id: k, pavadinimas: "Kelionė į Rygą", organizatorius_id: jonas.id,
    kryptis: "Ryga", pradzios_data: "2026-08-01", pabaigos_data: "2026-08-03",
  });
  await iterpti(admin, "naryste", [
    { kelione_id: k, naudotojas_id: jonas.id, role: "organizatorius", prisijungimo_data: lt("2026-07-10 19:00") },
    { kelione_id: k, naudotojas_id: ona.id, role: "dalyvis", prisijungimo_data: lt("2026-07-10 20:15") },
  ]);
  const islaidosId = "00000000-0000-4000-b000-000000000101";
  await iterpti(admin, "islaida", {
    id: islaidosId, kelione_id: k, mokejo_id: jonas.id, ivede_id: jonas.id,
    suma: 120, aprasymas: "Nakvynė senamiestyje", data: "2026-08-01",
  });
  await iterpti(admin, "islaidos_dalis", [
    { islaida_id: islaidosId, naudotojas_id: jonas.id, suma: 60 },
    { islaida_id: islaidosId, naudotojas_id: ona.id, suma: 60 },
  ]);
  // Ona grąžino, Jonas patvirtino – skolų nebeliko.
  await iterpti(admin, "atsiskaitymas", {
    kelione_id: k, moketojas_id: ona.id, gavejas_id: jonas.id, suma: 60,
    data: lt("2026-08-04 18:00"), busena: "patvirtintas",
  });
  await iterpti(admin, "pokalbio_zinute", {
    kelione_id: k, autorius_id: ona.id, tekstas: "Ačiū už puikų savaitgalį!", issiusta: lt("2026-08-03 21:00"),
  });

  // Užbaigiama paskutinė – po to keisti nieko nebegalima.
  tikrinti(
    await admin.from("kelione").update({ busena: "uzbaigta", uzbaigimo_data: lt("2026-08-05 10:00") }).eq("id", k),
    "užbaigti Rygos kelionę",
  );
}

// ---------------------------------------------------------------------
// 6. Patikrinimas: balansai turi sutapti su CLAUDE.md (TA33)
// ---------------------------------------------------------------------

async function patikrintiBalansus(admin: SupabaseClient): Promise<void> {
  const { data, error } = await admin
    .from("nariu_balansai")
    .select("naudotojas_id, balansas")
    .eq("kelione_id", KELIONES.roma);
  if (error) throw new Error(`Nepavyko patikrinti balansų – ${error.message}`);
  if ((data ?? []).length !== 4) throw new Error("Romos kelionėje turi būti 4 nariai.");
  const laukiama: Record<string, number> = {
    [PASKYROS.jonas.id]: 142,
    [PASKYROS.ona.id]: 62,
    [PASKYROS.egle.id]: -26,
    [PASKYROS.tomas.id]: -178,
  };
  for (const eilute of data ?? []) {
    if (Number(eilute.balansas) !== laukiama[eilute.naudotojas_id as string]) {
      throw new Error(`Neteisingas balansas: ${eilute.naudotojas_id} = ${eilute.balansas}`);
    }
  }
}

/** Ištrina senus ir sukuria naujus demonstracinius duomenis. */
export async function atkurtiDemonstracinius(admin: SupabaseClient = sukurtiAdminKlienta()): Promise<void> {
  const siandien = demonstracineDiena();
  await istrintiSenus(admin);
  await sukurtiPaskyras(admin);
  await sukurtiRoma(admin, siandien);
  await sukurtiJura(admin);
  await sukurtiRyga(admin);
  await patikrintiBalansus(admin);
}
