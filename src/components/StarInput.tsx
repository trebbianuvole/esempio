"use client";

import { useState } from "react";
import { Star } from "./Stars";

/** Scelta del voto con mezze stelle: metà sinistra di una stella = mezzo punto. */
export function StarInput({ name, defaultValue = 0 }: { name: string; defaultValue?: number }) {
  const [value, setValue] = useState(defaultValue);
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value;

  return (
    <div>
      <input type="hidden" name={name} value={value || ""} />
      <div className="flex items-center gap-1 text-gold" role="radiogroup" aria-label="Voto" onMouseLeave={() => setHover(null)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} className="relative h-9 w-9">
            <Star fill={shown >= i ? 1 : shown >= i - 0.5 ? 0.5 : 0} className="h-9 w-9" />
            {[i - 0.5, i].map((v, k) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={value === v}
                aria-label={`${v.toString().replace(".", ",")} stelle`}
                className={`absolute top-0 h-full w-1/2 ${k === 0 ? "left-0" : "right-0"}`}
                onMouseEnter={() => setHover(v)}
                onFocus={() => setHover(v)}
                onBlur={() => setHover(null)}
                onClick={() => setValue(v)}
              />
            ))}
          </span>
        ))}
        <span className="ml-2 min-w-10 text-sm text-muted">{shown ? shown.toString().replace(".", ",") : "–"}</span>
      </div>
    </div>
  );
}
