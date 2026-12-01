import Link from "next/link";
import type { Metadata } from "next";
import { requireSession } from "@/lib/supabase-server";
import { BookCover } from "@/components/BookCover";
import { Flash } from "@/components/Flash";
import { READING_STATUSES, readingLabel } from "@/lib/labels";

export const metadata: Metadata = { title: "La mia libreria" };

type Row = {
  id: string;
  cover_url: string | null;
  visibility: "public" | "private";
  lendable: boolean;
  available: boolean;
  shelf: string | null;
  tags: string[];
  works: { id: string; title: string; author: string; cover_url: string | null };
};

export default async function Libreria({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { supabase, user } = await requireSession("/libreria");
  const sp = await searchParams;
  const filtro = sp.stato ?? "";

  const [{ data: copies }, { data: statuses }] = await Promise.all([
    supabase
      .from("copies")
      .select("id, cover_url, visibility, lendable, available, shelf, tags, works(id, title, author, cover_url)")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false })
      .returns<Row[]>(),
    supabase.from("reading_status").select("work_id, status").eq("user_id", user.id),
  ]);
  const statusByWork = new Map((statuses ?? []).map((s) => [s.work_id as string, s.status as string]));
  const all = copies ?? [];
  const rows = filtro ? all.filter((c) => statusByWork.get(c.works.id) === filtro) : all;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">La mia libreria</h1>
          <p className="text-muted">
            {all.length} {all.length === 1 ? "libro" : "libri"} · {all.filter((c) => c.lendable).length} prestabili
          </p>
        </div>
        <Link href="/libri/nuovo" className="btn">+ Aggiungi un libro</Link>
      </div>
      <Flash ok={sp.ok} error={sp.errore} />

      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" aria-label="Filtra per stato di lettura">
        <Link href="/libreria" className={`chip whitespace-nowrap ${!filtro ? "!bg-accent !text-accent-contrast" : ""}`}>Tutti</Link>
        {READING_STATUSES.map((s) => (
          <Link
            key={s.value}
            href={`/libreria?stato=${s.value}`}
            className={`chip whitespace-nowrap ${filtro === s.value ? "!bg-accent !text-accent-contrast" : ""}`}
          >
            {s.label}
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <div className="card text-center">
          <p className="font-serif text-lg">{filtro ? "Nessun libro con questo stato." : "La tua libreria è ancora vuota."}</p>
          {!filtro && (
            <p className="mt-1 text-sm text-muted">Aggiungi il primo libro: basta l&apos;ISBN, che trovi sul retro della copertina.</p>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {rows.map((c) => (
            <li key={c.id}>
              <Link href={`/libri/${c.id}`} className="flex gap-3 p-3 hover:bg-surface-2">
                <BookCover src={c.cover_url ?? c.works.cover_url} title={c.works.title} className="w-14" />
                <div className="min-w-0 flex-1">
                  <p className="font-serif font-semibold leading-tight">{c.works.title}</p>
                  <p className="text-sm text-muted">{c.works.author}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {statusByWork.get(c.works.id) && <span className="chip">{readingLabel(statusByWork.get(c.works.id))}</span>}
                    <span className="chip">{c.visibility === "public" ? "Visibile a tutti" : "Solo io"}</span>
                    <span className="chip">{c.lendable ? (c.available ? "Prestabile" : "In prestito") : "Solo elenco"}</span>
                    {c.shelf && <span className="chip">📍 {c.shelf}</span>}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
