// Prisijungimo užraktas (N12.5): po 5 nesėkmingų bandymų iš eilės prisijungti
// negalima 15 min. Būsena laikoma Supabase Auth paskyros app_metadata (jį keisti
// gali tik serveris su slaptu raktu), todėl D3 duomenų modelio keisti nereikia.
// Čia – grynosios funkcijos (be duomenų bazės), kad jas būtų lengva patikrinti testais.

export const LEIDZIAMI_BANDYMAI = 5;

export type UzraktoBusena = {
  /** Kiek nesėkmingų bandymų iš eilės buvo nuo paskutinio užrakto ar sėkmingo prisijungimo. */
  nesekmingi_bandymai?: number;
  /** ISO laikas, iki kada prisijungti negalima. */
  uzrakinta_iki?: string | null;
};

/** Užrakto trukmė minutėmis iš LOGIN_LOCK_MINUTES (testams galima sutrumpinti), numatyta 15. */
export function uzraktoTrukme(reiksme = process.env.LOGIN_LOCK_MINUTES): number {
  const minutes = Number(reiksme);
  return Number.isFinite(minutes) && minutes > 0 ? minutes : 15;
}

/** Jei paskyra dabar užrakinta – kiek dar liko pilnų minučių (bent 1), kitaip null. */
export function likoMinuciu(busena: UzraktoBusena, dabar: Date): number | null {
  if (!busena.uzrakinta_iki) return null;
  const liko = new Date(busena.uzrakinta_iki).getTime() - dabar.getTime();
  return liko > 0 ? Math.max(1, Math.ceil(liko / 60_000)) : null;
}

/**
 * Nauja būsena po nesėkmingo bandymo. Penktas bandymas iš eilės užrakina paskyrą
 * `trukmeMin` minučių, o skaitiklis vėl pradedamas nuo nulio.
 */
export function poNesekmingoBandymo(
  busena: UzraktoBusena,
  dabar: Date,
  trukmeMin: number,
): { busena: UzraktoBusena; uzrakinta: boolean } {
  const bandymai = (busena.nesekmingi_bandymai ?? 0) + 1;
  if (bandymai >= LEIDZIAMI_BANDYMAI) {
    return {
      busena: {
        nesekmingi_bandymai: 0,
        uzrakinta_iki: new Date(dabar.getTime() + trukmeMin * 60_000).toISOString(),
      },
      uzrakinta: true,
    };
  }
  return { busena: { nesekmingi_bandymai: bandymai, uzrakinta_iki: null }, uzrakinta: false };
}

/** Sėkmingai prisijungus skaitiklis ir užraktas išvalomi. */
export const ISVALYTA: UzraktoBusena = { nesekmingi_bandymai: 0, uzrakinta_iki: null };

/** Ar būseną reikia išvalyti (kad be reikalo nesikreiptume į Auth API). */
export function reikiaIsvalyti(busena: UzraktoBusena): boolean {
  return (busena.nesekmingi_bandymai ?? 0) > 0 || Boolean(busena.uzrakinta_iki);
}
