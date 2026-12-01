import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./config";

/**
 * Client con la chiave di servizio: usato SOLO sul server, per leggere
 * l'email dell'altra persona di un prestito e mandarle un avviso.
 * Le email non vengono mai mostrate nelle pagine.
 */
export function adminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !key) return null;
  return createClient(supabaseUrl, key, { auth: { persistSession: false } });
}
