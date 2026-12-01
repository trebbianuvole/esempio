import Link from "next/link";
import type { Metadata } from "next";
import { requireSession } from "@/lib/supabase-server";
import { BookCover } from "@/components/BookCover";
import { NeighborhoodSelect } from "@/components/NeighborhoodSelect";

export const metadata: Metadata = { title: "Esplora" };

type Row = {
  id: string;
  cover_url: string | null;
  available: boolean;
  works: { id: string; title: string; author: string; cover_url: string | null };
  profiles: { nickname: string; neighborhood: string };
};

export default async function Esplora({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { supabase, user, profile } = await requireSession("/esplora");
  const sp = await searchParams;
  const q = (sp.q ?? "").replace(/[,()%*\\]/g, " ").trim().slice(0, 80);
  const quartiere = sp.quartiere ?? "";
  const soloDisponibili = sp.disponibili === "1";

  let query = supabase
    .from("copies")
    .select("id, cover_url, available, works!inner(id, title, author, cover_url), profiles!copies_owner_id_fkey!inner(nickname, neighborhood)")
    .eq("visibility", "public")
    .eq("lendable", true)
    .neq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(60);
  if (q) query = query.or(`title.ilike.%${q}%,author.ilike.%${q}%`, { referencedTable: "works" });
  if (quartiere) query = query.eq("profiles.neighborhood", quartiere);
  if (soloDisponibili) query = query.eq("available", true);
  const { data, error } = await query.returns<Row[]>();
  const rows = data ?? [];

  return (
    <div className="space-y-6">
      {sp.benvenuto && (
        <div className="alert-ok">
          Benvenuto su Portici, {profile.nickname}! Inizia <Link href="/libri/nuovo" className="link">aggiungendo un libro</Link> che
          sei disposto a prestare.
        </div>
      )}
      <div>
        <h1 className="text-3xl font-semibold">Esplora</h1>
        <p className="text-muted">Libri che i lettori di Torino sono pronti a prestare.</p>
      </div>

      <form className="card grid gap-3 md:grid-cols-[2fr_1fr_auto]" role="search">
        <input className="input" name="q" defaultValue={q} placeholder="Titolo o autore" aria-label="Cerca per titolo o autore" type="search" />
        <NeighborhoodSelect name="quartiere" id="quartiere" defaultValue={quartiere} required={false} emptyLabel="Tutti i quartieri" />
        <button className="btn" type="submit">Cerca</button>
        <label className="flex items-center gap-2 text-sm md:col-span-3">
          <input type="checkbox" name="disponibili" value="1" defaultChecked={soloDisponibili} className="h-4 w-4 accent-[var(--accent)]" />
          Solo libri disponibili adesso
        </label>
      </form>

      {error && <p className="alert-error">Ricerca non riuscita, riprova.</p>}

      {rows.length === 0 ? (
        <div className="card text-center text-muted">
          <p className="font-serif text-lg">Nessun libro trovato.</p>
          <p className="mt-1 text-sm">
            {q || quartiere ? "Prova a cambiare la ricerca." : "Gli scaffali sono ancora vuoti: invita qualche amico a iscriversi!"}
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/libri/${r.id}`} className="group block">
                <BookCover src={r.cover_url ?? r.works.cover_url} title={r.works.title} className="w-full transition group-hover:-translate-y-0.5" />
                <p className="mt-2 line-clamp-2 font-serif font-semibold leading-tight">{r.works.title}</p>
                <p className="line-clamp-1 text-sm text-muted">{r.works.author}</p>
                <p className="mt-1 flex flex-wrap items-center gap-1 text-xs text-muted">
                  <span>{r.profiles.nickname}</span>·<span>{r.profiles.neighborhood}</span>
                </p>
                {!r.available && <span className="chip mt-1">In prestito</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
