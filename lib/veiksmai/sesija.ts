"use server";

import { redirect } from "next/navigation";
import { sukurtiSupabase } from "@/lib/supabase/server";

/** Atsijungimas: Supabase ištrina sesijos slapukus, naudotojas grąžinamas į prisijungimo langą. */
export async function atsijungti() {
  const supabase = await sukurtiSupabase();
  await supabase.auth.signOut();
  redirect("/prisijungti");
}
