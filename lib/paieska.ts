// Paieškos teksto paruošimas Supabase (PostgREST) filtrui
//   .or(`vardas.ilike.${s},el_pastas.ilike.${s}`)
// Naudotojo tekstas niekada nejungiamas į SQL – PostgREST jį perduoda kaip
// parametrą. Tačiau filtro eilutėje kableliai ir skliaustai turi ypatingą reikšmę,
// o LIKE šablone – % ir _, todėl tekstą reikia ekranuoti (N12.6, TA48).

/** Tekstas → PostgREST filtro reikšmė „"%…%"“, kurioje visi simboliai reiškia tik save. */
export function ilikeSablonas(tekstas: string): string {
  const like = tekstas
    .trim()
    .slice(0, 100)
    .replace(/[\\%_]/g, (s) => `\\${s}`); // LIKE: \ % _ → \\ \% \_
  // PostgREST: reikšmė dvigubose kabutėse, viduje \ ir " ekranuojami
  const kabutese = `%${like}%`.replace(/[\\"]/g, (s) => `\\${s}`);
  return `"${kabutese}"`;
}
