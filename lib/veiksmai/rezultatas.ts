// Mygtuko veiksmo (be formos) rezultatas: trumpas pranešimas apie sėkmę arba klaidos tekstas.
// Atskiras failas, nes „use server“ failai gali eksportuoti tik asinchronines funkcijas.
// `ispejimas` – veiksmas atliktas, bet kas nors šalutinio nepavyko (pvz., el. laiškai, N7.4).
export type MygtukoRezultatas = { ok: true; pranesimas: string; ispejimas?: string } | { ok: false; klaida: string };
