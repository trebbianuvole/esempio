import Link from "next/link";
import type { Metadata } from "next";
import { signIn, requestPasswordReset } from "../auth-actions";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata: Metadata = { title: "Accedi" };

export default async function Accedi({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-3xl font-semibold">Bentornato</h1>
      <p className="mb-6 mt-1 text-muted">Accedi per vedere la tua libreria e i tuoi prestiti.</p>
      <Flash error={sp.errore} ok={sp.ok} />
      <form action={signIn} className="card space-y-4">
        <input type="hidden" name="next" value={sp.next ?? ""} />
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input className="input" id="email" name="email" type="email" autoComplete="email" required defaultValue={sp.email} />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        <SubmitButton className="btn w-full">Accedi</SubmitButton>
      </form>
      <p className="mt-4 text-center text-sm">
        Non hai un account? <Link href="/registrati" className="link">Iscriviti</Link>
      </p>
      <details className="mt-6 text-sm">
        <summary className="cursor-pointer text-muted">Hai dimenticato la password?</summary>
        <form action={requestPasswordReset} className="mt-3 flex gap-2">
          <input className="input" name="email" type="email" placeholder="La tua email" required aria-label="Email" />
          <SubmitButton className="btn-ghost shrink-0">Invia link</SubmitButton>
        </form>
      </details>
    </div>
  );
}
