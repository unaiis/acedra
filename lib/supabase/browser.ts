import { createBrowserClient } from "@supabase/ssr";
import { supabaseConfig } from "./config";

/** Used only to open the links in invite and reset emails, so it must not read the address by itself. */
export function createClient() {
  const { url, key } = supabaseConfig();
  return createBrowserClient(url, key, { auth: { detectSessionInUrl: false } });
}
