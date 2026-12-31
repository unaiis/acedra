import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Reads only what the database allows for people who are not signed in. */
export function createPublicClient() {
  if (!url || !key) {
    throw new Error("Add the Supabase address and publishable key to .env.local (see .env.example).");
  }
  return createClient(url, key, { auth: { persistSession: false } });
}
