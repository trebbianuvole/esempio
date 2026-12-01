import Link from "next/link";
import type { Metadata } from "next";
import { requireSession } from "@/lib/supabase-server";
import { lookupIsbn, normalizeIsbn, type BookData } from "@/lib/isbn";
import { addCopy } from "../../actions";
import { BookCover } from "@/components/BookCover";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { READING_STATUSES } from "@/lib/labels";

export const metadata: Metadata = { title: "Aggiungi un libro" };

export default async function NuovoLibro({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { profile } = await requireSession("/libri/nuovo");
  const sp = await searchParams;
  const rawIsbn = (sp.isbn ?? "").trim();
  const isbn = rawIsbn ? normalizeIsbn(rawIsbn) : null;

  let found: BookData | null = null;
  let message: string | undefined;
  if (rawIsbn && !isbn) message = "Questo ISBN non sembra valido. Controlla le cifre, oppure inserisci il libro a mano.";
  if (isbn) {
    found = await lookupIsbn(isbn);
    if (!found) message = "Non abbiamo trovato questo ISBN nei cataloghi. Nessun problema: completa i dati a mano.";
  }
  const showForm = Boolean(found || sp.manuale || isbn);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <Link href="/libreria" className="text-sm text-muted hover:underline">← La mia libreria</Link>
        <h1 className="mt-1 text-3xl font-semibold">Aggiungi un libro</h1>
      </div>
      <Flash error={sp.errore} />

      <form className="card space-y-3" action="/libri/nuovo">
        <label className="label" htmlFor="isbn-search">Codice ISBN</label>
        <div className="flex gap-2">
          <input
            id="isbn-search"
            name="isbn"
            className="input"
            inputMode="numeric"
            placeholder="Es. 9788806219352"
            defaultValue={rawIsbn}
            autoFocus={!showForm}
          />
          <button className="btn shrink-0" type="submit">Cerca</button>
        </div>
        <p className="hint">Lo trovi sul retro, vicino al codice a barre (inizia con 978 o 979). Cerchiamo in Open Library e Google Books.</p>
        {!showForm && (
          <p className="text-sm">
            Libro vecchio o senza ISBN? <Link href="/libri/nuovo?manuale=1" className="link">Inseriscilo a mano</Link>
          </p>
        )}
      </form>

      {message && <p className={found ? "alert-ok" : "alert-error"}>{message}</p>}

      {showForm && (
        <form action={addCopy} className="card space-y-4">
          {found && (
            <div className="flex gap-3 rounded-xl bg-surface-2 p-3">
              <BookCover src={found.cover} title={found.title} className="w-16" />
              <div className="text-sm">
                <p className="font-medium">Trovato su {found.source}</p>
                <p className="text-muted">Controlla i dati e correggili se serve.</p>
              </div>
            </div>
          )}
          <fieldset className="space-y-3">
            <legend className="mb-2 font-serif text-lg font-semibold">Il libro</legend>
            <div>
              <label className="label" htmlFor="title">Titolo *</label>
              <input className="input" id="title" name="title" required defaultValue={found?.title} />
            </div>
            <div>
              <label className="label" htmlFor="author">Autore</label>
              <input className="input" id="author" name="author" defaultValue={found?.author} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="isbn">ISBN</label>
                <input className="input" id="isbn" name="isbn" inputMode="numeric" defaultValue={isbn ?? ""} />
              </div>
              <div>
                <label className="label" htmlFor="year">Anno</label>
                <input className="input" id="year" name="year" inputMode="numeric" maxLength={4} defaultValue={found?.year} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="publisher">Editore</label>
              <input className="input" id="publisher" name="publisher" defaultValue={found?.publisher} />
            </div>
            <div>
              <label className="label" htmlFor="cover">Indirizzo della copertina (facoltativo)</label>
              <input className="input" id="cover" name="cover" type="url" placeholder="https://…" defaultValue={found?.cover} />
            </div>
            {found?.description && <input type="hidden" name="description" value={found.description.slice(0, 3000)} />}
          </fieldset>

          <fieldset className="space-y-3 border-t border-line pt-4">
            <legend className="mb-2 font-serif text-lg font-semibold">La tua copia</legend>
            <div>
              <span className="label">Cosa vuoi farne?</span>
              <div className="grid grid-cols-2 gap-2">
                <label className="card flex cursor-pointer items-center gap-2 p-3 has-[:checked]:border-accent">
                  <input type="radio" name="purpose" value="lend" defaultChecked className="accent-[var(--accent)]" />
                  <span><strong className="block">Prestarlo</strong><span className="text-sm text-muted">Gli altri possono chiederlo</span></span>
                </label>
                <label className="card flex cursor-pointer items-center gap-2 p-3 has-[:checked]:border-accent">
                  <input type="radio" name="purpose" value="list" className="accent-[var(--accent)]" />
                  <span><strong className="block">Solo elenco</strong><span className="text-sm text-muted">Lo tengo per me</span></span>
                </label>
              </div>
            </div>
            <div>
              <label className="label" htmlFor="visibility">Chi può vederlo</label>
              <select className="input" id="visibility" name="visibility" defaultValue={profile.default_visibility}>
                <option value="public">Tutti gli utenti di Portici</option>
                <option value="private">Solo io</option>
              </select>
              <p className="hint">La scelta predefinita si cambia nel profilo.</p>
            </div>
            <div>
              <label className="label" htmlFor="reading_status">Stato di lettura</label>
              <select className="input" id="reading_status" name="reading_status" defaultValue="">
                <option value="">Nessuno</option>
                {READING_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="shelf">Posizione sugli scaffali</label>
              <input className="input" id="shelf" name="shelf" placeholder="Es. soggiorno, secondo ripiano" />
            </div>
            <div>
              <label className="label" htmlFor="tags">Tag</label>
              <input className="input" id="tags" name="tags" placeholder="Es. classici, torino, romanzo" />
              <p className="hint">Separati da virgole.</p>
            </div>
            <div>
              <label className="label" htmlFor="notes">Note</label>
              <textarea className="input min-h-20" id="notes" name="notes" placeholder="Es. qualche sottolineatura a matita" />
            </div>
          </fieldset>
          <SubmitButton className="btn w-full">Aggiungi alla libreria</SubmitButton>
        </form>
      )}
    </div>
  );
}
