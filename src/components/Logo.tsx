/** Logo: tre archi di portico che formano il dorso di un libro aperto. */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="14" fill="var(--accent)" />
      <g fill="none" stroke="var(--accent-contrast)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 50V30a7 7 0 0 1 14 0v20" />
        <path d="M25 50V27a7 7 0 0 1 14 0v23" />
        <path d="M40 50V30a7 7 0 0 1 14 0v20" />
        <path d="M8 52h48" />
      </g>
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className="font-serif text-xl font-semibold tracking-tight">Portici</span>
    </span>
  );
}
