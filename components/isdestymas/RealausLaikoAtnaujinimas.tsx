"use client";

// Realaus laiko atnaujinimai (N5.2, TA37, TA51). Ryšio nutrūkimo juosta (N11.6) – RysioBusena.tsx.
// Supabase Realtime praneša apie šios kelionės duomenų pakeitimus (žinutes, balsus, išlaidas…),
// o router.refresh() iš naujo paima serverio duomenis – atsinaujina visi langai be atskiro
// kodo kiekvienam, o formose įvesti duomenys išlieka. Realtime taiko RLS, todėl naudotojas
// gauna tik tų kelionių pakeitimus, kurias pats mato.
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { sukurtiNarsyklesSupabase } from "@/lib/supabase/client";

// Lentelės su stulpeliu kelione_id – prenumeruojama tik šios kelionės eilučių
const KELIONES_LENTELES = [
  "naryste",
  "rezervacijos_nuoroda",
  "pasiulymas",
  "dienu_plano_irasas",
  "islaida",
  "atsiskaitymas",
  "pokalbio_zinute",
] as const;

// Lentelės, kurių eilutės tikrai ištrinamos (ne keičiama būsena). Kai lentelėje įjungtas RLS,
// Supabase ištrynimo įvykyje siunčia tik pirminį raktą (be kelione_id), o ištrynimų pagal filtrą
// atrinkti negalima. Todėl ištrynimai prenumeruojami be filtro: gavus bet kurį – langas atnaujinamas
// (serveris vis tiek grąžina tik šios kelionės duomenis).
const TRINAMOS_LENTELES = ["islaida", "dienu_plano_irasas", "rezervacijos_nuoroda"] as const;

// Keli įvykiai iš eilės (pvz., balsas ir pasiūlymo būsena) sujungiami į vieną atnaujinimą
const DELSA_MS = 150;

export function RealausLaikoAtnaujinimas({ kelionesId }: { kelionesId: string }) {
  const router = useRouter();

  useEffect(() => {
    const supabase = sukurtiNarsyklesSupabase();
    let laikmatis: ReturnType<typeof setTimeout> | undefined;
    let uzdaryta = false;
    let nutruko = false;
    const atnaujinti = () => {
      clearTimeout(laikmatis);
      laikmatis = setTimeout(() => router.refresh(), DELSA_MS);
    };

    const kanalas = supabase.channel(`kelione:${kelionesId}`);
    for (const lentele of KELIONES_LENTELES) {
      kanalas.on("postgres_changes", { event: "*", schema: "public", table: lentele, filter: `kelione_id=eq.${kelionesId}` }, atnaujinti);
    }
    for (const lentele of TRINAMOS_LENTELES) {
      kanalas.on("postgres_changes", { event: "DELETE", schema: "public", table: lentele }, atnaujinti);
    }
    kanalas.on("postgres_changes", { event: "*", schema: "public", table: "kelione", filter: `id=eq.${kelionesId}` }, atnaujinti);
    // Balsas neturi kelione_id – RLS praleidžia tik mano kelionių balsus
    kanalas.on("postgres_changes", { event: "INSERT", schema: "public", table: "balsas" }, atnaujinti);

    // Prisijungimo raktas perduodamas Realtime, kad jis taikytų naudotojo RLS teises
    supabase.realtime.setAuth().then(() => {
      if (uzdaryta) return;
      kanalas.subscribe((busena) => {
        if (busena === "CHANNEL_ERROR" || busena === "TIMED_OUT") {
          // Realtime pats bando prisijungti iš naujo; tuo metu galėjome praleisti pakeitimų
          nutruko = true;
        } else if (busena === "SUBSCRIBED") {
          // Žymė testams ir derinimui: prenumerata veikia (TA37, TA51)
          document.documentElement.dataset.realtime = "prisijungta";
          if (nutruko) {
            nutruko = false;
            atnaujinti();
          }
        }
      });
    });

    return () => {
      uzdaryta = true;
      clearTimeout(laikmatis);
      delete document.documentElement.dataset.realtime;
      supabase.removeChannel(kanalas);
    };
  }, [kelionesId, router]);

  return null;
}
