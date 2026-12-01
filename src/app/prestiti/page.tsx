import Link from "next/link";
import type { Metadata } from "next";
import { requireSession } from "@/lib/supabase-server";
import { BookCover } from "@/components/BookCover";
import { Flash } from "@/components/Flash";
import { PlaceSelect } from "@/components/PlaceSelect";
import { SubmitButton } from "@/components/SubmitButton";
import { loanAction, markNotificationsRead } from "../actions";
import { LOAN_STATUS_LABEL, NOTIFICATION_TEXT, type LoanStatus, formatDate } from "@/lib/labels";
import { romeNowLocal } from "@/lib/time";

export const metadata: Metadata = { title: "Prestiti" };
export const dynamic = "force-dynamic";

type Person = { nickname: string; neighborhood: string } | null;
type Loan = {
  id: string;
  status: LoanStatus;
  message: string | null;
  place: string | null;
  meet_at: string | null;
  place_note: string | null;
  proposed_by: string | null;
  owner_id: string;
  borrower_id: string | null;
  handed_at: string | null;
  due_at: string | null;
  borrower_returned_at: string | null;
  returned_at: string | null;
  created_at: string;
  updated_at: string;
  copies: { id: string; cover_url: string | null; works: { id: string; title: string; author: string; cover_url: string | null } } | null;
  owner: Person;
  borrower: Person;
};

type Notification = {
  id: string;
  kind: string;
  read_at: string | null;
  created_at: string;
  loans: { owner_id: string; owner: Person; borrower: Person; copies: { works: { title: string } } | null } | null;
};

const OPEN: LoanStatus[] = ["requested", "accepted", "scheduled"];

