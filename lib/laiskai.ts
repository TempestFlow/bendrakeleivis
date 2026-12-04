// El. laiškų turinys (lietuviškai, N1.1). Naudotojų įvesti tekstai (kelionės pavadinimas,
// vardas) HTML laiške visada ekranuojami – kitaip juose būtų galima įterpti nuorodų ar žymių (N12.6).
import { data } from "@/lib/formatai";
import { pasiulymoReiksme } from "@/lib/balsavimas";
import { t } from "@/lib/i18n";

export type LaiskoTurinys = { tema: string; tekstas: string; html: string };

/** Paverčia tekstą saugiu HTML (& < > " ' → simbolių nuorodos). */
export function ekranuotiHtml(tekstas: string): string {
  return tekstas
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

type LaiskoMygtukas = { tekstas: string; nuoroda: string };

/** Bendras laiško HTML apvalkalas: pastraipos ir (jei yra) vienas mygtukas-nuoroda po `vieta` pastraipų. */
function html(pastraipos: string[], mygtukas?: LaiskoMygtukas, vieta = 2): string {
  const turinys = pastraipos.map((p) => `<p>${ekranuotiHtml(p)}</p>`);
  if (mygtukas) {
    turinys.splice(
      vieta,
      0,
      `<p><a href="${ekranuotiHtml(mygtukas.nuoroda)}" style="display:inline-block;padding:10px 18px;background:#115e59;color:#ffffff;text-decoration:none;border-radius:6px">${ekranuotiHtml(mygtukas.tekstas)}</a></p>`,
    );
  }
  return `<!doctype html><html lang="lt"><body style="font-family:Arial,sans-serif;color:#1b1b1b;line-height:1.5">${turinys.join("")}<p style="color:#555555;font-size:13px">${ekranuotiHtml(t("laiskai.paraste"))}</p></body></html>`;
}

/** Kvietimo į kelionę laiškas (R3.1, TA12). */
export function kvietimoLaiskas(p: { organizatorius: string; pavadinimas: string; nuoroda: string; galiojaIki: string }): LaiskoTurinys {
  const kintamieji = { organizatorius: p.organizatorius, pavadinimas: p.pavadinimas };
  const pastraipos = [
    t("laiskai.kvietimoSveiki"),
    t("laiskai.kvietimoTekstas", kintamieji),
    t("laiskai.kvietimoGalioja", { data: data(p.galiojaIki) }),
    t("laiskai.kvietimoNeprase"),
  ];
  return {
    tema: t("laiskai.kvietimoTema", kintamieji),
    tekstas: [...pastraipos.slice(0, 2), `${t("laiskai.kvietimoMygtukas")}: ${p.nuoroda}`, ...pastraipos.slice(2), t("laiskai.paraste")].join("\n\n"),
    html: html(pastraipos, { tekstas: t("laiskai.kvietimoMygtukas"), nuoroda: p.nuoroda }),
  };
}

/**
 * Paprastas laiškas: pastraipos, po jų mygtukas-nuoroda ir paraštė.
 * Tekstinėje versijoje vietoje mygtuko – „Mygtukas: nuoroda“.
 */
function laiskas(tema: string, pastraipos: string[], mygtukas: LaiskoMygtukas): LaiskoTurinys {
  return {
    tema,
    tekstas: [...pastraipos, `${mygtukas.tekstas}: ${mygtukas.nuoroda}`, t("laiskai.paraste")].join("\n\n"),
    html: html(pastraipos, mygtukas, pastraipos.length),
  };
}

/** Naujas pasiūlymas – kitiems nariams (P3, TA42). `pasiulymas` – jau suformuotas aprašymas. */
export function pasiulymoLaiskas(p: { kelione: string; autorius: string; pasiulymas: string; komentaras: string | null; nuoroda: string }): LaiskoTurinys {
  const pastraipos = [
    t("laiskai.pasiulymoTekstas", { autorius: p.autorius, pasiulymas: p.pasiulymas }),
    ...(p.komentaras ? [t("laiskai.pasiulymoKomentaras", { komentaras: p.komentaras })] : []),
    t("laiskai.pasiulymoKviesti"),
  ];
  return laiskas(t("laiskai.pasiulymoTema", { kelione: p.kelione }), pastraipos, { tekstas: t("laiskai.balsuoti"), nuoroda: p.nuoroda });
}

/** Balsavimo rezultatai – visiems nariams (P3). `eilutes` – po vieną kiekvienam pasiūlymui. */
export function rezultatuLaiskas(p: { kelione: string; eilutes: string[]; nuoroda: string }): LaiskoTurinys {
  return laiskas(
    t("laiskai.rezultatuTema", { kelione: p.kelione }),
    [t("laiskai.rezultatuTekstas"), ...p.eilutes.map((e) => `• ${e}`)],
    { tekstas: t("laiskai.atidarytiKelione"), nuoroda: p.nuoroda },
  );
}

/**
 * Atsiskaitymo laiškai (P3, R7.1, R7.2): „pazymetas“ – gavėjui, kad patvirtintų;
 * „patvirtintas“ ir „atmestas“ – mokėtojui.
 */
export function atsiskaitymoLaiskas(p: {
  ivykis: "pazymetas" | "patvirtintas" | "atmestas";
  kelione: string;
  moketojas: string;
  gavejas: string;
  suma: string;
  nuoroda: string;
}): LaiskoTurinys {
  const k = { kelione: p.kelione, moketojas: p.moketojas, gavejas: p.gavejas, suma: p.suma };
  const mygtukas = { tekstas: t("laiskai.perziuretiIslaidas"), nuoroda: p.nuoroda };
  if (p.ivykis === "pazymetas") {
    return laiskas(t("laiskai.pazymetasTema", k), [t("laiskai.pazymetasTekstas", k), t("laiskai.pazymetasKviesti")], mygtukas);
  }
  if (p.ivykis === "patvirtintas") {
    return laiskas(t("laiskai.patvirtintasTema", k), [t("laiskai.patvirtintasTekstas", k)], mygtukas);
  }
  return laiskas(t("laiskai.atmestasTema", k), [t("laiskai.atmestasTekstas", k), t("laiskai.atmestasPatarimas")], mygtukas);
}

/** Priminimas nebalsavusiam nariui po 48 val. (P4, TA43): visi tokie tos kelionės pasiūlymai viename laiške. */
export function priminimoLaiskas(p: { kelione: string; pasiulymai: string[]; nuoroda: string }): LaiskoTurinys {
  return laiskas(
    t("laiskai.priminimoTema", { kelione: p.kelione }),
    [t("laiskai.priminimoTekstas"), ...p.pasiulymai.map((x) => `• ${x}`), t("laiskai.priminimoPaaiskinimas")],
    { tekstas: t("laiskai.balsuoti"), nuoroda: p.nuoroda },
  );
}

/** Pasiūlymo aprašymas laiškui: „Koliziejus (2 diena)“, „kryptis – Roma“, „datos – 2027-06-10 – 2027-06-17“. */
export function pasiulymoAprasymas(p: { tipas: "vieta" | "kryptis" | "datos"; reiksme: string; diena: number | null }): string {
  if (p.tipas === "vieta") return t("laiskai.pasiulymasVieta", { reiksme: p.reiksme, diena: p.diena ?? 1 });
  if (p.tipas === "kryptis") return t("laiskai.pasiulymasKryptis", { reiksme: p.reiksme });
  return t("laiskai.pasiulymasDatos", { reiksme: pasiulymoReiksme("datos", p.reiksme) });
}
