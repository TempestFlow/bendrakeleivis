"use client";

// Realaus laiko atnaujinimai (N5.2, TA37, TA51) ir ryšio nutrūkimas (N11.6).
// Supabase Realtime praneša apie šios kelionės duomenų pakeitimus (žinutes, balsus, išlaidas…),
// o router.refresh() iš naujo paima serverio duomenis – atsinaujina visi langai be atskiro
// kodo kiekvienam, o formose įvesti duomenys išlieka. Realtime taiko RLS, todėl naudotojas
// gauna tik tų kelionių pakeitimus, kurias pats mato.
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { WifiOff } from "lucide-react";
import { useTrumpasPranesimas } from "@/components/ui/TrumpiPranesimai";
import { t } from "@/lib/i18n";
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

// Keli įvykiai iš eilės (pvz., balsas ir pasiūlymo būsena) sujungiami į vieną atnaujinimą
const DELSA_MS = 150;

function prenumeruotiRysi(pranesti: () => void) {
  window.addEventListener("online", pranesti);
  window.addEventListener("offline", pranesti);
  return () => {
    window.removeEventListener("online", pranesti);
    window.removeEventListener("offline", pranesti);
  };
}

export function RealausLaikoAtnaujinimas({ kelionesId }: { kelionesId: string }) {
  const router = useRouter();
  const rodyti = useTrumpasPranesimas();
  const prisijungta = useSyncExternalStore(prenumeruotiRysi, () => navigator.onLine, () => true);
  const buvoAtsijungta = useRef(false);

  // Ryšys atsirado – duomenys atnaujinami ir trumpai pranešama
  useEffect(() => {
    if (!prisijungta) {
      buvoAtsijungta.current = true;
    } else if (buvoAtsijungta.current) {
      buvoAtsijungta.current = false;
      router.refresh();
      rodyti(t("rysys.atkurtas"), "informacija");
    }
  }, [prisijungta, router, rodyti]);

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

  if (prisijungta) return null;
  return (
    <div role="status" className="sticky top-0 z-50 border-b-2 border-amber-400 bg-amber-50 px-4 py-2 text-amber-950">
      <p className="mx-auto flex max-w-7xl items-center gap-2 text-sm">
        <WifiOff aria-hidden="true" className="size-5 shrink-0" />
        <span className="sr-only">{t("pranesimuTipai.ispejimas")}: </span>
        {t("rysys.nera")}
      </p>
    </div>
  );
}
