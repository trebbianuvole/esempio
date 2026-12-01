import { LUOGHI_DI_SCAMBIO } from "@/lib/torino";

export function PlaceSelect({ defaultValue, id }: { defaultValue?: string | null; id?: string }) {
  return (
    <select id={id} name="place" defaultValue={defaultValue ?? ""} required className="input">
      <option value="">Scegli un luogo pubblico</option>
      {LUOGHI_DI_SCAMBIO.map((g) => (
        <optgroup key={g.group} label={g.group}>
          {g.places.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
