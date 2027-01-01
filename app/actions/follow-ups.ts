"use server";

import { revalidatePath } from "next/cache";
import { dueDate, shortDate } from "@/lib/format";
import { getInfo } from "@/lib/onboarding";
import { whoDecides } from "@/lib/requests";
import { requireMentor } from "@/lib/session";

export type FieldName = "outcome" | "closeNote" | "student" | "title" | "type" | "owner" | "teacher" | "due" | "note" | "guardian" | "channel" | "happened" | "contactNote" | "category" | "observation" | "record" | "problem";
export type Errors = Partial<Record<FieldName | "form", string>>;
type Failed = { ok: false; errors: Errors };
export type SaveResult = { ok: true; id: string; student: string; code: string; due: string } | Failed;
export type CloseResult = { ok: true; contact: string | null; next: string | null } | Failed;

const types = ["review", "support", "parent_concern", "other"];
const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

function isDay(value: string) {
  const time = Date.parse(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

/** What needs doing, the date and the note: the same checks for every follow-up. */
function checkText(form: FormData, today: string) {
  const title = text(form, "title");
  const note = text(form, "note");
  const dueChoice = text(form, "due");
  const due = dueChoice === "pick" ? text(form, "date") : dueChoice;
  const errors: Errors = {};
  if (!title) errors.title = "Write what needs doing.";
  else if (title.length > 200) errors.title = "Use 200 characters or fewer. Put the details in the note.";
  if (due !== "none" && !isDay(due)) errors.due = "Choose a date.";
  else if (due !== "none" && due < today) errors.due = `Choose ${shortDate(today)} or a later day.`;
  if (note.length > 2000) errors.note = "Use 2,000 characters or fewer.";
  return { errors, fields: { title, due_on: due === "none" ? null : due, note: note || null } };
}

/** Reads and checks the follow-up fields. Used for a new follow-up and for the next one after closing. */
async function checkFields(form: FormData) {
  const { supabase, person } = await requireMentor();
  const code = text(form, "student");
  const type = text(form, "type");
  const owner = text(form, "owner");
  const teacher = text(form, "teacher");

  const [{ sample_today: today }, student, staff] = await Promise.all([
    getInfo(supabase),
    supabase.from("students").select("id, full_name").eq("code", code).maybeSingle<{ id: string; full_name: string }>(),
    supabase.from("people").select("id, role").in("role", ["teacher", "admin"]).overrideTypes<{ id: string; role: string }[], { merge: false }>(),
  ]);
  if (student.error || staff.error) {
    console.error("Follow-up form was not checked:", student.error?.message ?? staff.error?.message);
    return { errors: { form: "The follow-up was not saved. Try again in a few minutes." } satisfies Errors };
  }

  const { errors, fields } = checkText(form, today);
  if (!student.data) errors.student = "Choose a student.";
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
  if (Object.keys(errors).length || !student.data) return { errors };
  return {
    code,
    student: student.data,
    today,
    fields: { ...fields, type, owner_id: ownerId },
  };
}

/** Where a follow-up came from, when it was opened by a logged contact. */
const origins: Record<string, string> = { concern_raised: "Concern raised by parent", not_reached: "Parent not reached" };

export async function createFollowUp(form: FormData): Promise<SaveResult> {
  const { supabase, person } = await requireMentor();
  const checked = await checkFields(form);
  if (checked.errors) return { ok: false, errors: checked.errors };
  const { code, student, today, fields } = checked;
  const { data, error } = await supabase
    .from("follow_ups")
    .insert({ ...fields, student_id: student.id, origin: `${origins[text(form, "origin")] ?? "Added by you"}, ${shortDate(today)}`, created_by: person.id })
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
    student: student.full_name,
    due: fields.due_on ? `due ${dueDate(fields.due_on)}` : "no due date",
  };
}

/** A follow-up with the teacher who enters the marks of a test. Nothing is sent. */
export async function askTeacher(form: FormData): Promise<{ ok: true; id: string } | Failed> {
  const { supabase, person } = await requireMentor();
  const failed: Failed = { ok: false, errors: { form: "The follow-up was not saved. What you wrote is still here. Try again." } };
  const [{ sample_today: today }, test] = await Promise.all([
    getInfo(supabase),
    supabase
      .from("tests")
      .select("id, owner_id, entered_count, expected_count")
      .eq("id", text(form, "test"))
      .maybeSingle<{ id: string; owner_id: string | null; entered_count: number; expected_count: number }>(),
  ]);
  if (test.error || !test.data) {
    console.error("Test was not read before asking:", test.error?.message ?? "not found");
    return failed;
  }
  if (test.data.entered_count >= test.data.expected_count)
    return { ok: false, errors: { form: "All marks are in now. Reload the page to see them." } };
  const { errors, fields } = checkText(form, today);
  if (Object.keys(errors).length) return { ok: false, errors };
  const { data, error } = await supabase
    .from("follow_ups")
    .insert({
      ...fields,
      test_id: test.data.id,
      type: "results",
      owner_id: test.data.owner_id,
      origin: `Added by you, ${shortDate(today)}`,
      created_by: person.id,
    })
    .select("id")
    .single<{ id: string }>();
  if (error) {
    // The database keeps one open request per test.
    if (error.code === "23505") return { ok: false, errors: { form: "You already asked about these marks. That follow-up is still open." } };
    console.error("Teacher follow-up was not saved:", error.code, error.message);
    return failed;
  }
  revalidatePath("/", "layout");
  return { ok: true, id: data.id };
}

/** A follow-up with the teacher who decides a correction request. The request itself stays as it is. */
export async function followUpRequest(form: FormData): Promise<{ ok: true; id: string } | Failed> {
  const { supabase, person } = await requireMentor();
  const failed: Failed = { ok: false, errors: { form: "The follow-up was not saved. What you wrote is still here. Try again." } };
  const [{ sample_today: today }, request, staff] = await Promise.all([
    getInfo(supabase),
    supabase
      .from("correction_requests")
      .select("id, student_id, record, decides, status")
      .eq("id", text(form, "request"))
      .maybeSingle<{ id: string; student_id: string; record: string; decides: string; status: string }>(),
    supabase
      .from("people")
      .select("id, full_name, subject")
      .eq("role", "teacher")
      .overrideTypes<{ id: string; full_name: string; subject: string | null }[], { merge: false }>(),
  ]);
  if (request.error || staff.error || !request.data) {
    console.error("Request was not read before following up:", request.error?.message ?? staff.error?.message ?? "not found");
    return failed;
  }
  const { id, student_id, record, decides, status } = request.data;
  if (status !== "waiting") return { ok: false, errors: { form: "The teacher has decided now. Reload the page to see it." } };
  const { errors, fields } = checkText(form, today);
  if (Object.keys(errors).length) return { ok: false, errors };
  const { data, error } = await supabase
    .from("follow_ups")
    .insert({
      ...fields,
      student_id,
      request_id: id,
      type: record.startsWith("Attendance") ? "other" : "results",
      owner_id: whoDecides(decides, staff.data),
      origin: `Correction request, ${shortDate(today)}`,
      created_by: person.id,
    })
    .select("id")
    .single<{ id: string }>();
  if (error) {
    // The database keeps one open follow-up per request.
    if (error.code === "23505") return { ok: false, errors: { form: "You already have an open follow-up for this request." } };
    console.error("Request follow-up was not saved:", error.code, error.message);
    return failed;
  }
  revalidatePath("/", "layout");
  return { ok: true, id: data.id };
}

/** Undo. The database allows it only for your own open follow-up, for 15 minutes. */
export async function undoFollowUp(id: string): Promise<boolean> {
  const { supabase } = await requireMentor();
  const { data, error } = await supabase.from("follow_ups").delete().eq("id", id).select("id");
  if (error) console.error("Undo did not work:", error.code, error.message);
  revalidatePath("/", "layout");
  return Boolean(data?.length);
}

const outcomes = ["resolved", "partly_resolved", "not_resolved", "no_longer_needed"];
type Closing = {
  type: string;
  owner_id: string | null;
  request_id: string | null;
  students: { code: string; guardians: { relation: string; verified: boolean }[] } | null;
};

/** Closes or cancels with a note. The contact log and the next follow-up are saved with it, or nothing is. */
export async function closeFollowUp(form: FormData): Promise<CloseResult> {
  const { supabase, person } = await requireMentor();
  const id = text(form, "followUp");
  const outcome = text(form, "outcome");
  const note = text(form, "closeNote");
  const errors: Errors = {};
  if (!outcomes.includes(outcome)) errors.outcome = "Choose how it went.";
  if (!note) errors.closeNote = outcome === "no_longer_needed" ? "Write why it is no longer needed." : "Write what happened.";
  else if (note.length > 2000) errors.closeNote = "Use 2,000 characters or fewer.";
  if (Object.keys(errors).length) return { ok: false, errors };

  const { data: item, error: readError } = await supabase
    .from("follow_ups")
    .select("type, owner_id, request_id, students (code, guardians (relation, verified))")
    .eq("id", id)
    .eq("status", "open")
    .maybeSingle()
    .overrideTypes<Closing, { merge: false }>();
  if (readError) {
    console.error("Follow-up was not read before closing:", readError.code, readError.message);
    return { ok: false, errors: { form: "Nothing was saved. Try again in a few minutes. What you wrote is still here." } };
  }
  if (!item) return { ok: false, errors: { form: "This follow-up is already closed. Reload the page to see it." } };

  let nextStep = null;
  if (outcome === "partly_resolved" || outcome === "not_resolved") {
    let today: string;
    let fields;
    if (item.students && !item.request_id) {
      form.set("student", item.students.code);
      const checked = await checkFields(form);
      if (checked.errors) return { ok: false, errors: checked.errors };
      ({ today, fields } = checked);
    } else {
      // About a test or a correction request: the same teacher stays the owner.
      ({ sample_today: today } = await getInfo(supabase));
      const checked = checkText(form, today);
      if (Object.keys(checked.errors).length) return { ok: false, errors: checked.errors };
      fields = { ...checked.fields, type: item.type, owner_id: item.owner_id };
    }
    nextStep = { ...fields, origin: `Next step, added ${shortDate(today)}` };
  }
  const calledParent = item.students && form.has("log") && outcome !== "no_longer_needed" && item.type === "parent_concern" && item.owner_id === person.id;
  const guardian = [...(item.students?.guardians ?? [])].sort((a, b) => Number(b.verified) - Number(a.verified)).at(0);

  const { data, error } = await supabase.rpc("close_follow_up", {
    follow_up: id,
    outcome,
    note,
    contact_relation: calledParent ? (guardian?.relation ?? null) : null,
    next_step: nextStep,
  });
  if (error) {
    console.error("Follow-up was not closed:", error.code, error.message);
    return {
      ok: false,
      errors: {
        form:
          error.message === "not_open"
            ? "This follow-up is already closed. Reload the page to see it."
            : "Nothing was saved. Try again in a few minutes. What you wrote is still here.",
      },
    };
  }
  revalidatePath("/", "layout");
  return { ok: true, ...(data as { contact: string | null; next: string | null }) };
}

/** Undo for closing: opens it again and takes back the contact and the next follow-up saved with it. */
export async function reopenFollowUp(id: string, contact: string | null, next: string | null): Promise<boolean> {
  const { supabase } = await requireMentor();
  const { error } = await supabase.rpc("reopen_follow_up", { follow_up: id, contact, next_step: next });
  if (error) console.error("Closing was not undone:", error.code, error.message);
  revalidatePath("/", "layout");
  return !error;
}
