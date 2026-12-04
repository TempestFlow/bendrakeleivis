import { notFound } from "next/navigation";
import { VirsutineJuosta } from "@/components/isdestymas/VirsutineJuosta";
import { juostosNaudotojas, reikalautiPrisijungimo } from "@/lib/naudotojas";
import { sukurtiSupabase } from "@/lib/supabase/server";

type Savybes = { params: Promise<{ id: string }> };

// Kelionės apžvalga (11 maketas). Kol kas – tik pavadinimas; visa apžvalga – 4 etape.
// Ne narys kelionės negauna (RLS), todėl jam – „Puslapis nerastas“.
export default async function KelionesApzvalga({ params }: Savybes) {
  const naudotojas = await reikalautiPrisijungimo();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await sukurtiSupabase();
  const { data: kelione } = await supabase.from("kelione").select("pavadinimas").eq("id", id).maybeSingle();
  if (!kelione) notFound();

  return (
    <>
      <VirsutineJuosta naudotojas={juostosNaudotojas(naudotojas)} />
      <main id="turinys" className="mx-auto w-full max-w-5xl px-4 py-8">
        <h1 className="text-3xl font-bold">{kelione.pavadinimas}</h1>
      </main>
    </>
  );
}
