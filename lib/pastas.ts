// El. laiškų siuntimas per SMTP (nodemailer). Vietoje laiškai patenka į Mailpit
// (http://localhost:54324), gamyboje – į pasirinktą SMTP paslaugą.
//
// Išorinės paslaugos sutrikimas (verslo taisyklė 22, N7.4): jei laiško išsiųsti nepavyksta,
// bandoma iš naujo iki 3 kartų, klaida įrašoma į žurnalą, o pats veiksmas (pvz., kvietimo
// sukūrimas) vis tiek lieka atliktas – kviečiantysis tik gauna pranešimą.
import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import type { LaiskoTurinys } from "@/lib/laiskai";

const BANDYMU = 3;

let transportas: Transporter | null = null;

function gautiTransporta(): Transporter {
  transportas ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? "127.0.0.1",
    port: Number(process.env.SMTP_PORT ?? 54325),
    // 465 – iškart šifruotas ryšys; kiti prievadai šifravimą įjungia per STARTTLS, jei serveris jį palaiko
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? "" } : undefined,
    connectionTimeout: 10_000,
  });
  return transportas;
}

/** Išsiunčia laišką. Grąžina true, jei pavyko (bent iš kelinto bandymo). */
export async function siustiLaiska(kam: string, laiskas: LaiskoTurinys): Promise<boolean> {
  for (let bandymas = 1; bandymas <= BANDYMU; bandymas++) {
    try {
      await gautiTransporta().sendMail({
        from: process.env.EMAIL_FROM ?? "Bendrakeleivis <noreply@bendrakeleivis.lt>",
        to: kam,
        subject: laiskas.tema,
        text: laiskas.tekstas,
        html: laiskas.html,
      });
      return true;
    } catch (klaida) {
      // Gavėjo adreso į žurnalą nerašome (asmens duomenys) – tik bandymo numerį ir klaidą
      console.error(`Laiško išsiųsti nepavyko (bandymas ${bandymas} iš ${BANDYMU}):`, klaida instanceof Error ? klaida.message : klaida);
      if (bandymas < BANDYMU) await new Promise((r) => setTimeout(r, 500 * bandymas));
    }
  }
  return false;
}
