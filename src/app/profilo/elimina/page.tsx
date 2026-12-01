import Link from "next/link";
import type { Metadata } from "next";
import { requireSession } from "@/lib/supabase-server";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { deleteAccount } from "../../actions";

export const metadata: Metadata = { title: "Elimina l'account" };

export default async function Elimina({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { supabase, user, profile } = await requireSession("/profilo/elimina");
  const sp = await searchParams;
  const { data: open } = await supabase
    .from("loans")
    .select("id, status, owner_id, copies(works(title))")
    .or(`owner_id.eq.${user.id},borrower_id.eq.${user.id}`)
    .in("status", ["requested", "accepted", "scheduled", "active"])
    .returns<{ id: string; status: string; owner_id: string; copies: { works: { title: string } } | null }[]>();
  const loans = open ?? [];
  const active = loans.filter((l) => l.status === "active");

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Link href="/profilo" className="text-sm text-muted hover:underline">← Profilo</Link>
      <h1 className="text-3xl font-semibold">Elimina l&apos;account</h1>
      <Flash error={sp.errore} />
      <p>
        Verranno cancellati subito e per sempre il tuo profilo, i tuoi libri, le recensioni e gli stati di lettura. Le
        richieste di prestito non ancora consegnate verranno annullate e l&apos;altra persona riceverà un avviso.
      </p>

      {loans.length > 0 && (
        <div className="alert-error space-y-2">
          <p className="font-semibold">Hai {loans.length} {loans.length === 1 ? "prestito aperto" : "prestiti aperti"}:</p>
          <ul className="list-disc pl-5">
            {loans.map((l) => (
              <li key={l.id}>
                «{l.copies?.works.title ?? "libro"}» ({l.owner_id === user.id ? "un tuo libro" : "un libro che hai chiesto o hai in prestito"})
              </li>
            ))}
          </ul>
          {active.length > 0 && (
            <p>
              Per correttezza, prima di andartene restituisci i libri che hai in prestito, o fatti restituire i tuoi.
              Dopo l&apos;eliminazione nessuno potrà più ritrovare il prestito nell&apos;app.
            </p>
          )}
        </div>
      )}

      <form action={deleteAccount} className="card space-y-3">
        <label className="label" htmlFor="confirm_nickname">
          Per confermare, scrivi il tuo nickname: <strong>{profile.nickname}</strong>
        </label>
        <input className="input" id="confirm_nickname" name="confirm_nickname" autoComplete="off" required />
        <SubmitButton className="btn" confirmText="Ultima conferma: eliminare definitivamente l'account?">
          Elimina definitivamente
        </SubmitButton>
      </form>
    </div>
  );
}
