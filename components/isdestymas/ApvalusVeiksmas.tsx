import Link from "next/link";
import { Plus } from "lucide-react";

/**
 * Telefone pagrindinis lango veiksmas – apvalus „+“ virš apatinės juostos (17 maketas).
 * Kompiuteryje nerodomas: ten tas pats veiksmas yra įprastas mygtukas lange.
 */
export function ApvalusVeiksmas({ href, etikete }: { href: string; etikete: string }) {
  return (
    <Link
      href={href}
      aria-label={etikete}
      title={etikete}
      className="fixed right-4 bottom-20 z-40 inline-flex size-14 items-center justify-center rounded-full bg-akcentas text-white shadow-[2px_2px_0_rgba(0,0,0,0.25)] hover:bg-akcentas-tamsus md:hidden"
    >
      <Plus aria-hidden="true" className="size-7" />
    </Link>
  );
}
