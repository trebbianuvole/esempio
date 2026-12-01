import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireSession } from "@/lib/supabase-server";
import { BookCover } from "@/components/BookCover";
import { Flash } from "@/components/Flash";
import { Stars } from "@/components/Stars";
import { StarInput } from "@/components/StarInput";
import { SubmitButton } from "@/components/SubmitButton";
import { deleteReview, saveReview, setReadingStatus } from "../../actions";
import { READING_STATUSES, formatDate } from "@/lib/labels";

export const metadata: Metadata = { title: "Opera" };

type Review = {
  id: string;
  user_id: string;
  rating: number;
  body: string | null;
  has_spoiler: boolean;
  created_at: string;
  profiles: { nickname: string; neighborhood: string } | null;
};

export default async function Opera({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, user } = await requireSession(`/opere/${id}`);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();

  const [{ data: work }, { data: reviews }, { data: status }, { data: copies }] = await Promise.all([
    supabase.from("works").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("reviews")
      .select("id, user_id, rating, body, has_spoiler, created_at, profiles(nickname, neighborhood)")
      .eq("work_id", id)
      .order("created_at", { ascending: false })
      .returns<Review[]>(),
    supabase.from("reading_status").select("status").eq("work_id", id).eq("user_id", user.id).maybeSingle(),
    supabase
      .from("copies")
      .select("id, owner_id, available, lendable, cover_url, profiles!copies_owner_id_fkey(nickname, neighborhood)")
      .eq("work_id", id)
      .returns<{ id: string; owner_id: string; available: boolean; lendable: boolean; cover_url: string | null; profiles: { nickname: string; neighborhood: string } }[]>(),
  ]);
  if (!work) notFound();

  const list = reviews ?? [];
  const mine = list.find((r) => r.user_id === user.id);
  const avg = list.length ? list.reduce((a, r) => a + Number(r.rating), 0) / list.length : 0;
  const lendable = (copies ?? []).filter((c) => c.lendable && c.owner_id !== user.id);
  const myCopy = (copies ?? []).find((c) => c.owner_id === user.id);
  const cover = work.cover_url ?? (copies ?? []).find((c) => c.cover_url)?.cover_url;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Flash ok={sp.ok} error={sp.errore} />
      <section className="flex gap-4">
        <BookCover src={cover} title={work.title} className="w-28 md:w-36" />
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold leading-tight md:text-3xl">{work.title}</h1>
          <p className="text-lg text-muted">{work.author}</p>
          {list.length > 0 && (
            <p className="flex items-center gap-2 text-sm">
              <Stars value={Math.round(avg * 2) / 2} />
              <span className="text-muted">
                {avg.toFixed(1).replace(".", ",")} · {list.length} {list.length === 1 ? "recensione" : "recensioni"}
              </span>
            </p>
          )}
          {myCopy && <Link href={`/libri/${myCopy.id}`} className="chip">Nella tua libreria</Link>}
        </div>
      </section>

      <form action={setReadingStatus} className="card">
        <input type="hidden" name="work_id" value={work.id} />
        <p className="label">Il tuo stato di lettura</p>
        <div className="flex flex-wrap gap-2">
          {READING_STATUSES.map((s) => (
            <button
              key={s.value}
              name="status"
              value={s.value}
              className={`btn-sm rounded-full border px-3 ${status?.status === s.value ? "border-accent bg-accent text-accent-contrast" : "border-line bg-surface hover:bg-surface-2"}`}
              aria-pressed={status?.status === s.value}
            >
              {s.label}
            </button>
          ))}
          {status && (
            <button name="status" value="none" className="btn-sm rounded-full px-3 text-muted hover:underline">
              Togli
            </button>
          )}
        </div>
        <p className="hint">Lo stato di lettura è visibile solo a te.</p>
      </form>

      {lendable.length > 0 && (
        <section className="card">
          <h2 className="mb-2 text-xl font-semibold">Chi lo presta</h2>
          <ul className="divide-y divide-line">
            {lendable.map((c) => (
              <li key={c.id}>
                <Link href={`/libri/${c.id}`} className="flex items-center justify-between py-2 hover:underline">
                  <span>{c.profiles.nickname} · <span className="text-muted">{c.profiles.neighborhood}</span></span>
                  <span className="chip">{c.available ? "Disponibile" : "In prestito"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="recensisci" className="card space-y-3">
        <h2 className="text-xl font-semibold">{mine ? "La tua recensione" : "Scrivi una recensione"}</h2>
        <form action={saveReview} className="space-y-3">
          <input type="hidden" name="work_id" value={work.id} />
          <StarInput name="rating" defaultValue={mine ? Number(mine.rating) : 0} />
          <textarea name="body" className="input min-h-28" maxLength={5000} placeholder="Cosa ti è rimasto di questo libro? (facoltativo)" defaultValue={mine?.body ?? ""} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="has_spoiler" defaultChecked={mine?.has_spoiler} className="h-4 w-4 accent-[var(--accent)]" />
            Contiene spoiler (il testo resterà nascosto finché qualcuno non sceglie di leggerlo)
          </label>
          <SubmitButton>{mine ? "Aggiorna" : "Pubblica"}</SubmitButton>
        </form>
        {mine && (
          <form action={deleteReview}>
            <input type="hidden" name="work_id" value={work.id} />
            <SubmitButton className="text-sm text-muted hover:underline" confirmText="Eliminare la tua recensione?">
              Elimina la recensione
            </SubmitButton>
          </form>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Recensioni</h2>
        {list.length === 0 && <p className="text-muted">Ancora nessuna recensione. Sii il primo!</p>}
        {list.map((r) => (
          <article key={r.id} className="card space-y-2">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">
                {r.profiles?.nickname ?? "Utente"} <span className="text-sm font-normal text-muted">· {r.profiles?.neighborhood}</span>
              </span>
              <span className="flex items-center gap-2 text-sm text-muted">
                <Stars value={Number(r.rating)} /> {formatDate(r.created_at)}
              </span>
            </header>
            {r.body &&
              (r.has_spoiler ? (
                <details>
                  <summary className="cursor-pointer text-sm font-medium text-warn">⚠️ Contiene spoiler: tocca per leggere</summary>
                  <p className="mt-2 whitespace-pre-line leading-relaxed">{r.body}</p>
                </details>
              ) : (
                <p className="whitespace-pre-line leading-relaxed">{r.body}</p>
              ))}
          </article>
        ))}
      </section>
    </div>
  );
}
