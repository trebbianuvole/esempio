import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "./config";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // chiamato da un Server Component: il middleware aggiorna i cookie
        }
      },
    },
  });
}

export type Profile = {
  id: string;
  nickname: string;
  neighborhood: string;
  avatar_url: string | null;
  default_visibility: "private" | "public";
  is_admin: boolean;
  created_at: string;
};

/** Utente collegato e profilo, oppure null. */
export async function getSession() {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single<Profile>();
  if (!profile) return null;
  return { supabase, user, profile };
}

/** Come getSession, ma rimanda alla pagina di accesso se non si è collegati. */
export async function requireSession(next?: string) {
  if (!isSupabaseConfigured) redirect("/configurazione");
  const session = await getSession();
  if (!session) redirect(`/accedi${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  return session;
}
