import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

type Person = { id: string; full_name: string; role: string; onboarded_at: string | null };

/** The signed-in account and the person it belongs to. Both can be empty. */
export const getSession = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return { supabase, email: null, isDemo: false, person: null };
  const isDemo = data.claims.is_anonymous === true;

  const { data: person, error } = await supabase
    .from("people")
    .select("id, full_name, role, onboarded_at")
    .eq("auth_user_id", data.claims.sub)
    .maybeSingle<Person>();
  if (error) throw new Error(`Could not read the signed-in person: ${error.message}`);
  return { supabase, email: data.claims.email ?? "", isDemo, person };
});

export async function requireMentor() {
  const { supabase, email, isDemo, person } = await getSession();
  if (email === null) redirect("/sign-in");
  if (person?.role !== "mentor") redirect("/no-access");
  return { supabase, email, isDemo, person };
}

/** Onboarding shows once. */
export async function requireNewMentor() {
  const session = await requireMentor();
  if (session.person.onboarded_at) redirect("/dashboard");
  return session;
}
