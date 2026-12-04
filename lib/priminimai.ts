// Priminimai nebalsavusiems (P4, verslo taisyklė 19, TA43).
//
// Užduotis vykdoma kas valandą (pg_cron → pg_net → /api/cron/priminimai). Ji paima pasiūlymus,
// kurie vis dar balsuojami ir buvo sukurti prieš 48–49 val., ir nebalsavusiems nariams
// išsiunčia po vieną laišką kiekvienai kelionei. Langas skaičiuojamas nuo PILNOS valandos
// (pvz., užduotis 14:00:07 ima pasiūlymus, sukurtus [12:00; 13:00) prieš dvi paras), todėl
// kas valandą vykstantys paleidimai langų nepersidengia ir nepalieka tarpų – kiekvienas
// pasiūlymas paimamas lygiai vieną kartą, be papildomo stulpelio „priminta“.
//
// Failas be `server-only`: API testas jį kviečia tiesiogiai su savo Supabase klientu ir
// laiškų rinkikliu vietoje tikro siuntimo.
import type { SupabaseClient } from "@supabase/supabase-js";
import { svetainesAdresas } from "@/lib/aplinka";
import { pasiulymoAprasymas, priminimoLaiskas, type LaiskoTurinys } from "@/lib/laiskai";

const VALANDA = 60 * 60 * 1000;

type Tipas = "vieta" | "kryptis" | "datos";
export type PriminimoPasiulymas = { id: string; kelioneId: string; tipas: Tipas; reiksme: string; diena: number | null };
export type PriminimoGavejas = { kelioneId: string; naudotojasId: string; pasiulymai: PriminimoPasiulymas[] };

/** Pasiūlymų sukūrimo laiko langas [nuo; iki): prieš 49–48 val., skaičiuojant nuo pilnos valandos. */
export function priminimuLangas(dabar: Date): { nuo: Date; iki: Date } {
  const valanda = Math.floor(dabar.getTime() / VALANDA) * VALANDA;
  return { nuo: new Date(valanda - 49 * VALANDA), iki: new Date(valanda - 48 * VALANDA) };
}

/**
 * Kam ir apie ką priminti (gryna funkcija).
 * – Vieta ar veikla: narys dar nebalsavo už šį pasiūlymą.
 * – Kryptis ar datos: narys dar nebalsavo už NĖ VIENĄ to tipo balsuojamą variantą
 *   (taisyklė 11 – balsuojama už vieną variantą).
 *
 * @param priminti   pasiūlymai iš 48–49 val. lango
 * @param balsuojami visi tų kelionių balsuojami pasiūlymai (krypties ir datų variantams)
 * @param balsai     tų pasiūlymų balsai
 * @param nariai     balsuotojai: aktyvūs kelionių nariai su aktyvia paskyra
 */
export function priminimuGavejai(
  priminti: PriminimoPasiulymas[],
  balsuojami: Pick<PriminimoPasiulymas, "id" | "kelioneId" | "tipas">[],
  balsai: { pasiulymasId: string; naudotojasId: string }[],
  nariai: { kelioneId: string; naudotojasId: string }[],
): PriminimoGavejas[] {
  const balsavo = new Set(balsai.map((b) => `${b.pasiulymasId}:${b.naudotojasId}`));
  const gavejai = new Map<string, PriminimoGavejas>();

  for (const p of priminti) {
    // Pasiūlymai, už kuriuos balsavus laikoma, kad narys „jau balsavo“
    const variantai = p.tipas === "vieta" ? [p.id] : balsuojami.filter((q) => q.kelioneId === p.kelioneId && q.tipas === p.tipas).map((q) => q.id);
    for (const n of nariai.filter((x) => x.kelioneId === p.kelioneId)) {
      if (variantai.some((id) => balsavo.has(`${id}:${n.naudotojasId}`))) continue;
      const raktas = `${p.kelioneId}:${n.naudotojasId}`;
      const g = gavejai.get(raktas) ?? { kelioneId: p.kelioneId, naudotojasId: n.naudotojasId, pasiulymai: [] };
      g.pasiulymai.push(p);
      gavejai.set(raktas, g);
    }
  }
  return [...gavejai.values()];
}

