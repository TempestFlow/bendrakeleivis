// Mygtuko veiksmo (be formos) rezultatas: trumpas pranešimas apie sėkmę arba klaidos tekstas.
// Atskiras failas, nes „use server“ failai gali eksportuoti tik asinchronines funkcijas.
export type MygtukoRezultatas = { ok: true; pranesimas: string } | { ok: false; klaida: string };
