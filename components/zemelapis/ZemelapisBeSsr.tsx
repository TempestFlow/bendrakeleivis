"use client";

// Žemėlapis įkeliamas tik naršyklėje (Leaflet negali veikti serveryje).
// Kol kraunasi – tokio pat aukščio pilkas plotas, kad puslapis nešokinėtų.
import dynamic from "next/dynamic";
import type { ZemelapioSavybes } from "./Zemelapis";

const Zemelapis = dynamic(() => import("./Zemelapis"), {
  ssr: false,
  loading: () => <div aria-hidden="true" className="h-56 rounded-md border-2 border-neutral-900 bg-neutral-100" />,
});

export function ZemelapisBeSsr(savybes: ZemelapioSavybes) {
  return <Zemelapis {...savybes} />;
}
