import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoMark } from "@/components/Logo";
import { getSession } from "@/lib/supabase-server";
import { isSupabaseConfigured } from "@/lib/config";

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (await getSession()) redirect("/esplora");
  const sp = await searchParams;

  const steps = [
    { n: "1", t: "Metti in comune i tuoi scaffali", d: "Aggiungi i tuoi libri con l'ISBN e scegli quali prestare e chi può vederli." },
    { n: "2", t: "Trova chi abita vicino", d: "Cerca per titolo o autore e filtra per quartiere: San Salvario, Vanchiglia, Crocetta…" },
    { n: "3", t: "Incontratevi sotto i portici", d: "Vi date appuntamento in un luogo pubblico: una biblioteca, un caffè storico, via Po." },
  ];

  return (
    <div className="space-y-12">
      {sp.addio && <p className="alert-ok">Il tuo account è stato eliminato. Grazie per aver fatto girare i libri!</p>}
      {!isSupabaseConfigured && (
        <div className="alert-error">
          Anteprima: il database non è ancora collegato, quindi registrazione e accesso non sono attivi.{" "}
          <Link href="/configurazione" className="link">Come completare la configurazione</Link>
        </div>
      )}

      <section className="grid items-center gap-8 pt-4 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="chip mb-4">Torino · prestito gratuito tra lettori</p>
          <h1 className="text-4xl font-semibold leading-tight md:text-5xl">
            La tua libreria,
            <br />
            <span className="text-accent">un bene comune.</span>
          </h1>
          <p className="mt-4 max-w-prose text-lg text-muted">
            Portici trasforma i libri fermi sugli scaffali in libri che girano per la città. Presti, prendi in prestito,
            recensisci, e intanto conosci chi legge nel tuo quartiere.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/registrati" className="btn">Iscriviti gratis</Link>
            <Link href="/accedi" className="btn-ghost">Ho già un account</Link>
          </div>
          <p className="mt-3 text-sm text-muted">Dai 14 anni in su. Nessuna cauzione, nessun pagamento.</p>
        </div>
        <div className="card relative overflow-hidden p-8">
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-surface-2 to-transparent" />
          <LogoMark className="relative mx-auto h-40 w-40 drop-shadow-sm" />
          <p className="relative mt-6 text-center font-serif text-lg italic">
            «Sotto i portici si cammina anche quando piove.
            <br />E i libri passano di mano.»
          </p>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-semibold">Come funziona</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {steps.map((s) => (
            <li key={s.n} className="card">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-accent font-serif text-lg text-accent-contrast">{s.n}</span>
              <h3 className="mt-3 text-lg font-semibold">{s.t}</h3>
              <p className="mt-1 text-muted">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="card grid gap-4 bg-surface-2 md:grid-cols-3">
        <div>
          <h3 className="font-semibold">Riuso</h3>
          <p className="text-sm text-muted">Ogni prestito è un acquisto evitato e un libro che torna a vivere.</p>
        </div>
        <div>
          <h3 className="font-semibold">Privacy</h3>
          <p className="text-sm text-muted">Gli altri vedono solo il tuo nickname e il quartiere. Mai l&apos;indirizzo.</p>
        </div>
        <div>
          <h3 className="font-semibold">Fiducia</h3>
          <p className="text-sm text-muted">Gli scambi avvengono in luoghi pubblici, con regole chiare per tutti.</p>
        </div>
      </section>
    </div>
  );
}
