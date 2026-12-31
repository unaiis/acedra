const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function supabaseConfig() {
  if (!url || !key) {
    throw new Error("Add the Supabase address and publishable key to .env.local (see .env.example).");
  }
  return { url, key };
}
