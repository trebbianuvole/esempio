import Link from "next/link";
import type { Metadata } from "next";
import { requireSession } from "@/lib/supabase-server";
import { Flash } from "@/components/Flash";
import { NeighborhoodSelect } from "@/components/NeighborhoodSelect";
import { SubmitButton } from "@/components/SubmitButton";
import { updateProfile } from "../actions";
import { signOut } from "../auth-actions";
import { formatDate } from "@/lib/labels";

export const metadata: Metadata = { title: "Profilo" };

export default async function Profilo({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { supabase, user, profile } = await requireSession("/profilo");
  const sp = await searchParams;

  const [books, lent, read, reviews] = await Promise.all([
    supabase.from("copies").select("id", { count: "exact", head: true }).eq("owner_id", user.id),
    supabase.from("loans").select("id", { count: "exact", head: true }).eq("owner_id", user.id).in("status", ["active", "returned"]),
    supabase.from("reading_status").select("work_id", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "read"),
    supabase.from("reviews").select("id", { count: "exact", head: true }).eq("user_id", user.id),
  ]);
  const stats = [
    { n: books.count ?? 0, l: "libri" },
    { n: lent.count ?? 0, l: "prestiti fatti" },
    { n: read.count ?? 0, l: "letti" },
    { n: reviews.count ?? 0, l: "recensioni" },
  ];

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Flash ok={sp.ok} error={sp.errore} />
      <section className="flex items-center gap-4">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-accent font-serif text-2xl text-accent-contrast" aria-hidden="true">
          {profile.nickname.slice(0, 1).toUpperCase()}
        </div>
        <div>
          <h1 className="text-2xl font-semibold">{profile.nickname}</h1>
          <p className="text-muted">
            {profile.neighborhood} · su Portici dal {formatDate(profile.created_at)}
          </p>
        </div>
      </section>

      <section className="grid grid-cols-4 gap-2 text-center">
        {stats.map((s) => (
          <div key={s.l} className="card p-3">
            <p className="font-serif text-2xl font-semibold">{s.n}</p>
            <p className="text-xs text-muted">{s.l}</p>
          </div>
        ))}
      </section>

      <form action={updateProfile} className="card space-y-4">
        <h2 className="text-xl font-semibold">Il tuo profilo</h2>
        <div>
          <label className="label" htmlFor="nickname">Nickname</label>
          <input className="input" id="nickname" name="nickname" defaultValue={profile.nickname} required minLength={3} maxLength={30} />
        </div>
        <div>
          <label className="label" htmlFor="neighborhood">Quartiere</label>
          <NeighborhoodSelect defaultValue={profile.neighborhood} />
        </div>
        <div>
          <label className="label" htmlFor="default_visibility">Visibilità predefinita dei nuovi libri</label>
          <select className="input" id="default_visibility" name="default_visibility" defaultValue={profile.default_visibility}>
            <option value="public">Tutti gli utenti di Portici</option>
            <option value="private">Solo io</option>
          </select>
          <p className="hint">Puoi sempre cambiarla per il singolo libro. Altri livelli (chi ti segue, gruppi) arriveranno presto.</p>
        </div>
        <SubmitButton>Salva</SubmitButton>
      </form>

      <section className="card space-y-3">
        <h2 className="text-xl font-semibold">Account</h2>
        <p className="text-sm text-muted">Email di accesso: {user.email} (non è visibile agli altri utenti).</p>
        <div className="flex flex-wrap gap-2">
          <Link href="/profilo/password" className="btn-ghost btn-sm">Cambia password</Link>
          <form action={signOut}>
            <SubmitButton className="btn-ghost btn-sm">Esci</SubmitButton>
          </form>
          {profile.is_admin && <Link href="/admin" className="btn-ghost btn-sm">Dashboard admin</Link>}
        </div>
        <Link href="/profilo/elimina" className="inline-block text-sm text-accent hover:underline">Elimina il mio account</Link>
      </section>
    </div>
  );
}
