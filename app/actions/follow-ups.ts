"use server";

import { revalidatePath } from "next/cache";
import { dueDate, shortDate } from "@/lib/format";
import { getInfo } from "@/lib/onboarding";
import { requireMentor } from "@/lib/session";

export type FieldName = "student" | "title" | "type" | "owner" | "teacher" | "due" | "note";
export type SaveResult =
  | { ok: true; id: string; student: string; code: string; due: string }
  | { ok: false; errors: Partial<Record<FieldName | "form", string>> };

const types = ["review", "support", "parent_concern", "other"];
const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

function isDay(value: string) {
  const time = Date.parse(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

export async function createFollowUp(form: FormData): Promise<SaveResult> {
  const { supabase, person } = await requireMentor();
  const code = text(form, "student");
  const title = text(form, "title");
  const type = text(form, "type");
  const owner = text(form, "owner");
  const teacher = text(form, "teacher");
  const note = text(form, "note");
  const dueChoice = text(form, "due");
  const due = dueChoice === "pick" ? text(form, "date") : dueChoice;

  const [{ sample_today: today }, student, staff] = await Promise.all([
    getInfo(supabase),
    supabase.from("students").select("id, full_name").eq("code", code).maybeSingle<{ id: string; full_name: string }>(),
    supabase.from("people").select("id, role").in("role", ["teacher", "admin"]).overrideTypes<{ id: string; role: string }[], { merge: false }>(),
  ]);
  if (student.error || staff.error) {
    console.error("Follow-up form was not checked:", student.error?.message ?? staff.error?.message);
    return { ok: false, errors: { form: "The follow-up was not saved. Try again in a few minutes." } };
  }

  const errors: Partial<Record<FieldName, string>> = {};
  if (!student.data) errors.student = "Choose a student.";
  if (!title) errors.title = "Write what needs doing.";
  else if (title.length > 200) errors.title = "Use 200 characters or fewer. Put the details in the note.";
  if (!types.includes(type)) errors.type = "Choose a type.";
  const ownerId =
    owner === "me"
      ? person.id
      : owner === "teacher"
        ? staff.data.find((row) => row.role === "teacher" && row.id === teacher)?.id
        : owner === "head"
          ? staff.data.find((row) => row.role === "admin")?.id
          : undefined;
  if (!ownerId) errors[owner === "teacher" ? "teacher" : "owner"] = owner === "teacher" ? "Choose the teacher." : "Choose an owner.";
  if (due !== "none" && !isDay(due)) errors.due = "Choose a date.";
  else if (due !== "none" && due < today) errors.due = `Choose ${shortDate(today)} or a later day.`;
  if (note.length > 2000) errors.note = "Use 2,000 characters or fewer.";
  if (Object.keys(errors).length || !student.data) return { ok: false, errors };

  const { data, error } = await supabase
    .from("follow_ups")
    .insert({
      student_id: student.data.id,
      title,
      type,
      origin: `Added by you, ${shortDate(today)}`,
      owner_id: ownerId,
      created_by: person.id,
      due_on: due === "none" ? null : due,
      note: note || null,
    })
    .select("id")
    .single<{ id: string }>();
  if (error) {
    console.error("Follow-up was not saved:", error.code, error.message);
    return { ok: false, errors: { form: "The follow-up was not saved. What you wrote is still here. Try again." } };
  }
  revalidatePath("/", "layout");
  return {
    ok: true,
    id: data.id,
    code,
    student: student.data.full_name,
    due: due === "none" ? "no due date" : `due ${dueDate(due)}`,
  };
}

/** Undo. The database allows it only for your own open follow-up, for 15 minutes. */
export async function undoFollowUp(id: string): Promise<boolean> {
  const { supabase } = await requireMentor();
  const { data, error } = await supabase.from("follow_ups").delete().eq("id", id).select("id");
  if (error) console.error("Undo did not work:", error.code, error.message);
  revalidatePath("/", "layout");
  return Boolean(data?.length);
}
