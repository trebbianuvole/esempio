/** Messaggi passati nell'indirizzo della pagina (?errore=... oppure ?ok=...). */
export function Flash({ error, ok }: { error?: string; ok?: string }) {
  if (!error && !ok) return null;
  return (
    <div role="status" className={`mb-4 ${error ? "alert-error" : "alert-ok"}`}>
      {error ?? ok}
    </div>
  );
}
