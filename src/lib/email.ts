import "server-only";
import nodemailer from "nodemailer";
import { adminClient } from "./supabase-admin";
import { APP_NAME, siteUrl } from "./config";

function transport() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return null;
  return nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/**
 * Manda un avviso a un utente. Non fa nulla (e non dà errore) se le email
 * non sono ancora configurate: l'avviso resta comunque visibile nell'app.
 */
export async function sendNotice(userId: string, subject: string, text: string, path = "/prestiti") {
  try {
    const t = transport();
    const admin = adminClient();
    if (!t || !admin) return;
    const { data } = await admin.auth.admin.getUserById(userId);
    const to = data.user?.email;
    if (!to) return;
    const link = `${siteUrl()}${path}`;
    await t.sendMail({
      from: `${APP_NAME} <${process.env.GMAIL_USER}>`,
      to,
      subject: `${APP_NAME}: ${subject}`,
      text: `${text}\n\nApri ${APP_NAME}: ${link}\n\nRicevi questa email perché sei iscritto a ${APP_NAME}, l'app di prestito libri di Torino.`,
      html: `<div style="font-family:Georgia,serif;max-width:520px;margin:auto;color:#2b1d14">
<h2 style="color:#7a2e2e">${APP_NAME}</h2>
<p style="font-size:16px;line-height:1.5">${escapeHtml(text)}</p>
<p><a href="${link}" style="display:inline-block;background:#7a2e2e;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Apri ${APP_NAME}</a></p>
<p style="font-size:12px;color:#7d6a5c">Ricevi questa email perché sei iscritto a ${APP_NAME}, l'app di prestito libri di Torino.</p>
</div>`,
    });
  } catch (e) {
    console.error("Invio email non riuscito", e);
  }
}
