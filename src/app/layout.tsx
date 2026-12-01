import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { Header } from "@/components/Header";
import { themeInitScript } from "@/components/ThemeToggle";
import { ServiceWorker } from "@/components/ServiceWorker";

export const metadata: Metadata = {
  title: { default: "Portici · libri in prestito a Torino", template: "%s · Portici" },
  description: "Presta e prendi in prestito libri tra lettori di Torino. Gratis, sotto i portici.",
  applicationName: "Portici",
  appleWebApp: { capable: true, title: "Portici", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/icon.svg", type: "image/svg+xml" }],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f1e7" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1310" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <Header />
        <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 md:pb-12">{children}</main>
        <footer className="mx-auto max-w-5xl px-4 pb-28 text-center text-xs text-muted md:pb-8">
          <p className="font-serif italic">«I libri sono come le persone: ti cercano quando è il momento.»</p>
          <p className="mt-2 space-x-3">
            <Link href="/regolamento" className="hover:underline">Regolamento</Link>
            <Link href="/privacy" className="hover:underline">Privacy</Link>
            <span>Portici · Torino</span>
          </p>
        </footer>
        <ServiceWorker />
      </body>
    </html>
  );
}
