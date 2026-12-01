import type { Metadata } from "next";

export const metadata: Metadata = { title: "Regolamento" };

export default function Regolamento() {
  return (
    <article className="mx-auto max-w-prose space-y-4 leading-relaxed">
      <h1 className="text-3xl font-semibold">Regolamento di Portici</h1>
      <p className="text-muted">Poche regole, per prestarsi i libri con fiducia.</p>

      <h2 className="pt-2 text-xl font-semibold">Chi può iscriversi</h2>
      <p>Portici è aperto a chi ha almeno 14 anni. Ognuno ha un solo account e usa un nickname rispettoso.</p>

      <h2 className="pt-2 text-xl font-semibold">Il prestito</h2>
      <ul className="list-disc space-y-1 pl-6">
        <li>Il prestito è sempre gratuito, senza cauzioni e senza pagamenti attraverso l&apos;app.</li>
        <li>Dura 30 giorni dalla consegna. Se serve più tempo, chiedilo a chi ti ha prestato il libro.</li>
        <li>Ci si incontra solo in luoghi pubblici: biblioteche, caffè, portici, piazze. Chi ha meno di 18 anni è bene che avvisi un adulto.</li>
        <li>Il libro si restituisce nelle condizioni in cui è stato ricevuto. Niente sottolineature, niente orecchie alle pagine.</li>
        <li>Chi presta segna la restituzione nell&apos;app; chi ha preso in prestito può segnalare di averlo restituito.</li>
      </ul>

      <h2 className="pt-2 text-xl font-semibold">Se qualcosa va storto</h2>
      <p>
        In caso di ritardo, prima arriva un promemoria e poi ci si contatta direttamente. Se un libro viene perso o
        rovinato, chi lo ha in prestito si accorda con il proprietario per ricomprarlo o rimborsarlo. L&apos;accordo è
        tra le persone: Portici non gestisce pagamenti. Se coinvolge un minore, va concordato con calma e con un adulto.
      </p>

      <h2 className="pt-2 text-xl font-semibold">Comportamento</h2>
      <p>
        Recensioni e messaggi devono essere rispettosi. Gli spoiler vanno segnalati con l&apos;apposita casella. In caso di
        violazioni l&apos;amministrazione può dare un avvertimento, sospendere temporaneamente l&apos;account o, nei casi
        gravi, chiuderlo. Chi riceve un provvedimento può chiederne la revisione.
      </p>
    </article>
  );
}
