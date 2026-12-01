import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <article className="mx-auto max-w-prose space-y-4 leading-relaxed">
      <h1 className="text-3xl font-semibold">Informativa sulla privacy</h1>
      <p className="text-muted">Portici è un progetto scolastico. Raccogliamo il minimo indispensabile.</p>
      <h2 className="pt-2 text-xl font-semibold">Cosa raccogliamo</h2>
      <ul className="list-disc space-y-1 pl-6">
        <li><strong>Nickname e quartiere</strong>: sono le uniche informazioni che gli altri utenti vedono di te.</li>
        <li><strong>Email</strong>: serve per accedere e per gli avvisi sui prestiti. Non è mai mostrata agli altri.</li>
        <li><strong>Età</strong>: la data di nascita serve solo a verificare i 14 anni e non viene salvata.</li>
        <li><strong>Libri, prestiti, stati di lettura e recensioni</strong> che inserisci tu.</li>
      </ul>
      <h2 className="pt-2 text-xl font-semibold">Chi vede i tuoi libri</h2>
      <p>
        Per ogni libro scegli tu: <em>solo io</em> oppure <em>tutti</em>. Gli stati di lettura sono visibili solo a te.
        Le recensioni sono visibili agli utenti registrati. L&apos;amministrazione vede solo statistiche generali, non i
        libri privati.
      </p>
      <h2 className="pt-2 text-xl font-semibold">Cancellazione</h2>
      <p>
        Puoi eliminare il tuo account in qualsiasi momento dalla pagina Profilo: profilo, libri, recensioni e stati di
        lettura vengono cancellati subito.
      </p>
    </article>
  );
}
