"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import { isSupabaseConfigured, siteUrl } from "@/lib/config";
import { QUARTIERI } from "@/lib/torino";
import { ageFrom } from "@/lib/age";

function back(path: string, error: string, extra: Record<string, string> = {}): never {
  const q = new URLSearchParams({ errore: error, ...extra });
  redirect(`${path}?${q.toString()}`);
}

function safeNext(next: FormDataEntryValue | null) {
  const n = typeof next === "string" ? next : "";
  return n.startsWith("/") && !n.startsWith("//") ? n : "/esplora";
}

export async function signUp(formData: FormData) {
  if (!isSupabaseConfigured) redirect("/configurazione");
  const nickname = String(formData.get("nickname") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const neighborhood = String(formData.get("neighborhood") ?? "");
  const birth = String(formData.get("birth") ?? "");
  const rules = formData.get("rules") === "on";
  const keep = { nickname, email, neighborhood };

  if (!/^[\p{L}\p{N}_.\-]{3,30}$/u.test(nickname))
    back("/registrati", "Il nickname deve avere da 3 a 30 caratteri: lettere, numeri, punto, trattino o trattino basso.", keep);
  if (!QUARTIERI.includes(neighborhood)) back("/registrati", "Scegli il tuo quartiere dall'elenco.", keep);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth)) back("/registrati", "Inserisci la data di nascita.", keep);
  const age = ageFrom(birth);
  if (age < 14) back("/registrati", "Per iscriversi a Portici servono almeno 14 anni.", keep);
  if (age > 120) back("/registrati", "Controlla la data di nascita.", keep);
  if (password.length < 8) back("/registrati", "La password deve avere almeno 8 caratteri.", keep);
  if (!rules) back("/registrati", "Per iscriversi bisogna accettare il regolamento.", keep);

  const supabase = await createClient();
  const { data: taken } = await supabase.rpc("nickname_taken", { p_nickname: nickname });
  if (taken) back("/registrati", "Questo nickname è già usato: provane un altro.", keep);

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // la data di nascita NON viene salvata: solo l'indicazione "14 anni o più"
      data: { nickname, neighborhood, age_ok: true },
      emailRedirectTo: `${siteUrl()}/auth/callback`,
    },
  });
  if (error) {
    const msg = /registered/i.test(error.message)
      ? "Esiste già un account con questa email."
      : /rate limit/i.test(error.message)
        ? "Troppe email inviate in poco tempo: riprova tra qualche minuto."
        : "Registrazione non riuscita: " + error.message;
    back("/registrati", msg, keep);
  }
  redirect(`/verifica-email?email=${encodeURIComponent(email)}`);
}

export async function signIn(formData: FormData) {
  if (!isSupabaseConfigured) redirect("/configurazione");
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const msg = /not confirmed/i.test(error.message)
      ? "Devi ancora confermare l'email: controlla la posta (anche lo spam)."
      : "Email o password non corrette.";
    back("/accedi", msg, { email, next });
  }
  redirect(next);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function resendConfirmation(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${siteUrl()}/auth/callback` },
  });
  const q = new URLSearchParams({ email });
  q.set(error ? "errore" : "ok", error ? "Invio non riuscito, riprova tra qualche minuto." : "Email inviata di nuovo.");
  redirect(`/verifica-email?${q.toString()}`);
}

export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${siteUrl()}/auth/callback?next=/profilo/password` });
  redirect(`/accedi?ok=${encodeURIComponent("Se l'email è registrata, riceverai un link per cambiare la password.")}`);
}
