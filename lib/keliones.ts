// Naudotojo kelionių duomenys serverio puslapiams. Skaitoma prisijungusio naudotojo vardu,
// todėl galioja RLS: matomos tik kelionės, kuriose jo narystė aktyvi (R2.2).
// React cache() – per vieną užklausą duomenys paimami tik kartą, nors juos naudoja
// ir varpelis, ir kelionės antraštė, ir puslapis.
import "server-only";
import { cache } from "react";
import type { PranesimoIrasas } from "@/components/isdestymas/PranesimuVarpelis";
import {
  demesioIrasai,
  type AtsiskaitymoEilute,
  type DemesioIrasas,
  type KelionesEilute,
  type NarioEilute,
  type PasiulymoEilute,
} from "@/lib/demesys";
import { demesioRaktas, demesioTekstai } from "@/lib/demesioTekstai";
import { juostosNaudotojas, type PrisijungesNaudotojas } from "@/lib/naudotojas";
import type { ZinuciuLaikai } from "@/lib/zinutes";
import { sukurtiSupabase } from "@/lib/supabase/server";

export type KelionesSuvestine = {
  kelione: KelionesEilute;
  /** Visi nariai, ir pašalinti (jų balansai lieka suvestinėje). */
  nariai: NarioEilute[];
  /** Visi neištrinti pasiūlymai su balsais (vietos, krypties ir datų). */
  pasiulymai: PasiulymoEilute[];
  /** Visi kelionės laukiantys atsiskaitymai (dėmesiui – tik tie, kurių gavėjas šis naudotojas). */
  atsiskaitymai: AtsiskaitymoEilute[];
  /** Narių balansai eurais (vaizdas nariu_balansai). */
  balansai: Map<string, number>;
  manoRole: "organizatorius" | "dalyvis";
  demesys: DemesioIrasas[];
  /** Žinučių laikai naujų žinučių skaitikliui (pats skaičius – naršyklėje, pagal localStorage). */
  zinutes: ZinuciuLaikai;
};

function tikrinti<T>(rezultatas: { data: T | null; error: { message: string } | null }): T {
  if (rezultatas.error) throw new Error(`Nepavyko gauti kelionių duomenų: ${rezultatas.error.message}`);
  return rezultatas.data as T;
}

