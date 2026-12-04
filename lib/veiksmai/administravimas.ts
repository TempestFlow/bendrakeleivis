"use server";

// Paskyrų administravimas (R1.4). Administratorius gali tik užblokuoti paskyrą –
// kelionių ir pokalbių jis nemato (tai riboja RLS).
import { revalidatePath } from "next/cache";
import { t } from "@/lib/i18n";
import { gautiPrisijungusi } from "@/lib/naudotojas";
import { balsuojamiPasiulymai, naudotojoKeliones, pranestiApieRezultatus } from "@/lib/pranesimai";
import { sukurtiAdminSupabase } from "@/lib/supabase/admin";

export type BlokavimoRezultatas = { ok: true } | { ok: false; klaida: string };

/**
 * Užblokuoja paskyrą: būsena „uzblokuota“ ir blokavimo data duomenų bazėje,
 * o Supabase Auth tarnyboje – draudimas prisijungti (ban_duration).
 * Veiksmas negrįžtamas (07 būsenų diagrama), todėl sąsaja prieš tai prašo patvirtinimo.
 */
export async function blokuotiPaskyra(naudotojoId: string): Promise<BlokavimoRezultatas> {
  const nepavyko = { ok: false, klaida: t("administravimas.nepavykoUzblokuoti") } as const;

  // Teisės tikrinamos serveryje, ne tik sąsajoje (N12.3)
  const administratorius = await gautiPrisijungusi();
  if (
    !administratorius ||
    administratorius.busena !== "aktyvi" ||
    administratorius.sistemosRole !== "administratorius" ||
    administratorius.id === naudotojoId
  ) {
    return nepavyko;
  }

  // Užblokuotas narys nebebalsuoja – jo kelionėse balsavimai gali baigtis (taisyklė 12)
  const balsuojami = await balsuojamiPasiulymai(await naudotojoKeliones(naudotojoId));
  const admin = sukurtiAdminSupabase();
  const { data: atnaujinta, error } = await admin
    .from("naudotojas")
    .update({ busena: "uzblokuota", blokavimo_data: new Date().toISOString() })
    .eq("id", naudotojoId)
    .eq("busena", "aktyvi") // užblokuoti galima tik aktyvią paskyrą
    .select("id");
  if (error || !atnaujinta?.length) return nepavyko;

  // ~100 metų – praktiškai visam laikui (atblokavimo D3 nenumato)
  const draudimas = await admin.auth.admin.updateUserById(naudotojoId, { ban_duration: "876000h" });
  if (draudimas.error) {
    // Net jei Auth tarnyba nepasiekiama, prisijungti neleis duomenų bazės būsena (žr. prisijungti())
    console.error("Auth draudimo nustatyti nepavyko:", draudimas.error.message);
  }

  // Laiškų klaida administratoriui nerodoma – ji įrašoma į žurnalą (blokavimas vis tiek atliktas)
  await pranestiApieRezultatus(balsuojami);
  revalidatePath("/admin/paskyros");
  return { ok: true };
}
