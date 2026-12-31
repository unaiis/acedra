"use server";

import { redirect } from "next/navigation";
import { requireMentor } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

export type FormState = { email?: string; error?: string; wrongDetails?: boolean; sent?: boolean };

const text = (form: FormData, name: string) => String(form.get(name) ?? "");

function siteUrl() {
  const live = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return live ? `https://${live}` : "http://localhost:3000";
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email").trim();
  const password = text(form, "password");
  if (!email || !password) return { email, error: "Enter your email and your password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error?.code === "invalid_credentials") {
    return { email, wrongDetails: true, error: "The email or password is not correct. Check both and try again." };
  }
  if (error) {
    console.error("Sign-in failed:", error.code, error.status);
    return {
      email,
      error:
        error.status === 429
          ? "Too many tries. Wait a few minutes, then try again."
          : "Sign-in is not working right now. Try again in a few minutes.",
    };
  }
  // Mentors who finished onboarding are sent on to the dashboard from there.
  redirect("/welcome");
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email").trim();
  if (!/^\S+@\S+$/.test(email)) return { email, error: "Enter your full email, such as name@institute.com." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl()}/auth/open?type=recovery`,
  });
  // The answer is the same for every email, so nobody can find out who has an account.
  if (error) console.error("Reset link failed:", error.code, error.status);
  return { email, sent: true };
}

export async function setPassword(_: FormState, form: FormData): Promise<FormState> {
  const password = text(form, "password");
  if (password.length < 12) return { error: "Use at least 12 characters." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error?.code === "same_password") return { error: "This is your current password. Choose a new one." };
  if (error?.code === "weak_password") return { error: "This password is easy to guess. Try a short sentence." };
  if (error?.name === "AuthSessionMissingError") redirect("/invite-expired");
  if (error) {
    console.error("Password was not saved:", error.code, error.status);
    return { error: "The password was not saved. Try again in a few minutes." };
  }
  redirect("/welcome");
}

export async function signOut() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  await supabase.auth.signOut({ scope: "local" });
  redirect(data?.claims.is_anonymous ? "/" : "/sign-in");
}

export async function finishOnboarding() {
  const { supabase, person } = await requireMentor();
  if (!person.onboarded_at) {
    const { error } = await supabase
      .from("people")
      .update({ onboarded_at: new Date().toISOString() })
      .eq("id", person.id);
    // A failed save only means onboarding shows again, so it must not stop the mentor.
    if (error) console.error("Onboarding was not marked as finished:", error.message);
  }
  redirect("/dashboard?from=welcome");
}
