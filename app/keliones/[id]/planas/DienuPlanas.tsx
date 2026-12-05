"use client";

// Dienų plano sąrašas (R5.2, R5.3; 13 maketas kairėje). Visi mato veiklas lankymo tvarka;
// organizatorius jas tempia (tik dienos viduje), keičia dieną ir laiką, šalina.
// Tempimas – @dnd-kit: pele, pirštu ir klaviatūra (Tarpas → rodyklės → Tarpas). Dėl WCAG 2.2
// SC 2.5.7 tą patį galima padaryti ir mygtukais „Aukštyn“ / „Žemyn“ redagavimo formoje.
import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, ChevronDown, CircleAlert, GripVertical, Pencil, Trash2 } from "lucide-react";
import { Mygtukas, PiktogramosMygtukas } from "@/components/ui/Mygtukas";
import { PatvirtinimoLangas } from "@/components/ui/PatvirtinimoLangas";
import { useTrumpasPranesimas } from "@/components/ui/TrumpiPranesimai";
import { t } from "@/lib/i18n";
import { dienosStilius, perkelti, type PlanoDiena, type PlanoIrasas } from "@/lib/planas";
import { keistiPlanoIrasa, pasalintiPlanoIrasa, perrikiuotiDiena } from "@/lib/veiksmai/planas";

type Savybes = {
  kelionesId: string;
  dienos: PlanoDiena[];
  /** Kiek iš viso dienų (dienos pasirinkimui redaguojant). */
  dienuSkaicius: number;
  galiTvarkyti: boolean;
  /** Pasiūlymų autorių vardai pagal id. */
  vardai: Record<string, string>;
};

type Perrikiavimas = { diena: number; ids: string[] };

export function DienuPlanas({ kelionesId, dienos, dienuSkaicius, galiTvarkyti, vardai }: Savybes) {
  // Optimistinis atnaujinimas: nauja tvarka matoma iškart; nepavykus – grįžtama prie serverio duomenų
  const [rodomos, pritaikyti] = useOptimistic(dienos, (esamos: PlanoDiena[], p: Perrikiavimas) =>
    esamos.map((d) =>
      d.diena === p.diena ? { ...d, irasai: p.ids.map((id) => d.irasai.find((x) => x.id === id)!).filter(Boolean) } : d,
    ),
  );
  const [vykdoma, pradeti] = useTransition();
  const rodyti = useTrumpasPranesimas();
  const [redaguojamas, setRedaguojamas] = useState<string | null>(null);
  const [salinamas, setSalinamas] = useState<PlanoIrasas | null>(null);

  function perrikiuoti(diena: number, ids: string[]) {
    pradeti(async () => {
      pritaikyti({ diena, ids });
      const r = await perrikiuotiDiena(kelionesId, diena, ids);
      if (r.ok) rodyti(r.pranesimas);
      else rodyti(r.klaida, "klaida");
    });
  }

  function patvirtintiSalinima() {
    if (!salinamas) return;
    pradeti(async () => {
      const r = await pasalintiPlanoIrasa(kelionesId, salinamas.id);
      setSalinamas(null);
      if (r.ok) rodyti(r.pranesimas);
      else rodyti(r.klaida, "klaida");
    });
  }

  return (
    <div className="space-y-5">
      {rodomos.map((d) => (
        <Diena
          key={d.diena}
          kelionesId={kelionesId}
          diena={d}
          dienuSkaicius={dienuSkaicius}
          galiTvarkyti={galiTvarkyti}
          vardai={vardai}
          vykdoma={vykdoma}
          redaguojamas={redaguojamas}
          setRedaguojamas={setRedaguojamas}
          onPerrikiuoti={(ids) => perrikiuoti(d.diena, ids)}
          onSalinti={setSalinamas}
        />
      ))}
      <PatvirtinimoLangas
        atidarytas={salinamas !== null}
        antraste={t("planas.istrintiAntraste")}
        tekstas={t("planas.istrintiTekstas", { vieta: salinamas?.vieta ?? "" })}
        patvirtintiTekstas={t("planas.istrintiMygtukas")}
        pavojingas
        vykdoma={vykdoma}
        onPatvirtinti={patvirtintiSalinima}
        onAtsaukti={() => setSalinamas(null)}
      />
    </div>
  );
}

type DienosSavybes = {
  kelionesId: string;
  diena: PlanoDiena;
  dienuSkaicius: number;
  galiTvarkyti: boolean;
  vardai: Record<string, string>;
  vykdoma: boolean;
  redaguojamas: string | null;
  setRedaguojamas: (id: string | null) => void;
  onPerrikiuoti: (ids: string[]) => void;
  onSalinti: (irasas: PlanoIrasas) => void;
};

