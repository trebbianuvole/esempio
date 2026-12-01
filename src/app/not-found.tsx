import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-sm py-16 text-center">
      <h1 className="text-3xl font-semibold">Pagina non trovata</h1>
      <p className="mt-2 text-muted">Forse il libro è stato spostato su un altro scaffale.</p>
      <Link href="/" className="btn mt-6">Torna all&apos;inizio</Link>
    </div>
  );
}
