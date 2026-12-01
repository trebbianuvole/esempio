"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, requireSession } from "@/lib/supabase-server";
import { normalizeIsbn } from "@/lib/isbn";
import { READING_STATUSES } from "@/lib/labels";
import { LUOGHI, QUARTIERI } from "@/lib/torino";
import { romeLocalToIso } from "@/lib/time";
import { sendNotice } from "@/lib/email";
import { formatDate } from "@/lib/labels";

function go(path: string, kind: "ok" | "errore", message: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}${kind}=${encodeURIComponent(message)}`);
}

function str(fd: FormData, key: string, max = 500) {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function cleanDbError(message: string) {
  // Le funzioni del database restituiscono già messaggi in italiano
  return message.replace(/^.*?ERROR:\s*/, "");
}

/* ----------------------------- Libri ----------------------------- */

export async function addCopy(fd: FormData) {
  const { supabase, user } = await requireSession();
  const title = str(fd, "title", 300);
  const author = str(fd, "author", 300);
  const rawIsbn = str(fd, "isbn", 20);
  const isbn = rawIsbn ? normalizeIsbn(rawIsbn) : null;
  const back = "/libri/nuovo?manuale=1";
  if (!title) go(back, "errore", "Il titolo è obbligatorio.");
  if (rawIsbn && !isbn) go(back, "errore", "L'ISBN non sembra valido: controllalo o lascia il campo vuoto.");

  const yearRaw = Number(str(fd, "year", 4));
  const year = Number.isInteger(yearRaw) && yearRaw > 1400 && yearRaw <= new Date().getFullYear() + 1 ? yearRaw : null;
  const cover = str(fd, "cover", 600);
  const coverUrl = /^https:\/\//.test(cover) ? cover : null;

  // 1. Trova l'opera: stessa edizione già in catalogo, oppure stesso titolo e autore
  let workId: string | null = null;
  if (isbn) {
    const { data } = await supabase.from("copies").select("work_id").eq("isbn", isbn).limit(1).maybeSingle();
    workId = data?.work_id ?? null;
  }
  if (!workId) {
    const { data } = await supabase
      .from("works")
      .select("id")
      .ilike("title", title.replace(/[%_\\]/g, "\\$&"))
      .ilike("author", author.replace(/[%_\\]/g, "\\$&"))
      .limit(1)
      .maybeSingle();
    workId = data?.id ?? null;
  }
  if (!workId) {
    const { data, error } = await supabase
      .from("works")
      .insert({ title, author, cover_url: coverUrl, description: str(fd, "description", 3000) || null, created_by: user.id })
      .select("id")
      .single();
    if (error || !data) go(back, "errore", "Non è stato possibile salvare il libro. Riprova.");
    workId = data.id;
  }

  // 2. Crea la copia fisica
  const tags = str(fd, "tags", 300)
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 10);
  const { data: copy, error } = await supabase
    .from("copies")
    .insert({
      work_id: workId,
      owner_id: user.id,
      isbn,
      publisher: str(fd, "publisher", 200) || null,
      published_year: year,
      cover_url: coverUrl,
      tags,
      shelf: str(fd, "shelf", 100) || null,
      notes: str(fd, "notes", 1000) || null,
      visibility: fd.get("visibility") === "private" ? "private" : "public",
      lendable: fd.get("purpose") === "lend",
    })
    .select("id")
    .single();
  if (error || !copy) go(back, "errore", "Non è stato possibile salvare il libro. Riprova.");

  // 3. Stato di lettura facoltativo
  const status = str(fd, "reading_status", 20);
  if (READING_STATUSES.some((s) => s.value === status)) {
    await supabase.from("reading_status").upsert({ user_id: user.id, work_id: workId, status, updated_at: new Date().toISOString() });
  }

  revalidatePath("/libreria");
  go(`/libri/${copy.id}`, "ok", "Libro aggiunto alla tua libreria.");
}

export async function updateCopy(fd: FormData) {
  const { supabase } = await requireSession();
  const id = str(fd, "id", 40);
  const tags = str(fd, "tags", 300)
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 10);
  const { error } = await supabase
    .from("copies")
    .update({
      visibility: fd.get("visibility") === "private" ? "private" : "public",
      lendable: fd.get("purpose") === "lend",
      shelf: str(fd, "shelf", 100) || null,
      notes: str(fd, "notes", 1000) || null,
      tags,
    })
    .eq("id", id);
  if (error) go(`/libri/${id}`, "errore", "Modifica non riuscita.");
  revalidatePath(`/libri/${id}`);
  go(`/libri/${id}`, "ok", "Modifiche salvate.");
}

export async function deleteCopy(fd: FormData) {
  const { supabase } = await requireSession();
  const id = str(fd, "id", 40);
  const { count } = await supabase
    .from("loans")
    .select("id", { count: "exact", head: true })
    .eq("copy_id", id)
    .in("status", ["accepted", "scheduled", "active"]);
  if (count) go(`/libri/${id}`, "errore", "Questo libro è impegnato in un prestito: potrai eliminarlo dopo la restituzione.");
  await supabase.from("copies").delete().eq("id", id);
  revalidatePath("/libreria");
  go("/libreria", "ok", "Libro eliminato dalla tua libreria.");
}

/* ----------------------------- Prestiti ----------------------------- */

export async function requestLoan(fd: FormData) {
  const { supabase, profile } = await requireSession();
  const copyId = str(fd, "copy_id", 40);
  const { data: loanId, error } = await supabase.rpc("request_loan", { p_copy: copyId, p_message: str(fd, "message", 500) });
  if (error) go(`/libri/${copyId}`, "errore", cleanDbError(error.message));

  const { data: loan } = await supabase
    .from("loans")
    .select("owner_id, copies(works(title))")
    .eq("id", loanId as string)
    .single<{ owner_id: string; copies: { works: { title: string } } }>();
  if (loan) {
    await sendNotice(
      loan.owner_id,
      "nuova richiesta di prestito",
      `${profile.nickname} (${profile.neighborhood}) ti ha chiesto in prestito «${loan.copies.works.title}». Apri l'app per accettare e proporre un luogo d'incontro.`,
    );
  }
  revalidatePath("/prestiti");
  go("/prestiti", "ok", "Richiesta inviata! Riceverai un avviso quando il proprietario risponde.");
}

const EMAIL_FOR_ACTION: Record<string, { subject: string; text: (who: string, title: string, extra: string) => string }> = {
  accept: {
    subject: "richiesta accettata",
    text: (w, t, e) => `${w} ha accettato di prestarti «${t}» e propone: ${e}. Apri l'app per confermare.`,
  },
  reject: { subject: "richiesta non accettata", text: (w, t) => `${w} questa volta non può prestarti «${t}».` },
  cancel: { subject: "richiesta annullata", text: (w, t) => `${w} ha annullato la richiesta di prestito per «${t}».` },
  propose: { subject: "nuova proposta di incontro", text: (w, t, e) => `${w} propone per «${t}»: ${e}. Apri l'app per confermare.` },
  confirm_place: { subject: "incontro confermato", text: (w, t, e) => `${w} ha confermato l'incontro per «${t}»: ${e}.` },
  handover: { subject: "prestito iniziato", text: (w, t, e) => `${w} ti ha consegnato «${t}». Buona lettura! Da restituire entro il ${e}.` },
  borrower_returned: { subject: "libro restituito", text: (w, t) => `${w} dice di averti restituito «${t}». Apri l'app per confermare.` },
  confirm_return: { subject: "restituzione confermata", text: (w, t) => `${w} ha confermato la restituzione di «${t}». Grazie per aver fatto girare i libri!` },
};

