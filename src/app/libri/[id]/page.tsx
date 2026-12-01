import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireSession } from "@/lib/supabase-server";
import { BookCover } from "@/components/BookCover";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { deleteCopy, requestLoan, updateCopy } from "../../actions";
import { LOAN_STATUS_LABEL, type LoanStatus, formatDate } from "@/lib/labels";

export const metadata: Metadata = { title: "Libro" };

type Copy = {
  id: string;
  owner_id: string;
  isbn: string | null;
  publisher: string | null;
  published_year: number | null;
  cover_url: string | null;
  tags: string[];
  shelf: string | null;
  notes: string | null;
  visibility: "public" | "private";
  lendable: boolean;
  available: boolean;
  works: { id: string; title: string; author: string; cover_url: string | null; description: string | null };
  profiles: { nickname: string; neighborhood: string };
};

export default async function Libro({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, user } = await requireSession(`/libri/${id}`);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();

  const { data: copy } = await supabase
    .from("copies")
    .select("*, works(id, title, author, cover_url, description), profiles!copies_owner_id_fkey(nickname, neighborhood)")
    .eq("id", id)
    .maybeSingle<Copy>();
  if (!copy) notFound();

  const mine = copy.owner_id === user.id;
  const { data: loans } = await supabase
    .from("loans")
    .select("id, status, created_at, borrower_id, borrower:profiles!loans_borrower_id_fkey(nickname)")
    .eq("copy_id", id)
    .order("created_at", { ascending: false })
    .returns<{ id: string; status: LoanStatus; created_at: string; borrower_id: string; borrower: { nickname: string } | null }[]>();
  const myOpen = (loans ?? []).find((l) => l.borrower_id === user.id && ["requested", "accepted", "scheduled", "active"].includes(l.status));
  const w = copy.works;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href={mine ? "/libreria" : "/esplora"} className="text-sm text-muted hover:underline">
        ← {mine ? "La mia libreria" : "Esplora"}
      </Link>
      <Flash ok={sp.ok} error={sp.errore} />

      <section className="flex gap-4">
        <BookCover src={copy.cover_url ?? w.cover_url} title={w.title} className="w-28 md:w-40" />
        <div className="min-w-0 flex-1 space-y-2">
          <h1 className="text-2xl font-semibold leading-tight md:text-3xl">{w.title}</h1>
          <p className="text-lg text-muted">{w.author}</p>
          <p className="text-sm text-muted">
            {[copy.publisher, copy.published_year, copy.isbn && `ISBN ${copy.isbn}`].filter(Boolean).join(" · ")}
          </p>
          <div className="flex flex-wrap gap-1">
            {copy.tags.map((t) => (
              <span key={t} className="chip">#{t}</span>
            ))}
          </div>
          <Link href={`/opere/${w.id}`} className="link inline-block text-sm">Recensioni e stato di lettura →</Link>
        </div>
      </section>

      {w.description && <p className="max-w-prose whitespace-pre-line text-sm leading-relaxed text-muted">{w.description.slice(0, 700)}{w.description.length > 700 ? "…" : ""}</p>}

      {!mine && (
        <section className="card space-y-3">
          <p>
            Copia di <strong>{copy.profiles.nickname}</strong> · {copy.profiles.neighborhood}
          </p>
          {copy.notes && <p className="text-sm text-muted">Note: {copy.notes}</p>}
          {myOpen ? (
            <p className="alert-ok">
              Hai già una richiesta per questo libro ({LOAN_STATUS_LABEL[myOpen.status].toLowerCase()}).{" "}
              <Link href="/prestiti" className="link">Vai ai prestiti</Link>
            </p>
          ) : !copy.lendable ? (
            <p className="text-muted">Questo libro è solo in elenco: il proprietario non lo presta.</p>
          ) : !copy.available ? (
            <p className="text-muted">In questo momento il libro è in prestito. Riprova più avanti.</p>
          ) : (
            <form action={requestLoan} className="space-y-3">
              <input type="hidden" name="copy_id" value={copy.id} />
              <label className="label" htmlFor="message">Messaggio per {copy.profiles.nickname} (facoltativo)</label>
              <textarea id="message" name="message" maxLength={500} className="input min-h-20" placeholder="Ciao! Mi piacerebbe leggerlo. Sono di solito in zona…" />
              <SubmitButton className="btn w-full sm:w-auto">Chiedi in prestito</SubmitButton>
              <p className="hint">Il prestito dura 30 giorni dalla consegna. Ci si incontra in un luogo pubblico.</p>
            </form>
          )}
        </section>
      )}

      {mine && (
        <>
          <form action={updateCopy} className="card space-y-4">
            <h2 className="text-xl font-semibold">La tua copia</h2>
            <input type="hidden" name="id" value={copy.id} />
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="purpose">Scopo</label>
                <select className="input" id="purpose" name="purpose" defaultValue={copy.lendable ? "lend" : "list"}>
                  <option value="lend">Prestarlo</option>
                  <option value="list">Solo elenco</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor="visibility">Chi può vederlo</label>
                <select className="input" id="visibility" name="visibility" defaultValue={copy.visibility}>
                  <option value="public">Tutti</option>
                  <option value="private">Solo io</option>
                </select>
              </div>
            </div>
            <div>
              <label className="label" htmlFor="shelf">Posizione sugli scaffali</label>
              <input className="input" id="shelf" name="shelf" defaultValue={copy.shelf ?? ""} />
            </div>
            <div>
              <label className="label" htmlFor="tags">Tag (separati da virgole)</label>
              <input className="input" id="tags" name="tags" defaultValue={copy.tags.join(", ")} />
            </div>
            <div>
              <label className="label" htmlFor="notes">Note</label>
              <textarea className="input min-h-20" id="notes" name="notes" defaultValue={copy.notes ?? ""} />
            </div>
            <SubmitButton>Salva</SubmitButton>
          </form>

          <section className="card">
            <h2 className="mb-2 text-xl font-semibold">Prestiti di questa copia</h2>
            {(loans ?? []).length === 0 ? (
              <p className="text-muted">Nessuna richiesta per ora.</p>
            ) : (
              <ul className="divide-y divide-line">
                {(loans ?? []).map((l) => (
                  <li key={l.id} className="flex justify-between gap-2 py-2 text-sm">
                    <span>{l.borrower?.nickname ?? "Utente eliminato"} · {formatDate(l.created_at)}</span>
                    <span className="chip">{LOAN_STATUS_LABEL[l.status]}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/prestiti" className="link mt-2 inline-block text-sm">Gestisci i prestiti →</Link>
          </section>

          <form action={deleteCopy} className="text-right">
            <input type="hidden" name="id" value={copy.id} />
            <SubmitButton className="btn-ghost btn-sm" confirmText="Eliminare questo libro dalla tua libreria?">
              Elimina dalla libreria
            </SubmitButton>
          </form>
        </>
      )}
    </div>
  );
}
