"use client";

// Ryšio nutrūkimas (N11.6) – visuose languose (šakniniame išdėstyme).
// Nutrūkus interneto ryšiui viršuje rodomas įspėjimas; ryšiui atsiradus serverio duomenys
// paimami iš naujo (router.refresh()) ir trumpai pranešama „Ryšys atkurtas“.
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { WifiOff } from "lucide-react";
import { useTrumpasPranesimas } from "@/components/ui/TrumpiPranesimai";
import { t } from "@/lib/i18n";

function prenumeruotiRysi(pranesti: () => void) {
  window.addEventListener("online", pranesti);
  window.addEventListener("offline", pranesti);
  return () => {
    window.removeEventListener("online", pranesti);
    window.removeEventListener("offline", pranesti);
  };
}

export function RysioBusena() {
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
