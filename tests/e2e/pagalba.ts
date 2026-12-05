// Bendros E2E testų pagalbinės funkcijos.
import { expect, type Page } from "@playwright/test";
import { atkurtiDemonstracinius, sukurtiAdminKlienta } from "@/scripts/demo/atkurti";
import { DEMO_SLAPTAZODIS, PASKYROS, type PaskyrosRaktas } from "@/scripts/demo/duomenys";

export { KELIONES, PASKYROS, ROMOS_KVIETIMO_KODAS } from "@/scripts/demo/duomenys";
export { DEMO_SLAPTAZODIS };

/** Klientas su slaptu raktu – tik testų paruošimui ir rezultatų patikrinimui duomenų bazėje. */
export const admin = sukurtiAdminKlienta();

/** Atkuria demonstracinius duomenis (kiekvieno testų failo pradžioje). */
export async function atkurti(): Promise<void> {
  await atkurtiDemonstracinius(admin);
}

const sukurtos: string[] = [];

/** Unikalus testo el. paštas (domenas .test – tikri laiškai niekur neišsiunčiami). */
export function testoElPastas(zyme: string): string {
  return `${zyme}-${Date.now()}-${Math.floor(Math.random() * 1000)}@e2e.test`;
}

/** Nauja testo paskyra (per Auth administratoriaus API). */
export async function naujaPaskyra(vardas: string, slaptazodis = "Testas12345") {
  const elPastas = testoElPastas(vardas.toLowerCase());
  const { data, error } = await admin.auth.admin.createUser({
    email: elPastas,
    password: slaptazodis,
    email_confirm: true,
    user_metadata: { vardas },
  });
  if (error) throw new Error(error.message);
  sukurtos.push(data.user.id);
  return { id: data.user.id, elPastas, slaptazodis, vardas };
}

/** Įsiminti per sąsają sukurtą paskyrą, kad testų pabaigoje ji būtų ištrinta. */
export async function isimintiPaskyra(elPastas: string): Promise<string> {
  const { data } = await admin.from("naudotojas").select("id").eq("el_pastas", elPastas).single();
  sukurtos.push(data!.id);
  return data!.id;
}

/**
 * Ištrina testų sukurtas paskyras. Pirma atkuria demonstracinius duomenis – taip
 * pašalinamos ir testo paskyrų narystės demonstracinėse kelionėse.
 */
export async function isvalyti(): Promise<void> {
  await atkurti();
  if (!sukurtos.length) return;
  await admin.from("kelione").delete().in("organizatorius_id", sukurtos);
  for (const id of sukurtos) await admin.auth.admin.deleteUser(id);
  await admin.from("naudotojas").delete().in("id", sukurtos);
  sukurtos.length = 0;
}

/** Prisijungimo forma (kairė 09 maketo kortelė). */
export function prisijungimoForma(page: Page) {
  return page.getByRole("region", { name: "Prisijungimas" });
}

export function registracijosForma(page: Page) {
  return page.getByRole("region", { name: "Registracija" });
}

export async function ivestiPrisijungima(page: Page, elPastas: string, slaptazodis: string): Promise<void> {
  const forma = prisijungimoForma(page);
  await forma.getByLabel("El. paštas").fill(elPastas);
  await forma.getByLabel("Slaptažodis", { exact: true }).fill(slaptazodis);
  await forma.getByRole("button", { name: "Prisijungti", exact: true }).click();
}

/** Prisijungia demonstracine paskyra ir laukia, kol atsidarys pradžios langas. */
export async function prisijungti(page: Page, kas: PaskyrosRaktas): Promise<void> {
  await page.goto("/prisijungti");
  await ivestiPrisijungima(page, PASKYROS[kas].elPastas!, DEMO_SLAPTAZODIS);
  await expect(page).toHaveURL(kas === "admin" ? /\/admin\/paskyros/ : /\/keliones/);
}

// ---------------------------------------------------------------------
// Mailpit – vietinės Supabase pašto dėžutė (http://localhost:54324)
// ---------------------------------------------------------------------

// 127.0.0.1, ne localhost: Windows „Docker“ kartais nutraukia IPv6 (::1) ryšius
const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";

type Laiskas = { Subject: string; HTML: string; Text: string };

/**
 * Laukia paskutinio laiško nurodytam gavėjui (iki 30 s). Nutrūkęs ryšys – tiesiog bandoma dar kartą.
 * `po` – imami tik laiškai, gauti po šio laiko (Mailpit nevalomas, todėl demonstracinėms
 * paskyroms ten gali būti ankstesnių testų laiškų).
 */
export async function laiskas(elPastas: string, po?: Date): Promise<Laiskas> {
  // 1 s atsarga – Mailpit (Docker) ir kompiuterio laikrodžiai gali šiek tiek skirtis
  const nuo = po ? po.getTime() - 1_000 : 0;
  for (let i = 0; i < 60; i++) {
    try {
      const paieska = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${elPastas}"`)}`);
      const { messages } = (await paieska.json()) as { messages: { ID: string; Created: string }[] };
      const naujas = messages?.find((m) => Date.parse(m.Created) >= nuo);
      if (naujas) {
        const atsakymas = await fetch(`${MAILPIT}/api/v1/message/${naujas.ID}`);
        return (await atsakymas.json()) as Laiskas;
      }
    } catch {
      // bandoma dar kartą po pusės sekundės
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Laiškas ${elPastas} negautas per 30 s`);
}

/** Kiek laiškų gavo nurodytas gavėjas (Mailpit). */
export async function laiskuSkaicius(elPastas: string): Promise<number> {
  const paieska = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${elPastas}"`)}&limit=1`);
  const { messages_count } = (await paieska.json()) as { messages_count: number };
  return messages_count;
}

/** Laukia, kol puslapio Supabase Realtime prenumerata prisijungs (žymė <html data-realtime>). */
export async function lauktiRealtime(page: Page): Promise<void> {
  await page.locator("html[data-realtime='prisijungta']").waitFor({ state: "attached", timeout: 10_000 });
}

/**
 * Paspaudžiami elementai, mažesni nei 44 × 44 px (N14.4, TA53). Žymimiesiems langeliams ir
 * radijo mygtukams matuojama visa jų etiketė (ji irgi paspaudžiama). Išimtys, kaip WCAG 2.5.8:
 * nuorodos sakinio viduje (display: inline) ir paslėpti elementai.
 */
export async function perMaziElementai(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const MIN = 44;
    const elementai = document.querySelectorAll<HTMLElement>(
      "a[href], button, select, input:not([type=hidden]), textarea, summary, [role=button], [tabindex]:not([tabindex='-1'])",
    );
    const rezultatas: string[] = [];
    for (const el of elementai) {
      const stilius = getComputedStyle(el);
      if (stilius.visibility === "hidden" || el.closest("[aria-hidden=true], .sr-only, .leaflet-tile-pane")) continue;
      if (el.tagName === "A" && stilius.display === "inline") continue;
      let matuojamas: HTMLElement = el;
      if (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio")) matuojamas = el.closest("label") ?? el;
      const r = matuojamas.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.width < MIN - 0.5 || r.height < MIN - 0.5) {
        const pavadinimas = el.getAttribute("aria-label") ?? el.textContent?.trim().slice(0, 30) ?? "";
        rezultatas.push(`${el.tagName.toLowerCase()}${el.getAttribute("type") ? `[${el.getAttribute("type")}]` : ""} „${pavadinimas}“ ${Math.round(r.width)}×${Math.round(r.height)}`);
      }
    }
    return rezultatas;
  });
}
