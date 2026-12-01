import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireSession } from "@/lib/supabase-server";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

type Stats = {
  users: number;
  books: number;
  works: number;
  active_loans: number;
  open_requests: number;
  completed_loans: number;
  reviews: number;
};

export default async function Admin() {
  const { supabase, profile } = await requireSession("/admin");
  if (!profile.is_admin) notFound();
  const { data } = await supabase.rpc("admin_stats");
  const s = data as Stats | null;
  if (!s) return <p className="alert-error">Statistiche non disponibili.</p>;

  const main = [
    { n: s.users, l: "Utenti iscritti" },
    { n: s.books, l: "Libri in catalogo", sub: `${s.works} opere diverse` },
    { n: s.active_loans, l: "Prestiti attivi", sub: `${s.open_requests} richieste in corso` },
    { n: s.completed_loans, l: "Prestiti conclusi" },
  ];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Dashboard</h1>
        <p className="text-muted">Solo numeri generali: i libri privati degli utenti restano privati.</p>
      </div>
      <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {main.map((m) => (
          <div key={m.l} className="card">
            <p className="text-sm text-muted">{m.l}</p>
            <p className="mt-1 font-serif text-4xl font-semibold">{m.n}</p>
            {m.sub && <p className="mt-1 text-xs text-muted">{m.sub}</p>}
          </div>
        ))}
      </section>
      <p className="text-sm text-muted">Recensioni pubblicate: {s.reviews}. Segnalazioni e moderazione arriveranno nella Fase 2.</p>
    </div>
  );
}
