"use client";

// Žemėlapis (R4.2, N13.4) – grynas „Leaflet“ (BSD-2 licencija) be papildomų React bibliotekų.
// Leaflet dirba tik naršyklėje (naudoja `window`), todėl šį failą įkelia ZemelapisBeSsr.tsx
// per next/dynamic su `ssr: false`. Plytelės – OpenStreetMap, priskyrimas rodomas visada.
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { t } from "@/lib/i18n";

export type Zymeklis = {
  id: string;
  platuma: number;
  ilguma: number;
  /** Pavadinimas – rodomas užvedus pelę ir skaitomas ekrano skaitytuvų. */
  etikete: string;
  /** Numeris žymeklyje (dienų planui); be numerio – taškas. */
  numeris?: number;
  /** Žymeklio išvaizda (#rrggbb spalvos) – skirtingoms dienoms skirtinga. */
  stilius?: { fonas: string; tekstas: string; remelis: string };
  /** Grupė (pvz., diena): linija jungia tik tos pačios grupės žymeklius. */
  grupe?: string;
  pasirinktas?: boolean;
};

export type ZemelapioSavybes = {
  zymekliai: Zymeklis[];
  /** Linija tarp tos pačios grupės žymeklių jų tvarka (lankymo tvarka dienų plane). */
  linija?: boolean;
  /** Žemėlapio aprašas ekrano skaitytuvams. */
  etikete: string;
  onPasirinkti?: (id: string) => void;
  className?: string;
};

const PRADINIS_CENTRAS: L.LatLngExpression = [50, 15]; // Europa
const SPALVA = /^#[0-9a-f]{6}$/i;

/** Žymeklio spalvos: tik #rrggbb (į HTML nepateks joks kitas tekstas). */
function spalvos(z: Zymeklis) {
  const numatyta = z.pasirinktas ? "#115e59" : "#262626";
  const s = z.stilius;
  const tikra = (x: string | undefined, kitaip: string) => (x && SPALVA.test(x) ? x : kitaip);
  return { fonas: tikra(s?.fonas, numatyta), tekstas: tikra(s?.tekstas, "#ffffff"), remelis: tikra(s?.remelis, "#ffffff") };
}

function ikona(z: Zymeklis): L.DivIcon {
  const { fonas, tekstas, remelis } = spalvos(z);
  const dydis = z.pasirinktas ? 34 : 28;
  const turinys = z.numeris !== undefined ? String(Math.trunc(z.numeris)) : "";
  return L.divIcon({
    className: "",
    html: `<span class="flex items-center justify-center rounded-full border-2 text-xs font-bold shadow-md" style="width:${dydis}px;height:${dydis}px;background:${fonas};color:${tekstas};border-color:${remelis}">${turinys}</span>`,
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
    const m = L.map(vieta.current, { scrollWheelZoom: false, zoomControl: false }).setView(PRADINIS_CENTRAS, 3);
    // Mastelio mygtukai su lietuviškais pavadinimais (N1.1); dydis 44 × 44 px – globals.css
    L.control.zoom({ zoomInTitle: t("zemelapis.priartinti"), zoomOutTitle: t("zemelapis.nutolinti") }).addTo(m);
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
    if (linija) {
      // Kiekvienai grupei (dienai) – atskira linija lankymo tvarka
      const grupes = new Map<string, { taskai: L.LatLng[]; spalva: string }>();
      zymekliai.forEach((z, i) => {
        const raktas = z.grupe ?? "";
        const grupe = grupes.get(raktas) ?? { taskai: [], spalva: spalvos(z).remelis === "#ffffff" ? spalvos(z).fonas : spalvos(z).remelis };
        grupe.taskai.push(taskai[i]);
        grupes.set(raktas, grupe);
      });
      for (const grupe of grupes.values()) {
        if (grupe.taskai.length > 1) L.polyline(grupe.taskai, { color: grupe.spalva, weight: 4, opacity: 0.85 }).addTo(g);
      }
    }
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
