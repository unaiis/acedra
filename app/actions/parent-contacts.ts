"use server";

import { revalidatePath } from "next/cache";
import { shortDate } from "@/lib/format";
import { getInfo } from "@/lib/onboarding";
import { requireMentor } from "@/lib/session";
import type { Errors } from "./follow-ups";

export type ContactResult = { ok: true; id: string; detail: string } | { ok: false; errors: Errors };

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const failed = { ok: false as const, errors: { form: "The contact was not saved. Try again in a few minutes. What you wrote is still here." } };

/** Records a contact that already happened outside Acedra. Nothing is sent to the parent. */
export async function logContact(form: FormData): Promise<ContactResult> {
  const { supabase, person } = await requireMentor();
  const channel = text(form, "channel");
  const outcome = text(form, "happened");
  const note = text(form, "contactNote");
  const errors: Errors = {};
  if (!["phone", "whatsapp", "meeting"].includes(channel)) errors.channel = "Choose a channel.";
  if (!["spoke", "not_reached", "concern_raised"].includes(outcome)) errors.happened = "Choose what happened.";
  if (!note) errors.contactNote = outcome === "not_reached" ? "Write a short note, such as “No answer”." : "Write what was said.";
  else if (note.length > 2000) errors.contactNote = "Use 2,000 characters or fewer.";
  if (Object.keys(errors).length) return { ok: false, errors };

  const [{ sample_today: today }, { data: student, error: readError }] = await Promise.all([
    getInfo(supabase),
    supabase
      .from("students")
      .select("id, guardians (id, relation)")
      .eq("code", text(form, "student"))
      .maybeSingle()
      .overrideTypes<{ id: string; guardians: { id: string; relation: string }[] }, { merge: false }>(),
  ]);
  if (readError) {
    console.error("Student was not read before logging a contact:", readError.code, readError.message);
    return failed;
  }
  const guardian = student?.guardians.find((row) => row.id === text(form, "guardian"));
  if (!student || !guardian) return { ok: false, errors: { guardian: "Choose the parent you contacted." } };

  const { data, error } = await supabase
    .from("parent_contacts")
    .insert({ student_id: student.id, relation: guardian.relation, channel, outcome, note, contacted_on: today, recorded_by: person.id })
    .select("id")
    .single<{ id: string }>();
  if (error) {
    console.error("Contact was not saved:", error.code, error.message);
    return failed;
  }
  const { data: update } = await supabase.from("parent_updates").select("due_on").eq("student_id", student.id).maybeSingle<{ due_on: string | null }>();
  revalidatePath("/", "layout");
  const due = update?.due_on;
  return {
    ok: true,
    id: data.id,
    detail: !due
      ? "This parent still needs a first contact"
      : outcome === "not_reached"
        ? `Next regular update is still due ${shortDate(due)}`
        : `Next regular update moves to ${shortDate(due)}`,
  };
}

export async function undoContact(id: string): Promise<boolean> {
  const { supabase } = await requireMentor();
  const { data, error } = await supabase.from("parent_contacts").delete().eq("id", id).select("id");
  if (error) console.error("Contact was not removed:", error.code, error.message);
  revalidatePath("/", "layout");
  return !error && data.length === 1;
}
