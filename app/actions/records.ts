"use server";

import { revalidatePath } from "next/cache";
import { getInfo } from "@/lib/onboarding";
import { recordName } from "@/lib/records";
import { requireMentor } from "@/lib/session";
import type { Errors } from "./follow-ups";

export type SaveResult = { ok: true; id: string } | { ok: false; errors: Errors };

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const notSaved = (what: string) => ({
  ok: false as const,
  errors: { form: `The ${what} was not saved. Try again in a few minutes. What you wrote is still here.` },
});

/** Saves a dated note by the mentor. */
export async function addObservation(form: FormData): Promise<SaveResult> {
  const { supabase, person } = await requireMentor();
  const category = text(form, "category");
  const note = text(form, "observation");
  const errors: Errors = {};
  if (!["academic", "behaviour", "well_being"].includes(category)) errors.category = "Choose what this note is about.";
  if (!note) errors.observation = "Write what you saw or heard.";
  else if (note.length > 2000) errors.observation = "Use 2,000 characters or fewer.";
  if (Object.keys(errors).length) return { ok: false, errors };

  const [{ sample_today: today }, student] = await Promise.all([
    getInfo(supabase),
    supabase.from("students").select("id").eq("code", text(form, "student")).maybeSingle<{ id: string }>(),
  ]);
  if (!student.data) {
    console.error("Student was not read before adding an observation:", student.error?.message);
    return notSaved("observation");
  }
  const { data, error } = await supabase
    .from("observations")
    .insert({ student_id: student.data.id, author_id: person.id, category, note, noted_on: today })
    .select("id")
    .single<{ id: string }>();
  if (error) {
    console.error("Observation was not saved:", error.code, error.message);
    return notSaved("observation");
  }
  revalidatePath("/", "layout");
  return { ok: true, id: data.id };
}

/** Asks the class teacher to check one class. The attendance record itself never changes here. */
export async function reportRecord(form: FormData): Promise<SaveResult> {
  const { supabase, person } = await requireMentor();
  const [day, no] = text(form, "record").split(":");
  const problem = text(form, "problem");
  const errors: Errors = {};
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || !/^\d$/.test(no ?? "")) errors.record = "Choose the wrong record.";
  if (!problem) errors.problem = "Write what is wrong.";
  else if (problem.length > 2000) errors.problem = "Use 2,000 characters or fewer.";
  if (Object.keys(errors).length) return { ok: false, errors };

  const [{ sample_today: today }, student] = await Promise.all([
    getInfo(supabase),
    supabase
      .from("students")
      .select("id, attendance (class_date, class_no), correction_requests (record, status)")
      .eq("code", text(form, "student"))
      .eq("attendance.class_date", day)
      .maybeSingle()
      .overrideTypes<
        { id: string; attendance: { class_date: string; class_no: number }[]; correction_requests: { record: string; status: string }[] },
        { merge: false }
      >(),
  ]);
  if (student.error) {
    console.error("Student was not read before reporting a record:", student.error.message);
    return notSaved("request");
  }
  const row = student.data?.attendance.find((item) => item.class_no === Number(no));
  if (!student.data || !row) return { ok: false, errors: { record: "Choose the wrong record." } };
  const record = recordName(row, student.data.attendance.length > 1);
  if (student.data.correction_requests.some((item) => item.record === record && item.status === "waiting"))
    return { ok: false, errors: { record: "You already reported this record. The class teacher has not decided yet." } };

  const { data, error } = await supabase
    .from("correction_requests")
    .insert({ student_id: student.data.id, record, problem, decides: "Class teacher", requested_by: person.id, requested_on: today })
    .select("id")
    .single<{ id: string }>();
  if (error) {
    console.error("Correction request was not saved:", error.code, error.message);
    return notSaved("request");
  }
  revalidatePath("/", "layout");
  return { ok: true, id: data.id };
}

async function remove(table: "observations" | "correction_requests", id: string) {
  const { supabase } = await requireMentor();
  const { data, error } = await supabase.from(table).delete().eq("id", id).select("id");
  if (error) console.error(`Undo did not work in ${table}:`, error.code, error.message);
  revalidatePath("/", "layout");
  return !error && data.length === 1;
}
export const undoObservation = async (id: string) => remove("observations", id);
export const undoReport = async (id: string) => remove("correction_requests", id);
