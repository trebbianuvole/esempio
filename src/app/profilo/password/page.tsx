import type { Metadata } from "next";
import { requireSession } from "@/lib/supabase-server";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { updatePassword } from "../../actions";

export const metadata: Metadata = { title: "Cambia password" };

export default async function Password({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireSession("/profilo/password");
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-sm space-y-4">
      <h1 className="text-3xl font-semibold">Nuova password</h1>
      <Flash error={sp.errore} />
      <form action={updatePassword} className="card space-y-4">
        <div>
          <label className="label" htmlFor="password">Nuova password</label>
          <input className="input" id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
          <p className="hint">Almeno 8 caratteri.</p>
        </div>
        <SubmitButton className="btn w-full">Salva la password</SubmitButton>
      </form>
    </div>
  );
}
