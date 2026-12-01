import type { Metadata } from "next";
import { isSupabaseConfigured } from "@/lib/config";

export const metadata: Metadata = { title: "Configurazione" };

export default function Configurazione() {
  return (
    <div className="mx-auto max-w-prose space-y-4">
      <h1 className="text-3xl font-semibold">Configurazione</h1>
      {isSupabaseConfigured ? (
        <p className="alert-ok">Il database è collegato: Portici è pronto.</p>
      ) : (
        <>
          <p className="alert-error">
            Questa è un&apos;anteprima del sito: il database (Supabase) non è ancora collegato, quindi registrazione,
            accesso e libri non sono ancora attivi.
          </p>
          <p>
            Per attivarlo bisogna creare il progetto Supabase, eseguire lo schema del database e inserire le chiavi su
            Vercel. Tutti i passaggi sono nel file <code>docs/configurazione.md</code> del repository.
          </p>
        </>
      )}
    </div>
  );
}