export async function loanAction(fd: FormData) {
  const { supabase, profile, user } = await requireSession();
  const loanId = str(fd, "loan_id", 40);
  const action = str(fd, "action", 30);

  let place: string | null = null;
  let meetAt: string | null = null;
  if (action === "accept" || action === "propose") {
    place = str(fd, "place", 200);
    if (!LUOGHI.includes(place)) go("/prestiti", "errore", "Scegli un luogo dall'elenco.");
    meetAt = romeLocalToIso(str(fd, "meet_at", 20));
    if (!meetAt) go("/prestiti", "errore", "Indica giorno e ora dell'incontro.");
    if (new Date(meetAt) < new Date(Date.now() - 60 * 60 * 1000)) go("/prestiti", "errore", "La data dell'incontro è già passata.");
  }

  const { error } = await supabase.rpc("loan_action", {
    p_loan: loanId,
    p_action: action,
    p_place: place,
    p_meet_at: meetAt,
    p_note: str(fd, "note", 300) || null,
  });
  if (error) go("/prestiti", "errore", cleanDbError(error.message));

  const { data: loan } = await supabase
    .from("loans")
    .select("owner_id, borrower_id, place, meet_at, place_note, due_at, copies(works(title))")
    .eq("id", loanId)
    .single<{
      owner_id: string;
      borrower_id: string | null;
      place: string | null;
      meet_at: string | null;
      place_note: string | null;
      due_at: string | null;
      copies: { works: { title: string } };
    }>();
  const tpl = EMAIL_FOR_ACTION[action];
  if (loan && tpl) {
    const other = loan.owner_id === user.id ? loan.borrower_id : loan.owner_id;
    const meeting = `${loan.place}, ${formatDate(loan.meet_at, true)}${loan.place_note ? ` (${loan.place_note})` : ""}`;
    const extra = action === "handover" ? formatDate(loan.due_at) : meeting;
    if (other) await sendNotice(other, tpl.subject, tpl.text(profile.nickname, loan.copies.works.title, extra));
  }

  revalidatePath("/prestiti");
  go("/prestiti", "ok", "Fatto!");
}

