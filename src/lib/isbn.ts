import "server-only";

export type BookData = {
  isbn: string;
  title: string;
  author: string;
  publisher?: string;
  year?: number;
  cover?: string;
  description?: string;
  source: "Open Library" | "Google Books";
};

/** Toglie trattini e spazi; restituisce null se non sembra un ISBN. */
export function normalizeIsbn(raw: string): string | null {
  const s = raw.replace(/[^0-9Xx]/g, "").toUpperCase();
  if (s.length === 13 && /^\d{13}$/.test(s)) return isValid13(s) ? s : null;
  if (s.length === 10 && /^\d{9}[\dX]$/.test(s)) return isValid10(s) ? s : null;
  return null;
}

function isValid13(s: string) {
  const sum = s
    .slice(0, 12)
    .split("")
    .reduce((acc, d, i) => acc + Number(d) * (i % 2 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === Number(s[12]);
}

function isValid10(s: string) {
  const sum = s.split("").reduce((acc, c, i) => acc + (c === "X" ? 10 : Number(c)) * (10 - i), 0);
  return sum % 11 === 0;
}

export function toIsbn13(isbn: string) {
  if (isbn.length === 13) return isbn;
  const core = "978" + isbn.slice(0, 9);
  const sum = core.split("").reduce((acc, d, i) => acc + Number(d) * (i % 2 ? 3 : 1), 0);
  return core + ((10 - (sum % 10)) % 10);
}

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { "User-Agent": "Portici/0.1 (progetto scolastico)" },
    signal: AbortSignal.timeout(6000),
    next: { revalidate: 60 * 60 * 24 },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function fromOpenLibrary(isbn: string): Promise<BookData | null> {
  type OL = {
    title?: string;
    authors?: { name: string }[];
    publishers?: { name: string }[];
    publish_date?: string;
    cover?: { large?: string; medium?: string };
  };
  const data = (await getJson(
    `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`,
  )) as Record<string, OL>;
  const b = data[`ISBN:${isbn}`];
  if (!b?.title) return null;
  const year = b.publish_date?.match(/\d{4}/)?.[0];
  return {
    isbn,
    title: b.title,
    author: (b.authors ?? []).map((a) => a.name).join(", "),
    publisher: b.publishers?.[0]?.name,
    year: year ? Number(year) : undefined,
    cover: b.cover?.large ?? b.cover?.medium,
    source: "Open Library",
  };
}

async function fromGoogleBooks(isbn: string): Promise<BookData | null> {
  type GB = {
    items?: {
      volumeInfo: {
        title?: string;
        subtitle?: string;
        authors?: string[];
        publisher?: string;
        publishedDate?: string;
        description?: string;
        imageLinks?: { thumbnail?: string };
      };
    }[];
  };
  const key = process.env.GOOGLE_BOOKS_API_KEY ? `&key=${process.env.GOOGLE_BOOKS_API_KEY}` : "";
  const data = (await getJson(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}${key}`)) as GB;
  const v = data.items?.[0]?.volumeInfo;
  if (!v?.title) return null;
  const year = v.publishedDate?.match(/\d{4}/)?.[0];
  return {
    isbn,
    title: v.subtitle ? `${v.title}. ${v.subtitle}` : v.title,
    author: (v.authors ?? []).join(", "),
    publisher: v.publisher,
    year: year ? Number(year) : undefined,
    cover: v.imageLinks?.thumbnail?.replace("http://", "https://"),
    description: v.description,
    source: "Google Books",
  };
}

/**
 * Cascata: Open Library, poi Google Books.
 * (OPAC SBN verrà inserito al secondo posto quando sarà disponibile un accesso affidabile.)
 */
export async function lookupIsbn(isbn: string): Promise<BookData | null> {
  for (const source of [fromOpenLibrary, fromGoogleBooks]) {
    try {
      const found = await source(isbn);
      if (found) {
        // Se Open Library non ha la copertina, prova a completarla con Google Books
        if (!found.cover && source === fromOpenLibrary) {
          const gb = await fromGoogleBooks(isbn).catch(() => null);
          if (gb?.cover) found.cover = gb.cover;
        }
        return found;
      }
    } catch {
      // fonte non raggiungibile: si passa alla successiva
    }
  }
  return null;
}