export default async function Prestiti({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { supabase, user } = await requireSession("/prestiti");
  const sp = await searchParams;

  const [{ data: loans }, { data: notifications }] = await Promise.all([
    supabase
      .from("loans")
      .select(
        "*, copies(id, cover_url, works(id, title, author, cover_url)), owner:profiles!loans_owner_id_fkey(nickname, neighborhood), borrower:profiles!loans_borrower_id_fkey(nickname, neighborhood)",
      )
      .order("updated_at", { ascending: false })
      .limit(100)
      .returns<Loan[]>(),
    supabase
      .from("notifications")
      .select(
        "id, kind, read_at, created_at, loans(owner_id, copies(works(title)), owner:profiles!loans_owner_id_fkey(nickname, neighborhood), borrower:profiles!loans_borrower_id_fkey(nickname, neighborhood))",
      )
      .order("created_at", { ascending: false })
      .limit(15)
      .returns<Notification[]>(),
  ]);

  const all = loans ?? [];
  const received = all.filter((l) => l.owner_id === user.id && OPEN.includes(l.status));
  const lent = all.filter((l) => l.owner_id === user.id && l.status === "active");
  const asked = all.filter((l) => l.borrower_id === user.id && OPEN.includes(l.status));
  const borrowed = all.filter((l) => l.borrower_id === user.id && l.status === "active");
  const history = all.filter((l) => ["returned", "rejected", "cancelled"].includes(l.status));
  const unread = (notifications ?? []).filter((n) => !n.read_at);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <h1 className="text-3xl font-semibold">Prestiti</h1>
      <Flash ok={sp.ok} error={sp.errore} />

      {unread.length > 0 && (
        <section className="card space-y-2 border-accent/40">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Novità</h2>
            <form action={markNotificationsRead}>
              <SubmitButton className="text-sm text-accent hover:underline">Segna come lette</SubmitButton>
            </form>
          </div>
          <ul className="space-y-1 text-sm">
            {unread.map((n) => {
              const l = n.loans;
              const who = l ? (l.owner_id === user.id ? l.borrower?.nickname : l.owner?.nickname) ?? "Qualcuno" : "Un utente";
              return (
                <li key={n.id}>
                  <strong>{who}</strong> {NOTIFICATION_TEXT[n.kind] ?? "ha aggiornato un prestito"}
                  {l?.copies && n.kind !== "account_deleted" && <> «{l.copies.works.title}»</>}
                  <span className="text-muted"> · {formatDate(n.created_at, true)}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <Section title="Richieste ricevute" empty="Nessuna richiesta in attesa." loans={received} me={user.id} />
      <Section title="Libri che ho in prestito" empty="Al momento non hai libri in prestito." loans={borrowed} me={user.id} />
      <Section title="Libri che ho prestato" empty="Nessun tuo libro è in giro per Torino in questo momento." loans={lent} me={user.id} />
      <Section title="Le mie richieste" empty="Non hai richieste in corso." loans={asked} me={user.id}>
        <Link href="/esplora" className="link text-sm">Trova un libro da chiedere →</Link>
      </Section>

      {history.length > 0 && (
        <details className="card">
          <summary className="cursor-pointer text-lg font-semibold">Storico ({history.length})</summary>
          <ul className="mt-3 divide-y divide-line text-sm">
            {history.map((l) => (
              <li key={l.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>
                  «{l.copies?.works.title ?? "Libro eliminato"}» ·{" "}
                  {l.owner_id === user.id ? `a ${l.borrower?.nickname ?? "utente eliminato"}` : `da ${l.owner?.nickname ?? "utente eliminato"}`}
                </span>
                <span className="text-muted">
                  {LOAN_STATUS_LABEL[l.status]} · {formatDate(l.returned_at ?? l.updated_at)}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Section({ title, empty, loans, me, children }: { title: string; empty: string; loans: Loan[]; me: string; children?: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">
        {title} {loans.length > 0 && <span className="text-muted">({loans.length})</span>}
      </h2>
      {loans.length === 0 ? <p className="text-muted">{empty}</p> : loans.map((l) => <LoanCard key={l.id} loan={l} me={me} />)}
      {children}
    </section>
  );
}

function Hidden({ loan, action }: { loan: Loan; action: string }) {
  return (
    <>
      <input type="hidden" name="loan_id" value={loan.id} />
      <input type="hidden" name="action" value={action} />
    </>
  );
}

function ProposalForm({ loan, action, cta }: { loan: Loan; action: "accept" | "propose"; cta: string }) {
  return (
    <form action={loanAction} className="space-y-3 rounded-xl bg-surface-2 p-3">
      <Hidden loan={loan} action={action} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`place-${loan.id}-${action}`}>Dove</label>
          <PlaceSelect id={`place-${loan.id}-${action}`} defaultValue={action === "propose" ? loan.place : undefined} />
        </div>
        <div>
          <label className="label" htmlFor={`meet-${loan.id}-${action}`}>Quando</label>
          <input id={`meet-${loan.id}-${action}`} type="datetime-local" name="meet_at" required min={romeNowLocal()} className="input" />
        </div>
      </div>
      <input name="note" maxLength={300} className="input" placeholder="Nota (es. «sono al tavolino vicino alla vetrina»)" aria-label="Nota" />
      <SubmitButton className="btn btn-sm">{cta}</SubmitButton>
    </form>
  );
}

function ActionButton({ loan, action, children, ghost, confirmText }: { loan: Loan; action: string; children: React.ReactNode; ghost?: boolean; confirmText?: string }) {
  return (
    <form action={loanAction}>
      <Hidden loan={loan} action={action} />
      <SubmitButton className={`${ghost ? "btn-ghost" : "btn"} btn-sm`} confirmText={confirmText}>
        {children}
      </SubmitButton>
    </form>
  );
}

function LoanCard({ loan, me }: { loan: Loan; me: string }) {
  const isOwner = loan.owner_id === me;
  const other = isOwner ? loan.borrower : loan.owner;
  const w = loan.copies?.works;
  const overdue = loan.status === "active" && loan.due_at && new Date(loan.due_at) < new Date();
  const waitingForMe = loan.status === "accepted" && loan.proposed_by !== me;

  return (
    <article className="card space-y-3">
      <div className="flex gap-3">
        {w && (
          <Link href={`/libri/${loan.copies!.id}`}>
            <BookCover src={loan.copies!.cover_url ?? w.cover_url} title={w.title} className="w-14" />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="font-serif font-semibold leading-tight">{w?.title ?? "Libro eliminato"}</p>
            <span className={`chip ${overdue ? "!border-accent !text-accent" : ""}`}>{overdue ? "Scaduto" : LOAN_STATUS_LABEL[loan.status]}</span>
          </div>
          <p className="text-sm text-muted">
            {isOwner ? "Richiesto da" : "Prestato da"} <strong className="text-ink">{other?.nickname ?? "utente eliminato"}</strong>
            {other && <> · {other.neighborhood}</>}
          </p>
          {loan.message && loan.status === "requested" && (
            <p className="mt-2 rounded-xl bg-surface-2 p-2 text-sm italic">«{loan.message}»</p>
          )}
        </div>
      </div>

      {(loan.status === "accepted" || loan.status === "scheduled") && loan.place && (
        <div className="rounded-xl border border-line p-3 text-sm">
          <p>
            📍 <strong>{loan.place}</strong>
          </p>
          <p>🕓 {formatDate(loan.meet_at, true)}</p>
          {loan.place_note && <p className="text-muted">{loan.place_note}</p>}
          <p className="mt-1 text-xs text-muted">
            {loan.status === "scheduled"
              ? "Incontro confermato da entrambi."
              : waitingForMe
                ? "Proposta da confermare: tocca a te."
                : `In attesa che ${other?.nickname ?? "l'altra persona"} confermi.`}
          </p>
        </div>
      )}

      {loan.status === "active" && (
        <p className="text-sm">
          Consegnato il {formatDate(loan.handed_at)} · da restituire entro il <strong>{formatDate(loan.due_at)}</strong>
          {loan.borrower_returned_at && (
            <span className="mt-1 block text-muted">
              {isOwner ? `${other?.nickname ?? "Chi l'ha preso"} dice di averlo restituito.` : "Hai segnalato la restituzione. Manca la conferma del proprietario."}
            </span>
          )}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {/* Proprietario: nuova richiesta */}
        {isOwner && loan.status === "requested" && (
          <details className="w-full">
            <summary className="btn btn-sm cursor-pointer list-none">Accetta e proponi un incontro</summary>
            <div className="mt-3">
              <ProposalForm loan={loan} action="accept" cta="Invia la proposta" />
            </div>
          </details>
        )}
        {isOwner && ["requested", "accepted"].includes(loan.status) && (
          <ActionButton loan={loan} action="reject" ghost confirmText="Rifiutare questa richiesta?">
            Rifiuta
          </ActionButton>
        )}

        {/* Accordo sul luogo */}
        {waitingForMe && (
          <ActionButton loan={loan} action="confirm_place">
            Confermo luogo e orario
          </ActionButton>
        )}
        {["accepted", "scheduled"].includes(loan.status) && (
          <details className="w-full">
            <summary className="btn-ghost btn-sm cursor-pointer list-none">Proponi un altro luogo o orario</summary>
            <div className="mt-3">
              <ProposalForm loan={loan} action="propose" cta="Invia la nuova proposta" />
            </div>
          </details>
        )}
        {isOwner && ["accepted", "scheduled"].includes(loan.status) && (
          <ActionButton loan={loan} action="handover" confirmText="Confermi di aver consegnato il libro? Da oggi partono i 30 giorni.">
            Ho consegnato il libro
          </ActionButton>
        )}
        {!isOwner && OPEN.includes(loan.status) && (
          <ActionButton loan={loan} action="cancel" ghost confirmText="Annullare la richiesta?">
            Annulla richiesta
          </ActionButton>
        )}

        {/* Restituzione */}
        {!isOwner && loan.status === "active" && !loan.borrower_returned_at && (
          <ActionButton loan={loan} action="borrower_returned" ghost>
            Ho restituito il libro
          </ActionButton>
        )}
        {isOwner && loan.status === "active" && (
          <ActionButton loan={loan} action="confirm_return" confirmText="Confermi di aver riavuto il libro?">
            Confermo la restituzione
          </ActionButton>
        )}
      </div>
    </article>
  );
}
