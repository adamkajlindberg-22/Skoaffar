import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let klient: SupabaseClient | null = null;

/** Karduas egen databas. null när nycklarna saknas. Används bara på servern, med den hemliga nyckeln. */
export function databas(): SupabaseClient | null {
  const { SUPABASE_URL: adress, SUPABASE_HEMLIG_NYCKEL: nyckel } = process.env;
  if (!adress || !nyckel) return null;
  return (klient ??= createClient(adress, nyckel, { auth: { persistSession: false, autoRefreshToken: false } }));
}
