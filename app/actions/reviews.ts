"use server";

import { revalidatePath } from "next/cache";
import { getInfo } from "@/lib/onboarding";
import type { Decision } from "@/lib/reviews";
import { requireMentor } from "@/lib/session";

const decisions: (Decision | null)[] = ["attention_needed", "no_action_now", "more_info_needed", null];

/** Saves the mentor's own decision with the date. Null puts the student back to undecided, for Undo. */
export async function decideReview(id: string, decision: Decision | null): Promise<boolean> {
  const { supabase } = await requireMentor();
  if (!decisions.includes(decision)) return false;
  const { sample_today: today } = await getInfo(supabase);
  const { data, error } = await supabase
    .from("review_items")
    .update({ decision, decided_on: decision && today })
    .eq("id", id)
    .select("id");
  if (error) console.error("Review decision was not saved:", error.code, error.message);
  revalidatePath("/", "layout");
  return !error && data.length === 1;
}