function Diena({ kelionesId, diena, dienuSkaicius, galiTvarkyti, vardai, vykdoma, redaguojamas, setRedaguojamas, onPerrikiuoti, onSalinti }: DienosSavybes) {
  const sensoriai = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const ids = diena.irasai.map((x) => x.id);
  const vieta = (id: string | number) => diena.irasai.find((x) => x.id === id)?.vieta ?? "";
  const nr = (id: string | number | undefined) => ids.indexOf(String(id)) + 1;

  // Lietuviški pranešimai ekrano skaitytuvams tempiant
  const pranesimai: Announcements = {
    onDragStart: ({ active }) => t("planas.tempimasPradetas", { vieta: vieta(active.id) }),
    onDragOver: ({ active, over }) => (over ? t("planas.tempimasVirs", { vieta: vieta(active.id), nr: nr(over.id) }) : undefined),
    onDragEnd: ({ active, over }) => (over ? t("planas.tempimasBaigtas", { vieta: vieta(active.id), nr: nr(over.id) }) : undefined),
    onDragCancel: () => t("planas.tempimasAtsauktas"),
  };

  function pabaiga({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    onPerrikiuoti(perkelti(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
  }

  const antrastesId = `diena-${diena.diena}`;
  return (
    <details open className="group" aria-labelledby={antrastesId}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
        <h2 id={antrastesId} className="text-xl font-bold">
          {t("planas.dienaN", { n: diena.diena })}
        </h2>
        <span className="text-neutral-600">{t("planas.veiklos", { n: diena.irasai.length })}</span>
        <ChevronDown aria-hidden="true" className="ml-auto size-5 transition-transform group-open:rotate-180" />
      </summary>

      {diena.irasai.length === 0 ? (
        <p className="mt-2 rounded-lg border-2 border-dashed border-neutral-600 bg-white p-4">
          {t("planas.tuscia")}{" "}
          <Link href={`/keliones/${kelionesId}/pasiulymai`} className="underline underline-offset-2 hover:text-akcentas">
            {t("planas.eitiIPasiulymus")}
          </Link>
        </p>
      ) : (
        <DndContext
          id={`planas-${diena.diena}`}
          sensors={sensoriai}
          collisionDetection={closestCenter}
          onDragEnd={pabaiga}
          accessibility={{ announcements: pranesimai, screenReaderInstructions: { draggable: t("planas.tempimoInstrukcija") } }}
        >
          <SortableContext items={ids} strategy={verticalListSortingStrategy}>
            <ol className="mt-2 space-y-3">
              {diena.irasai.map((irasas, i) => (
                <Veikla
                  key={irasas.id}
                  kelionesId={kelionesId}
                  irasas={irasas}
                  numeris={i + 1}
                  paskutinis={i === diena.irasai.length - 1}
                  dienuSkaicius={dienuSkaicius}
                  galiTvarkyti={galiTvarkyti}
                  autorius={irasas.autoriusId ? (vardai[irasas.autoriusId] ?? "") : ""}
                  vykdoma={vykdoma}
                  redaguojama={redaguojamas === irasas.id}
                  onRedaguoti={(taip) => setRedaguojamas(taip ? irasas.id : null)}
                  onPerkelti={(kryptis) => onPerrikiuoti(perkelti(ids, i, i + kryptis))}
                  onSalinti={() => onSalinti(irasas)}
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      )}
    </details>
  );
}

type VeiklosSavybes = {
  kelionesId: string;
  irasas: PlanoIrasas;
  numeris: number;
  paskutinis: boolean;
  dienuSkaicius: number;
  galiTvarkyti: boolean;
  autorius: string;
  vykdoma: boolean;
  redaguojama: boolean;
  onRedaguoti: (taip: boolean) => void;
  onPerkelti: (kryptis: -1 | 1) => void;
  onSalinti: () => void;
};

function Veikla(p: VeiklosSavybes) {
  const { irasas } = p;
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: irasas.id,
    disabled: !p.galiTvarkyti,
    attributes: { roleDescription: t("planas.rolesAprasymas") },
  });
  const stilius = dienosStilius(irasas.diena);

  return (
    <li
      ref={setNodeRef}
      id={`irasas-${irasas.id}`}
      aria-label={irasas.vieta}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`rounded-lg border-2 border-neutral-900 bg-white ${isDragging ? "relative z-10 shadow-lg" : ""} ${p.redaguojama ? "border-[3px]" : ""}`}
    >
      <div className="flex items-center gap-3 p-3">
        {p.galiTvarkyti && (
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={t("planas.tempti", { vieta: irasas.vieta })}
            className="flex min-h-11 min-w-11 cursor-grab touch-none items-center justify-center rounded text-neutral-700 hover:bg-neutral-100 active:cursor-grabbing"
          >
            <GripVertical aria-hidden="true" className="size-5" />
          </button>
        )}
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold"
          style={{ background: stilius.fonas, color: stilius.tekstas, borderColor: stilius.remelis }}
        >
          {p.numeris}
        </span>
        <div className="min-w-0 flex-1">
          <p className="break-words">
            <span className="sr-only">{p.numeris}. </span>
            {irasas.laikas && <strong className="mr-1.5">{irasas.laikas}</strong>}
            {irasas.vieta}
          </p>
          <p className="text-sm text-neutral-600">
            {p.autorius && t("planas.pasiule", { vardas: p.autorius })}
            {irasas.platuma === null && <span className="block">{t("planas.beVietos")}</span>}
          </p>
        </div>
        {p.galiTvarkyti && (
          <div className="flex shrink-0 gap-2">
            <PiktogramosMygtukas etikete={t("planas.keisti", { vieta: irasas.vieta })} aria-expanded={p.redaguojama} onClick={() => p.onRedaguoti(!p.redaguojama)}>
              <Pencil aria-hidden="true" className="size-4" />
            </PiktogramosMygtukas>
            <PiktogramosMygtukas etikete={t("planas.istrinti", { vieta: irasas.vieta })} onClick={p.onSalinti}>
              <Trash2 aria-hidden="true" className="size-4" />
            </PiktogramosMygtukas>
          </div>
        )}
      </div>
      {p.redaguojama && <Redagavimas {...p} />}
    </li>
  );
}

/** Dienos ir laiko keitimas bei „Aukštyn“ / „Žemyn“ (13 maketas – atidaryta Navonos aikštė). */
function Redagavimas({ kelionesId, irasas, numeris, paskutinis, dienuSkaicius, vykdoma, onRedaguoti, onPerkelti }: VeiklosSavybes) {
  const [diena, setDiena] = useState(String(irasas.diena));
  const [laikas, setLaikas] = useState(irasas.laikas ?? "");
  const [klaidos, setKlaidos] = useState<Record<string, string>>({});
  const [saugoma, pradeti] = useTransition();
  const rodyti = useTrumpasPranesimas();
  const id = `redaguoti-${irasas.id}`;

  function issaugoti() {
    pradeti(async () => {
      const r = await keistiPlanoIrasa(kelionesId, irasas.id, { diena, laikas });
      if (r.ok) {
        rodyti(r.pranesimas);
        onRedaguoti(false);
      } else if (r.klaidos) {
        setKlaidos(r.klaidos);
      } else {
        rodyti(r.klaida, "klaida");
      }
    });
  }

  const laukas = "min-h-11 rounded-md border border-neutral-500 bg-white px-3 text-base aria-invalid:border-2 aria-invalid:border-red-700 md:min-h-10";
  return (
    <div className="flex flex-wrap items-start gap-3 border-t-2 border-dashed border-neutral-400 p-3">
      <div>
        <div className="flex items-center gap-2">
          <label htmlFor={`${id}-diena`}>{t("planas.diena")}</label>
          <select
            id={`${id}-diena`}
            value={diena}
            onChange={(e) => setDiena(e.target.value)}
            aria-invalid={klaidos.diena ? true : undefined}
            aria-describedby={klaidos.diena ? `${id}-diena-klaida` : undefined}
            className={`${laukas} w-32`}
          >
            {Array.from({ length: dienuSkaicius }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {t("planas.dienaN", { n })}
              </option>
            ))}
          </select>
        </div>
        {klaidos.diena && (
          <p id={`${id}-diena-klaida`} className="mt-1 flex items-start gap-1 text-sm text-red-800">
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {klaidos.diena}
          </p>
        )}
      </div>
      <div>
        <div className="flex items-center gap-2">
          <label htmlFor={`${id}-laikas`}>{t("planas.laikas")}</label>
          <input
            id={`${id}-laikas`}
            value={laikas}
            onChange={(e) => setLaikas(e.target.value)}
            inputMode="numeric"
            autoComplete="off"
            maxLength={5}
            placeholder={t("planas.laikoFormatas")}
            aria-invalid={klaidos.laikas ? true : undefined}
            aria-describedby={klaidos.laikas ? `${id}-laikas-klaida` : undefined}
            className={`${laukas} w-24`}
          />
        </div>
        {klaidos.laikas && (
          <p id={`${id}-laikas-klaida`} className="mt-1 flex items-start gap-1 text-sm text-red-800">
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {klaidos.laikas}
          </p>
        )}
      </div>
      <div className="flex gap-2">
        <PiktogramosMygtukas etikete={t("planas.aukstynEtikete", { vieta: irasas.vieta })} disabled={vykdoma || numeris === 1} onClick={() => onPerkelti(-1)}>
          <ArrowUp aria-hidden="true" className="size-4" />
        </PiktogramosMygtukas>
        <PiktogramosMygtukas etikete={t("planas.zemynEtikete", { vieta: irasas.vieta })} disabled={vykdoma || paskutinis} onClick={() => onPerkelti(1)}>
          <ArrowDown aria-hidden="true" className="size-4" />
        </PiktogramosMygtukas>
      </div>
      <div className="ml-auto flex gap-2">
        <Mygtukas onClick={() => onRedaguoti(false)}>{t("planas.atsaukti")}</Mygtukas>
        <Mygtukas variantas="pagrindinis" disabled={saugoma} aria-busy={saugoma || undefined} onClick={issaugoti}>
          {saugoma ? t("bendra.kraunama") : t("planas.issaugoti")}
        </Mygtukas>
      </div>
    </div>
  );
}
