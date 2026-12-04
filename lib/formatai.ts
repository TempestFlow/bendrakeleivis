// Sutarti formatai (N1.4): data 2027-06-10, laikas 14:30 (24 val.), suma 12,50 €.
// Visi laikai rodomi Lietuvos laiku – serveris (Vercel) veikia UTC zonoje, todėl zoną nurodome aiškiai.
export const LAIKO_ZONA = "Europe/Vilnius";

const euru = new Intl.NumberFormat("lt-LT", { style: "currency", currency: "EUR" });
const euruSuZenklu = new Intl.NumberFormat("lt-LT", {
  style: "currency",
  currency: "EUR",
  signDisplay: "exceptZero",
});

const datosDalys = new Intl.DateTimeFormat("lt-LT", {
  timeZone: LAIKO_ZONA,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Paverčia sumą skaičiumi; -0 ir labai mažas apvalinimo paklaidas laiko nuliu. */
function skaicius(reiksme: number | string): number {
  const n = typeof reiksme === "string" ? Number(reiksme) : reiksme;
  return Math.abs(n) < 0.005 ? 0 : n;
}

/** 12,50 € ; neigiama suma – su „−“ (Intl lietuviškai naudoja tikrą minuso ženklą U+2212). */
export function suma(eurais: number | string): string {
  return euru.format(skaicius(eurais));
}

/** Balansams: +142,00 €, −26,00 €, 0,00 €. */
export function sumaSuZenklu(eurais: number | string): string {
  return euruSuZenklu.format(skaicius(eurais));
}

/** Suma centais (skaičiavimai daromi centais, kad neliktų apvalinimo klaidų). */
export function sumaCentais(centai: number): string {
  return suma(centai / 100);
}

function dalys(reiksme: string | Date) {
  const d = typeof reiksme === "string" ? new Date(reiksme) : reiksme;
  const p = Object.fromEntries(datosDalys.formatToParts(d).map((x) => [x.type, x.value]));
  return { data: `${p.year}-${p.month}-${p.day}`, laikas: `${p.hour}:${p.minute}` };
}

/**
 * Data MMMM-MM-DD. Jei gauname tik datą be laiko (DB tipas `date`, pvz., „2027-06-10“),
 * grąžiname ją tokią pat – kitaip laiko zona galėtų ją „perkelti“ per vieną dieną.
 */
export function data(reiksme: string | Date): string {
  if (typeof reiksme === "string" && /^\d{4}-\d{2}-\d{2}$/.test(reiksme)) return reiksme;
  return dalys(reiksme).data;
}

/** Laikas 14:30. DB tipo `time` reikšmę („09:00:00“) sutrumpiname iki valandų ir minučių. */
export function laikas(reiksme: string | Date): string {
  if (typeof reiksme === "string" && /^\d{2}:\d{2}(:\d{2})?$/.test(reiksme)) return reiksme.slice(0, 5);
  return dalys(reiksme).laikas;
}

/** 2026-12-04 10:40 */
export function dataIrLaikas(reiksme: string | Date): string {
  const { data: d, laikas: l } = dalys(reiksme);
  return `${d} ${l}`;
}

/** 2027-06-10 – 2027-06-17 */
export function datuIntervalas(pradzia: string, pabaiga: string): string {
  return `${data(pradzia)} – ${data(pabaiga)}`;
}

/** Rikiavimas pagal lietuvių abėcėlę (N1.3): A, Ą, B, C, Č, …, I, Į, Y, J, … */
export function palygintiLietuviskai(a: string, b: string): number {
  return a.localeCompare(b, "lt");
}

/** Pirmoji vardo raidė apskritimui su inicialu. */
export function inicialas(vardas: string): string {
  return vardas.trim().charAt(0).toLocaleUpperCase("lt") || "?";
}
