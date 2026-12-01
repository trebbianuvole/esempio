import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase-server";

/**
 * Arrivo dal link nell'email (conferma dell'iscrizione o cambio password).
 * Funziona con entrambi i formati di link di Supabase:
 *  - ?token_hash=...&type=... (consigliato: funziona anche se il link si apre su un altro dispositivo)
 *  - ?code=...
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const nextParam = url.searchParams.get("next") ?? "/esplora";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/esplora";
  const supabase = await createClient();

  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const code = url.searchParams.get("code");

  let ok = false;
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    ok = !error;
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
  }

  const dest = url.clone();
  dest.search = "";
  if (ok) {
    dest.pathname = next;
    if (type === "signup" || type === "email" || (!type && next === "/esplora")) {
      dest.searchParams.set("benvenuto", "1");
    }
  } else {
    dest.pathname = "/accedi";
    dest.searchParams.set("errore", "Il link non è valido o è scaduto. Prova ad accedere, oppure richiedi un nuovo link.");
  }
  return NextResponse.redirect(dest);
}
