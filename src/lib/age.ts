/** Età compiuta alla data indicata, da una data in formato AAAA-MM-GG. */
export function ageFrom(birth: string, today = new Date()) {
  const b = new Date(birth + "T00:00:00");
  let age = today.getFullYear() - b.getFullYear();
  const m = today.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < b.getDate())) age--;
  return age;
}
