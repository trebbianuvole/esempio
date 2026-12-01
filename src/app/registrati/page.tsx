import Link from "next/link";
import type { Metadata } from "next";
import { signUp } from "../auth-actions";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { NeighborhoodSelect } from "@/components/NeighborhoodSelect";

export const metadata: Metadata = { title: "Iscriviti" };

export default async function Registrati({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-semibold">Iscriviti a Portici</h1>
      <p className="mb-6 mt-1 text-muted">Bastano un nickname, il quartiere e un&apos;email da confermare.</p>
      <Flash error={sp.errore} />
      <form action={signUp} className="card space-y-4">
        <div>
          <label className="label" htmlFor="nickname">Nickname</label>
          <input className="input" id="nickname" name="nickname" required minLength={3} maxLength={30} autoComplete="username" defaultValue={sp.nickname} />
          <p className="hint">È il nome che vedono gli altri. Non serve il tuo nome vero.</p>
        </div>
        <div>
          <label className="label" htmlFor="neighborhood">Quartiere</label>
          <NeighborhoodSelect defaultValue={sp.neighborhood} />
          <p className="hint">Solo il quartiere, mai l&apos;indirizzo.</p>
        </div>
        <div>
          <label className="label" htmlFor="birth">Data di nascita</label>
          <input className="input" id="birth" name="birth" type="date" required max={today} />
          <p className="hint">Serve solo a verificare che tu abbia almeno 14 anni. Non la salviamo.</p>
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input className="input" id="email" name="email" type="email" autoComplete="email" required defaultValue={sp.email} />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input className="input" id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
          <p className="hint">Almeno 8 caratteri.</p>
        </div>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="rules" required className="mt-1 h-4 w-4 accent-[var(--accent)]" />
          <span>
            Ho letto e accetto il <Link href="/regolamento" className="link" target="_blank">regolamento</Link> e
            l&apos;<Link href="/privacy" className="link" target="_blank">informativa sulla privacy</Link>.
          </span>
        </label>
        <SubmitButton className="btn w-full">Crea l&apos;account</SubmitButton>
      </form>
      <p className="mt-4 text-center text-sm">
        Hai già un account? <Link href="/accedi" className="link">Accedi</Link>
      </p>
    </div>
  );
}
