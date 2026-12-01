import { useId } from "react";

/** Mostra un voto da 0 a 5 con le mezze stelle. */
export function Stars({ value, className = "h-4 w-4" }: { value: number; className?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-gold" aria-label={`${value.toString().replace(".", ",")} stelle su 5`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = value >= i ? 1 : value >= i - 0.5 ? 0.5 : 0;
        return <Star key={i} fill={fill} className={className} />;
      })}
    </span>
  );
}

export function Star({ fill, className }: { fill: number; className?: string }) {
  const id = `half-${useId().replace(/:/g, "")}`;
  const d = "M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z";
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id}>
          <stop offset="50%" stopColor="currentColor" />
          <stop offset="50%" stopColor="transparent" />
        </linearGradient>
      </defs>
      <path
        d={d}
        fill={fill === 1 ? "currentColor" : fill === 0.5 ? `url(#${id})` : "transparent"}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