type Siusti = (kam: string, laiskas: LaiskoTurinys) => Promise<boolean>;

/**
 * Paima duomenis (serverio klientu – RLS apeinama, nes užduotį vykdo sistema, ne naudotojas),
 * išsiunčia priminimus ir grąžina, kiek laiškų pavyko išsiųsti.
 */
export async function vykdytiPriminimus(admin: SupabaseClient, siusti: Siusti, dabar = new Date()): Promise<number> {
  const { nuo, iki } = priminimuLangas(dabar);
  const { data: langas, error } = await admin
    .from("pasiulymas")
    .select("id, kelione_id, tipas, reiksme, diena, kelione!inner(busena)")
    .eq("busena", "balsuojama")
    .eq("kelione.busena", "planuojama")
    .gte("sukurta", nuo.toISOString())
    .lt("sukurta", iki.toISOString())
    .order("sukurta");
  if (error) throw new Error(`Nepavyko gauti pasiūlymų: ${error.message}`);
  if (!langas.length) return 0;

  const kelionesIds = [...new Set(langas.map((p) => p.kelione_id as string))];
  const [balsuojami, nariai, keliones] = await Promise.all([
    admin.from("pasiulymas").select("id, kelione_id, tipas, balsas(naudotojas_id)").in("kelione_id", kelionesIds).eq("busena", "balsuojama"),
    admin
      .from("naryste")
      .select("kelione_id, naudotojas_id, naudotojas!inner(el_pastas, busena)")
      .in("kelione_id", kelionesIds)
      .eq("busena", "aktyvi")
      .eq("naudotojas.busena", "aktyvi"),
    admin.from("kelione").select("id, pavadinimas").in("id", kelionesIds),
  ]);
  for (const r of [balsuojami, nariai, keliones]) if (r.error) throw new Error(`Nepavyko gauti duomenų: ${r.error.message}`);

  type BalsuojamasDb = { id: string; kelione_id: string; tipas: Tipas; balsas: { naudotojas_id: string }[] };
  type NarysDb = { kelione_id: string; naudotojas_id: string; naudotojas: { el_pastas: string | null } };
  const balsuojamiEilutes = balsuojami.data as unknown as BalsuojamasDb[];
  const nariuEilutes = nariai.data as unknown as NarysDb[];
  const pavadinimai = new Map((keliones.data ?? []).map((k) => [k.id as string, k.pavadinimas as string]));
  const elPastai = new Map(nariuEilutes.map((n) => [`${n.kelione_id}:${n.naudotojas_id}`, n.naudotojas.el_pastas]));

  const gavejai = priminimuGavejai(
    langas.map((p) => ({ id: p.id, kelioneId: p.kelione_id, tipas: p.tipas as Tipas, reiksme: p.reiksme, diena: p.diena })),
    balsuojamiEilutes.map((p) => ({ id: p.id, kelioneId: p.kelione_id, tipas: p.tipas })),
    balsuojamiEilutes.flatMap((p) => p.balsas.map((b) => ({ pasiulymasId: p.id, naudotojasId: b.naudotojas_id }))),
    nariuEilutes.map((n) => ({ kelioneId: n.kelione_id, naudotojasId: n.naudotojas_id })),
  );

  const rezultatai = await Promise.all(
    gavejai.map((g) => {
      const kam = elPastai.get(`${g.kelioneId}:${g.naudotojasId}`);
      if (!kam) return Promise.resolve(false);
      return siusti(
        kam,
        priminimoLaiskas({
          kelione: pavadinimai.get(g.kelioneId) ?? "",
          pasiulymai: g.pasiulymai.map(pasiulymoAprasymas),
          nuoroda: `${svetainesAdresas()}/keliones/${g.kelioneId}/pasiulymai`,
        }),
      );
    }),
  );
  return rezultatai.filter(Boolean).length;
}
