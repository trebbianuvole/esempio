export const READING_STATUSES = [
  { value: "to_read", label: "Da leggere" },
  { value: "reading", label: "In corso" },
  { value: "paused", label: "In pausa" },
  { value: "read", label: "Letto" },
  { value: "abandoned", label: "Abbandonato" },
] as const;
export type ReadingStatus = (typeof READING_STATUSES)[number]["value"];

export function readingLabel(v: string | null | undefined) {
  return READING_STATUSES.find((s) => s.value === v)?.label ?? "";
}

export const VISIBILITY = [
  { value: "public", label: "Tutti" },
  { value: "private", label: "Solo io" },
] as const;

export type LoanStatus = "requested" | "accepted" | "scheduled" | "active" | "returned" | "rejected" | "cancelled";

export const LOAN_STATUS_LABEL: Record<LoanStatus, string> = {
  requested: "Richiesta inviata",
  accepted: "Da concordare",
  scheduled: "Incontro fissato",
  active: "In prestito",
  returned: "Restituito",
  rejected: "Rifiutata",
  cancelled: "Annullata",
};

export const NOTIFICATION_TEXT: Record<string, string> = {
  loan_requested: "ti ha chiesto in prestito",
  loan_accepted: "ha accettato la tua richiesta e propone un incontro per",
  loan_rejected: "non può prestarti",
  loan_cancelled: "ha annullato la richiesta per",
  place_proposed: "propone un nuovo luogo o orario per",
  place_confirmed: "ha confermato l'incontro per",
  loan_started: "ti ha consegnato",
  borrower_returned: "dice di averti restituito",
  loan_returned: "ha confermato la restituzione di",
  account_deleted: "ha eliminato l'account: il prestito è stato annullato",
};

export function formatDate(iso: string | null | undefined, withTime = false) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("it-IT", {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Europe/Rome",
  }).format(new Date(iso));
}
