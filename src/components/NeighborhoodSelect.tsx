import { CIRCOSCRIZIONI } from "@/lib/torino";

export function NeighborhoodSelect({
  name = "neighborhood",
  defaultValue,
  required = true,
  emptyLabel = "Scegli il tuo quartiere",
  id,
}: {
  name?: string;
  defaultValue?: string;
  required?: boolean;
  emptyLabel?: string;
  id?: string;
}) {
  return (
    <select id={id ?? name} name={name} defaultValue={defaultValue ?? ""} required={required} className="input">
      <option value="">{emptyLabel}</option>
      {CIRCOSCRIZIONI.map((c) => (
        <optgroup key={c.name} label={c.name}>
          {c.quartieri.map((q) => (
            <option key={q} value={q}>
              {q}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
