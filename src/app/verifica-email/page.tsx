import type { Metadata } from "next";
import { resendConfirmation } from "../auth-actions";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata: Metadata = { title: "Conferma l'email" };

export default async function VerificaEmail({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md text-center">
      <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-surface-2 text-3xl" aria-hidden="true">✉️</div>
      <h1 className="text-3xl font-semibold">Controlla la posta</h1>
      <p className="mt-2 text-muted">
        Abbiamo inviato un link di conferma a <strong className="text-ink">{sp.email ?? "la tua email"}</strong>. Aprilo per
        attivare l&apos;account. Se non lo trovi, guarda anche nello spam.
      </p>
      <div className="mt-6 text-left">
        <Flash error={sp.errore} ok={sp.ok} />
      </div>
      {sp.email && (
        <form action={resendConfirmation} className="mt-4">
          <input type="hidden" name="email" value={sp.email} />
          <SubmitButton className="btn-ghost">Invia di nuovo</SubmitButton>
        </form>
      )}
    </div>
  );
}
