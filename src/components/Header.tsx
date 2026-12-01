import Link from "next/link";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { getSession } from "@/lib/supabase-server";

const NAV = [
  { href: "/esplora", label: "Esplora", icon: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.3-4.3" },
  { href: "/libreria", label: "Libreria", icon: "M4 19V5a1 1 0 0 1 1-1h3v16H5a1 1 0 0 1-1-1zM8 4h4v16H8M14.5 4.5l3.9-.9 3.1 14.6-3.9.9z" },
  { href: "/prestiti", label: "Prestiti", icon: "M7 7h11l-3-3M17 17H6l3 3" },
  { href: "/profilo", label: "Profilo", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" },
];

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export async function Header() {
  const session = await getSession();
  let unread = 0;
  if (session) {
    const { count } = await session.supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .is("read_at", null);
    unread = count ?? 0;
  }

  const badge = (href: string) =>
    href === "/prestiti" && unread > 0 ? (
      <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-accent-contrast">
        {unread > 9 ? "9+" : unread}
      </span>
    ) : null;

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-4">
          <Link href={session ? "/esplora" : "/"} aria-label="Portici, pagina iniziale">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {session &&
              NAV.map((n) => (
                <Link key={n.href} href={n.href} className="relative rounded-xl px-3 py-2 text-sm font-medium hover:bg-surface-2">
                  {n.label}
                  {badge(n.href)}
                </Link>
              ))}
            {session?.profile.is_admin && (
              <Link href="/admin" className="rounded-xl px-3 py-2 text-sm font-medium hover:bg-surface-2">
                Admin
              </Link>
            )}
          </nav>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            {!session && (
              <Link href="/accedi" className="btn btn-sm">
                Accedi
              </Link>
            )}
          </div>
        </div>
      </header>
      {session && (
        <nav
          className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
          aria-label="Navigazione principale"
        >
          <div className="mx-auto grid max-w-md grid-cols-4">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-muted hover:text-ink">
                <span className="relative">
                  <Icon d={n.icon} />
                  {badge(n.href)}
                </span>
                {n.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </>
  );
}
