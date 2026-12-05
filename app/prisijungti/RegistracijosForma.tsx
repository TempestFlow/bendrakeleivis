"use client";

import { useActionState, useState, type ChangeEvent } from "react";
import { CircleAlert } from "lucide-react";
import { PateiktiMygtukas } from "@/components/ui/PateiktiMygtukas";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { SlaptazodzioLaukas } from "@/components/ui/SlaptazodzioLaukas";
import { TekstoLaukas } from "@/components/ui/TekstoLaukas";
import { t } from "@/lib/i18n";
import { registruotis, type FormosBusena } from "@/lib/veiksmai/paskyros";

type Savybes = { kvietimas?: string; grizti?: string };

/** Dešinė 09 maketo kortelė: registracija (R1.1) su sutikimu dėl privatumo politikos (N13.1). */
export function RegistracijosForma({ kvietimas, grizti }: Savybes) {
  const [busena, veiksmas] = useActionState<FormosBusena, FormData>(registruotis, {});
  const [laukai, setLaukai] = useState({ vardas: "", elPastas: "", slaptazodis: "", sutinku: false });
  const keisti = (laukas: keyof typeof laukai) => (e: ChangeEvent<HTMLInputElement>) =>
    setLaukai((l) => ({ ...l, [laukas]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  return (
    // React po formos veiksmo pats iškviečia form.reset(): teksto laukai išlieka, bet žymimieji
    // langeliai, radijo mygtukai ir sąrašai grįžtų į pradines reikšmes, nors būsena kita.
    // Atšaukiame tą atstatymą – įvesti duomenys po klaidos lieka (N4.1).
    <form action={veiksmas} onReset={(e) => e.preventDefault()} noValidate className="space-y-4">
      {kvietimas && <input type="hidden" name="kvietimas" value={kvietimas} />}
      {grizti && <input type="hidden" name="grizti" value={grizti} />}
      {busena.bendraKlaida && <Pranesimas tipas="klaida">{busena.bendraKlaida}</Pranesimas>}

      <TekstoLaukas
        id="registracijos-vardas"
        name="vardas"
        autoComplete="given-name"
        required
        maxLength={100}
        etikete={t("registracija.vardas")}
        value={laukai.vardas}
        onChange={keisti("vardas")}
        klaida={busena.klaidos?.vardas}
      />
      <TekstoLaukas
        id="registracijos-el-pastas"
        name="elPastas"
        type="email"
        autoComplete="email"
        required
        etikete={t("prisijungimas.elPastas")}
        placeholder={t("prisijungimas.elPastasPavyzdys")}
        value={laukai.elPastas}
        onChange={keisti("elPastas")}
        klaida={busena.klaidos?.elPastas}
      />
      <SlaptazodzioLaukas
        id="registracijos-slaptazodis"
        name="slaptazodis"
        autoComplete="new-password"
        required
        etikete={t("prisijungimas.slaptazodis")}
        pagalba={t("registracija.slaptazodzioPagalba")}
        value={laukai.slaptazodis}
        onChange={keisti("slaptazodis")}
        klaida={busena.klaidos?.slaptazodis}
      />

      <div>
        {/* Visa eilutė – etiketė, todėl paspaudžiamas plotas ne mažesnis nei 44 px (N14.4) */}
        <label htmlFor="registracijos-sutinku" className="flex min-h-11 items-center gap-3 py-1">
          <input
            id="registracijos-sutinku"
            name="sutinku"
            type="checkbox"
            required
            checked={laukai.sutinku}
            onChange={keisti("sutinku")}
            aria-invalid={busena.klaidos?.sutinku ? true : undefined}
            aria-describedby={busena.klaidos?.sutinku ? "registracijos-sutinku-klaida" : undefined}
            className="size-5 shrink-0 accent-akcentas"
          />
          <span>
            {t("registracija.sutinku")}{" "}
            <a href="/privatumas" target="_blank" rel="noopener" className="underline underline-offset-2">
              {t("registracija.privatumoPolitika")}
            </a>
          </span>
        </label>
        {busena.klaidos?.sutinku && (
          <p id="registracijos-sutinku-klaida" className="mt-1 flex items-start gap-1 text-sm text-red-800">
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {busena.klaidos.sutinku}
          </p>
        )}
      </div>

      <PateiktiMygtukas className="w-full">
        {kvietimas ? t("registracija.mygtukasSuKvietimu") : t("registracija.mygtukas")}
      </PateiktiMygtukas>
    </form>
  );
}
