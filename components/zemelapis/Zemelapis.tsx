"use client";

// Žemėlapis (R4.2, N13.4) – grynas „Leaflet“ (BSD-2 licencija) be papildomų React bibliotekų.
// Leaflet dirba tik naršyklėje (naudoja `window`), todėl šį failą įkelia ZemelapisBeSsr.tsx
// per next/dynamic su `ssr: false`. Plytelės – OpenStreetMap, priskyrimas rodomas visada.
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export type Zymeklis = {
  id: string;
  platuma: number;
  ilguma: number;
  /** Pavadinimas – rodomas užvedus pelę ir skaitomas ekrano skaitytuvų. */
  etikete: string;
  /** Numeris žymeklyje (dienų planui); be numerio – taškas. */
  numeris?: number;
  /** Žymeklio spalva (#rrggbb) – skirtingoms dienoms. */
  spalva?: string;
  pasirinktas?: boolean;
};

export type ZemelapioSavybes = {
  zymekliai: Zymeklis[];
  /** Linija tarp žymeklių jų tvarka (lankymo tvarka dienų plane). */
  linija?: boolean;
  /** Žemėlapio aprašas ekrano skaitytuvams. */
  etikete: string;
  onPasirinkti?: (id: string) => void;
  className?: string;
};

const PRADINIS_CENTRAS: L.LatLngExpression = [50, 15]; // Europa
const SPALVA = /^#[0-9a-f]{6}$/i;

function ikona(z: Zymeklis): L.DivIcon {
  const spalva = z.spalva && SPALVA.test(z.spalva) ? z.spalva : z.pasirinktas ? "#0f5c52" : "#262626";
  const dydis = z.pasirinktas ? 34 : 28;
  const turinys = z.numeris !== undefined ? String(z.numeris) : "";
  return L.divIcon({
    className: "",
    html: `<span class="flex items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white shadow-md" style="width:${dydis}px;height:${dydis}px;background:${spalva}">${turinys}</span>`,
    iconSize: [dydis, dydis],
    iconAnchor: [dydis / 2, dydis / 2],
  });
}

export default function Zemelapis({ zymekliai, linija = false, etikete, onPasirinkti, className = "h-56" }: ZemelapioSavybes) {
  const vieta = useRef<HTMLDivElement>(null);
  const zemelapis = useRef<L.Map | null>(null);
  const sluoksnis = useRef<L.LayerGroup | null>(null);
  const pasirinkti = useRef(onPasirinkti);

  useEffect(() => {
    pasirinkti.current = onPasirinkti;
  }, [onPasirinkti]);

  // Žemėlapis sukuriamas vieną kartą
  useEffect(() => {
    if (!vieta.current) return;
    const m = L.map(vieta.current, { scrollWheelZoom: false }).setView(PRADINIS_CENTRAS, 3);
    m.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m);
    sluoksnis.current = L.layerGroup().addTo(m);
    zemelapis.current = m;
    return () => {
      m.remove();
      zemelapis.current = null;
      sluoksnis.current = null;
    };
  }, []);

  // Žymekliai ir linija perpiešiami pasikeitus duomenims
  useEffect(() => {
    const m = zemelapis.current;
    const g = sluoksnis.current;
    if (!m || !g) return;
    g.clearLayers();
    const taskai = zymekliai.map((z) => L.latLng(z.platuma, z.ilguma));
    if (linija && taskai.length > 1) L.polyline(taskai, { color: "#404040", weight: 3, dashArray: "6 6" }).addTo(g);
    zymekliai.forEach((z, i) => {
      L.marker(taskai[i], { icon: ikona(z), title: z.etikete, alt: z.etikete, keyboard: false, zIndexOffset: z.pasirinktas ? 1000 : 0 })
        .on("click", () => pasirinkti.current?.(z.id))
        .addTo(g);
    });
    if (taskai.length === 1) m.setView(taskai[0], 15);
    else if (taskai.length > 1) m.fitBounds(L.latLngBounds(taskai), { padding: [30, 30], maxZoom: 16 });
  }, [zymekliai, linija]);

  // `isolate` – Leaflet sluoksniai (z-index 400+) neuždengia viršutinės ir apatinės juostų
  return (
    <div className={`isolate overflow-hidden rounded-md border-2 border-neutral-900 ${className}`}>
      <div ref={vieta} role="region" aria-label={etikete} className="size-full" />
    </div>
  );
}