export const manoKelioniuSuvestine = cache(async (naudotojasId: string): Promise<KelionesSuvestine[]> => {
  const supabase = await sukurtiSupabase();

  const narystes = tikrinti(
    await supabase.from("naryste").select("kelione_id, role").eq("naudotojas_id", naudotojasId).eq("busena", "aktyvi"),
  ) as { kelione_id: string; role: "organizatorius" | "dalyvis" }[];
  if (narystes.length === 0) return [];
  const idai = narystes.map((n) => n.kelione_id);

  const [keliones, nariai, pasiulymai, atsiskaitymai, balansai, zinutes] = await Promise.all([
    supabase
      .from("kelione")
      .select("id, pavadinimas, organizatorius_id, kryptis, pradzios_data, pabaigos_data, busena, uzbaigimo_data")
      .in("id", idai),
    supabase
      .from("naryste")
      .select("kelione_id, naudotojas_id, role, busena, prisijungimo_data, naudotojas(vardas, busena)")
      .in("kelione_id", idai),
    // Visi neištrinti pasiūlymai: balsuojami – dėmesiui ir skaitikliams, priimti ir atmesti –
    // „Kas jau nuspręsta“ ir pasiūlymų lango suvestinei
    supabase
      .from("pasiulymas")
      .select("id, kelione_id, tipas, reiksme, komentaras, diena, platuma, ilguma, busena, autorius_id, sukurta, balsas(naudotojas_id, reiksme)")
      .in("kelione_id", idai)
      .neq("busena", "istrintas")
      .order("sukurta"),
    supabase
      .from("atsiskaitymas")
      .select("id, kelione_id, moketojas_id, gavejas_id, suma, busena")
      .in("kelione_id", idai)
      .eq("busena", "laukia")
      .order("data"),
    supabase.from("nariu_balansai").select("kelione_id, naudotojas_id, balansas").in("kelione_id", idai),
    // Tik laikai ir autoriai – tekstų skaitikliams nereikia
    supabase.from("pokalbio_zinute").select("kelione_id, autorius_id, issiusta").in("kelione_id", idai).order("issiusta"),
  ]);

  type NarysDb = {
    kelione_id: string;
    naudotojas_id: string;
    role: NarioEilute["role"];
    busena: NarioEilute["narystesBusena"];
    prisijungimo_data: string;
    naudotojas: { vardas: string; busena: NarioEilute["paskyrosBusena"] } | null;
  };
  type PasiulymasDb = {
    id: string;
    kelione_id: string;
    tipas: PasiulymoEilute["tipas"];
    reiksme: string;
    komentaras: string | null;
    diena: number | null;
    platuma: number | null;
    ilguma: number | null;
    busena: PasiulymoEilute["busena"];
    autorius_id: string;
    sukurta: string;
    balsas: { naudotojas_id: string; reiksme: "uz" | "pries" }[];
  };
  type AtsiskaitymasDb = { id: string; kelione_id: string; moketojas_id: string; gavejas_id: string; suma: number; busena: AtsiskaitymoEilute["busena"] };

  const nariuEilutes = tikrinti(nariai) as unknown as NarysDb[];
  const pasiulymuEilutes = tikrinti(pasiulymai) as unknown as PasiulymasDb[];
  const atsiskaitymuEilutes = tikrinti(atsiskaitymai) as AtsiskaitymasDb[];
  const balansuEilutes = tikrinti(balansai) as { kelione_id: string; naudotojas_id: string; balansas: number }[];
  const zinuciuEilutes = tikrinti(zinutes) as { kelione_id: string; autorius_id: string; issiusta: string }[];
  const roles = new Map(narystes.map((n) => [n.kelione_id, n.role]));

  return (tikrinti(keliones) as Record<string, string | null>[]).map((k) => {
    const kelione: KelionesEilute = {
      id: k.id!,
      pavadinimas: k.pavadinimas!,
      organizatoriusId: k.organizatorius_id!,
      kryptis: k.kryptis,
      pradziosData: k.pradzios_data,
      pabaigosData: k.pabaigos_data,
      busena: k.busena as KelionesEilute["busena"],
      uzbaigimoData: k.uzbaigimo_data,
    };
    const sios = <T extends { kelione_id: string }>(eilutes: T[]) => eilutes.filter((e) => e.kelione_id === kelione.id);

    const nariaiK: NarioEilute[] = sios(nariuEilutes).map((n) => ({
      naudotojasId: n.naudotojas_id,
      vardas: n.naudotojas?.vardas ?? "",
      role: n.role,
      narystesBusena: n.busena,
      paskyrosBusena: n.naudotojas?.busena ?? "aktyvi",
      prisijungimoData: n.prisijungimo_data,
    }));
    const pasiulymaiK: PasiulymoEilute[] = sios(pasiulymuEilutes).map((p) => ({
      id: p.id,
      tipas: p.tipas,
      reiksme: p.reiksme,
      busena: p.busena,
      autoriusId: p.autorius_id,
      sukurta: p.sukurta,
      komentaras: p.komentaras,
      diena: p.diena,
      platuma: p.platuma,
      ilguma: p.ilguma,
      balsai: p.balsas.map((b) => ({ naudotojasId: b.naudotojas_id, reiksme: b.reiksme })),
    }));
    const atsiskaitymaiK: AtsiskaitymoEilute[] = sios(atsiskaitymuEilutes).map((a) => ({
      id: a.id,
      moketojasId: a.moketojas_id,
      gavejasId: a.gavejas_id,
      suma: Number(a.suma),
      busena: a.busena,
    }));

    const zinutesK = sios(zinuciuEilutes);
    const savo = zinutesK.filter((z) => z.autorius_id === naudotojasId);

    return {
      kelione,
      nariai: nariaiK,
      pasiulymai: pasiulymaiK,
      atsiskaitymai: atsiskaitymaiK,
      balansai: new Map(sios(balansuEilutes).map((b) => [b.naudotojas_id, Number(b.balansas)])),
      manoRole: roles.get(kelione.id) ?? "dalyvis",
      demesys: demesioIrasai({ kelione, nariai: nariaiK, pasiulymai: pasiulymaiK, atsiskaitymai: atsiskaitymaiK, naudotojasId }),
      zinutes: {
        kitu: zinutesK.filter((z) => z.autorius_id !== naudotojasId).map((z) => z.issiusta),
        savoPaskutine: savo.at(-1)?.issiusta ?? null,
        prisijungimas: nariaiK.find((n) => n.naudotojasId === naudotojasId)?.prisijungimoData ?? null,
      },
    };
  });
});

/** Viena kelionė (null – kelionės nėra arba naudotojas nėra aktyvus jos narys). */
export async function kelionesSuvestine(naudotojasId: string, kelionesId: string): Promise<KelionesSuvestine | null> {
  const visos = await manoKelioniuSuvestine(naudotojasId);
  return visos.find((s) => s.kelione.id === kelionesId) ?? null;
}

/** Varpelio pranešimai iš visų planuojamų kelionių (P3). */
export function varpelioPranesimai(suvestines: KelionesSuvestine[]): PranesimoIrasas[] {
  return suvestines.flatMap((s) =>
    s.demesys.map((irasas) => {
      const tekstai = demesioTekstai(irasas, s.kelione.id);
      return { id: `${s.kelione.id}-${demesioRaktas(irasas)}`, tekstas: `${s.kelione.pavadinimas}: ${tekstai.antraste}`, nuoroda: tekstai.nuoroda };
    }),
  );
}

/** Viršutinės juostos duomenys: vardas, rolė ir varpelio pranešimai. */
export async function virsutinesJuostosDuomenys(naudotojas: PrisijungesNaudotojas) {
  const juosta = juostosNaudotojas(naudotojas);
  if (juosta.administratorius) return { naudotojas: juosta, pranesimai: [] };
  return { naudotojas: juosta, pranesimai: varpelioPranesimai(await manoKelioniuSuvestine(naudotojas.id)) };
}
