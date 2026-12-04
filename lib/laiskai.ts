// El. laiškų turinys (lietuviškai, N1.1). Naudotojų įvesti tekstai (kelionės pavadinimas,
// vardas) HTML laiške visada ekranuojami – kitaip juose būtų galima įterpti nuorodų ar žymių (N12.6).
import { data } from "@/lib/formatai";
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

/** Bendras laiško HTML apvalkalas: pastraipos ir (jei yra) vienas mygtukas-nuoroda. */
function html(pastraipos: string[], mygtukas?: { tekstas: string; nuoroda: string }): string {
  const turinys = pastraipos.map((p) => `<p>${ekranuotiHtml(p)}</p>`);
  if (mygtukas) {
    turinys.splice(
      2,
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
