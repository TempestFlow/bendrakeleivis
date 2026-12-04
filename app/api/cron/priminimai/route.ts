// Priminimų užduotis (P4, verslo taisyklė 19). Ją kas valandą kviečia duomenų bazės
// pg_cron + pg_net (migracija 20261204130000_priminimai.sql), o ranka galima paleisti taip:
//   curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/priminimai
// Be teisingo slapto rakto (CRON_SECRET) – 401, kad laiškų siuntimo nepaleistų bet kas.
import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { siustiLaiska } from "@/lib/pastas";
import { vykdytiPriminimus } from "@/lib/priminimai";
import { sukurtiAdminSupabase } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/** Rakto palyginimas pastoviu laiku – iš atsakymo trukmės rakto atspėti nepavyks. */
function teisingasRaktas(antraste: string | null): boolean {
  const raktas = process.env.CRON_SECRET;
  if (!raktas || !antraste) return false;
  const tiketasi = Buffer.from(`Bearer ${raktas}`);
  const gauta = Buffer.from(antraste);
  return gauta.length === tiketasi.length && timingSafeEqual(gauta, tiketasi);
}

async function vykdyti(uzklausa: NextRequest) {
  if (!teisingasRaktas(uzklausa.headers.get("authorization"))) {
    return NextResponse.json({ klaida: "Neteisingas raktas" }, { status: 401 });
  }
  try {
    const issiusta = await vykdytiPriminimus(sukurtiAdminSupabase(), siustiLaiska);
    return NextResponse.json({ issiusta });
  } catch (klaida) {
    console.error("Priminimų užduotis nepavyko:", klaida instanceof Error ? klaida.message : klaida);
    return NextResponse.json({ klaida: "Priminimų išsiųsti nepavyko" }, { status: 500 });
  }
}

export const GET = vykdyti;
export const POST = vykdyti;
