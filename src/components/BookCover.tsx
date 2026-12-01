/* eslint-disable @next/next/no-img-element */
export function BookCover({ src, title, className = "w-20" }: { src?: string | null; title: string; className?: string }) {
  if (src) {
    return (
      <img
        src={src}
        alt={`Copertina di ${title}`}
        loading="lazy"
        className={`${className} aspect-[2/3] shrink-0 rounded-lg border border-line bg-surface-2 object-cover`}
      />
    );
  }
  return (
    <div
      className={`${className} flex aspect-[2/3] shrink-0 items-center justify-center rounded-lg border border-line bg-surface-2 p-2 text-center font-serif text-[11px] leading-tight text-muted`}
      aria-hidden="true"
    >
      {title.slice(0, 60)}
    </div>
  );
}
