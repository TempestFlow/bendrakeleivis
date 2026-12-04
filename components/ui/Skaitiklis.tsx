/**
 * Skaičius burbule (prie skirtukų ir varpelio). Ekrano skaitytuvams skaičius perduodamas
 * tėvinio elemento tekstu, todėl pats burbulas paslėptas nuo jų (aria-hidden).
 */
export function Skaitiklis({ kiekis, className = "" }: { kiekis: number; className?: string }) {
  if (kiekis <= 0) return null;
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-akcentas-tamsus px-1.5 text-xs leading-none font-bold text-white ${className}`}
    >
      {kiekis}
    </span>
  );
}