export async function markNotificationsRead() {
  const { supabase, user } = await requireSession();
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
  revalidatePath("/", "layout");
  redirect("/prestiti");
}

/* ----------------------------- Letture e recensioni ----------------------------- */

export async function setReadingStatus(fd: FormData) {
  const { supabase, user } = await requireSession();
  const workId = str(fd, "work_id", 40);
  const status = str(fd, "status", 20);
  const back = str(fd, "back", 200) || `/opere/${workId}`;
  if (status === "none") {
    await supabase.from("reading_status").delete().eq("user_id", user.id).eq("work_id", workId);
  } else if (READING_STATUSES.some((s) => s.value === status)) {
    await supabase.from("reading_status").upsert({ user_id: user.id, work_id: workId, status, updated_at: new Date().toISOString() });
  }
  revalidatePath(back);
  redirect(back);
}

export async function saveReview(fd: FormData) {
  const { supabase, user } = await requireSession();
  const workId = str(fd, "work_id", 40);
  const rating = Number(fd.get("rating"));
  if (!(rating >= 1 && rating <= 5 && rating * 2 === Math.floor(rating * 2)))
    go(`/opere/${workId}#recensisci`, "errore", "Scegli un voto da 1 a 5 stelle.");
  const { error } = await supabase.from("reviews").upsert(
    {
      user_id: user.id,
      work_id: workId,
      rating,
      body: str(fd, "body", 5000) || null,
      has_spoiler: fd.get("has_spoiler") === "on",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,work_id" },
  );
  if (error) go(`/opere/${workId}`, "errore", "Recensione non salvata. Riprova.");
  revalidatePath(`/opere/${workId}`);
  go(`/opere/${workId}`, "ok", "Recensione pubblicata.");
}

export async function deleteReview(fd: FormData) {
  const { supabase, user } = await requireSession();
  const workId = str(fd, "work_id", 40);
  await supabase.from("reviews").delete().eq("user_id", user.id).eq("work_id", workId);
  revalidatePath(`/opere/${workId}`);
  go(`/opere/${workId}`, "ok", "Recensione eliminata.");
}

/* ----------------------------- Profilo ----------------------------- */

export async function updateProfile(fd: FormData) {
  const { supabase, user } = await requireSession();
  const nickname = str(fd, "nickname", 30);
  const neighborhood = str(fd, "neighborhood", 60);
  if (!/^[\p{L}\p{N}_.\-]{3,30}$/u.test(nickname)) go("/profilo", "errore", "Nickname non valido (da 3 a 30 caratteri).");
  if (!QUARTIERI.includes(neighborhood)) go("/profilo", "errore", "Scegli un quartiere dall'elenco.");
  const { error } = await supabase
    .from("profiles")
    .update({ nickname, neighborhood, default_visibility: fd.get("default_visibility") === "private" ? "private" : "public" })
    .eq("id", user.id);
  if (error) go("/profilo", "errore", /duplicate|unique/i.test(error.message) ? "Questo nickname è già usato." : "Salvataggio non riuscito.");
  revalidatePath("/", "layout");
  go("/profilo", "ok", "Profilo aggiornato.");
}

export async function updatePassword(fd: FormData) {
  const { supabase } = await requireSession();
  const password = String(fd.get("password") ?? "");
  if (password.length < 8) go("/profilo/password", "errore", "La password deve avere almeno 8 caratteri.");
  const { error } = await supabase.auth.updateUser({ password });
  if (error) go("/profilo/password", "errore", "Cambio password non riuscito. Riprova.");
  go("/profilo", "ok", "Password cambiata.");
}

export async function deleteAccount(fd: FormData) {
  const { supabase, profile } = await requireSession();
  if (str(fd, "confirm_nickname", 30) !== profile.nickname)
    go("/profilo/elimina", "errore", "Per confermare scrivi esattamente il tuo nickname.");
  const { error } = await supabase.rpc("delete_my_account");
  if (error) go("/profilo/elimina", "errore", "Eliminazione non riuscita. Riprova o contatta l'amministrazione.");
  const client = await createClient();
  await client.auth.signOut();
  redirect("/?addio=1");
}
