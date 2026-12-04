// Demonstracinių duomenų konstantos. Fiksuoti UUID – kad `npm run seed` kiekvieną
// kartą sukurtų tą patį rezultatą, o testai galėtų rasti paskyras ir keliones.

/** Visų demonstracinių paskyrų slaptažodis (nurodytas README). */
export const DEMO_SLAPTAZODIS = "Demo12345";

/** Kvietimo kodas, kaip 01 makete (bendrakeleivis.lt/k/7fQ2mX9pLs4dR8vT). */
export const ROMOS_KVIETIMO_KODAS = "7fQ2mX9pLs4dR8vT";

type DemoPaskyra = {
  id: string;
  vardas: string;
  elPastas: string | null;
  /** Lietuvos laiku, „YYYY-MM-DD HH:MM“ */
  registracija: string;
  paskutinisPrisijungimas: string | null;
};

function uuid(n: number): string {
  return `00000000-0000-4000-8000-${n.toString().padStart(12, "0")}`;
}

// Registracijos ir prisijungimo datos – kaip 16 makete (administravimas).
export const PASKYROS = {
  admin: { id: uuid(1), vardas: "Administratorius", elPastas: "admin@example.com", registracija: "2026-06-01 09:00", paskutinisPrisijungimas: "2026-12-04 08:30" },
  jonas: { id: uuid(2), vardas: "Jonas", elPastas: "jonas@example.com", registracija: "2026-07-01 18:05", paskutinisPrisijungimas: "2026-12-04 08:10" },
  ona: { id: uuid(3), vardas: "Ona", elPastas: "ona@example.com", registracija: "2026-07-03 20:14", paskutinisPrisijungimas: "2026-12-04 09:02" },
  tomas: { id: uuid(4), vardas: "Tomas", elPastas: "tomas@example.com", registracija: "2026-08-10 12:30", paskutinisPrisijungimas: "2026-12-03 21:40" },
  egle: { id: uuid(5), vardas: "Eglė", elPastas: "egle@example.com", registracija: "2026-08-12 16:45", paskutinisPrisijungimas: "2026-12-04 07:58" },
  ruta: { id: uuid(6), vardas: "Rūta", elPastas: "ruta@example.com", registracija: "2026-09-02 10:00", paskutinisPrisijungimas: "2026-12-03 18:20" },
  mantas: { id: uuid(7), vardas: "Mantas", elPastas: "mantas@example.com", registracija: "2026-09-05 11:00", paskutinisPrisijungimas: "2026-12-01 09:12" },
  petras: { id: uuid(8), vardas: "Petras", elPastas: "petras@example.com", registracija: "2026-10-01 19:00", paskutinisPrisijungimas: "2026-10-20 21:03" },
  buves: { id: uuid(9), vardas: "Buvęs narys", elPastas: null, registracija: "2026-10-12 14:00", paskutinisPrisijungimas: null },
  lina: { id: uuid(10), vardas: "Lina", elPastas: "lina@example.com", registracija: "2026-10-14 08:20", paskutinisPrisijungimas: "2026-12-04 07:45" },
  agne: { id: uuid(11), vardas: "Agnė", elPastas: "agne@example.com", registracija: "2026-10-20 17:35", paskutinisPrisijungimas: "2026-12-02 20:05" },
} satisfies Record<string, DemoPaskyra>;

export type PaskyrosRaktas = keyof typeof PASKYROS;

/** Petras užblokuotas 2026-11-01 (16 maketas). */
export const PETRO_BLOKAVIMO_DATA = "2026-11-01 10:00";

export const KELIONES = {
  roma: "00000000-0000-4000-9000-000000000001",
  jura: "00000000-0000-4000-9000-000000000002",
  ryga: "00000000-0000-4000-9000-000000000003",
} as const;

/** Visi demonstracinių paskyrų el. paštai (pakartotiniam valymui). */
export const DEMO_EL_PASTAI = Object.values(PASKYROS)
  .map((p) => p.elPastas)
  .filter((e): e is string => e !== null);

export const DEMO_ID = Object.values(PASKYROS).map((p) => p.id);
