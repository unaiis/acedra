import "server-only";
import { cache } from "react";
import { addDays, closingDue, daysBetween, getOpenWork, ownerName, read, timingOf } from "./dashboard";
import { count, dueDate, shortDate } from "./format";
import { getMyBatches } from "./onboarding";
import { requireMentor } from "./session";
import type { ClosingItem } from "@/components/close-follow-up";

export type Owner = { id: string; name: string };
export type FormOptions = {
  teachers: Owner[];
  hasHead: boolean;
  today: string;
  todayLabel: string;
  days: { value: string; label: string }[];
};

type PersonRow = { id: string; full_name: string; role: string; subject: string | null };

/** Who can own a follow-up besides the mentor, and the quick dates. */
export const getFormOptions = cache(async (): Promise<FormOptions> => {
  const { supabase, person } = await requireMentor();
  const [{ info }, people] = await Promise.all([
    getOpenWork(),
    supabase
      .from("people")
      .select("id, full_name, role, subject")
      .in("role", ["teacher", "admin"])
      .order("full_name")
      .overrideTypes<PersonRow[], { merge: false }>(),
  ]);
  const staff = read(people, "staff");
  const today = info.sample_today;
  return {
    teachers: staff.filter((row) => row.role === "teacher").map((row) => ({ id: row.id, name: ownerName(row, person.id) })),
    hasHead: staff.some((row) => row.role === "admin"),
    today,
    todayLabel: shortDate(today),
    days: [
      { value: addDays(today, 1), label: "Tomorrow" },
      { value: addDays(today, 2), label: dueDate(addDays(today, 2)) },
    ],
  };
});

/** For choosing a student when the form is not opened from a profile. */
export async function getStudentChoices() {
  const { supabase } = await requireMentor();
  return (await getMyBatches(supabase)).map((batch) => ({
    name: batch.name,
    students: batch.students.map(({ code, name }) => ({ code, name })),
  }));
}

export type Status = "open" | "completed" | "cancelled";
export type FollowUpRow = {
  id: string;
  /** A follow-up is about one student or one test. */
  student: { code: string; name: string; photo: string | null; batch: string } | null;
  test: { id: string; name: string; meta: string } | null;
  title: string;
  detail: string | null;
  note: string | null;
  type: string;
  owner: string;
  ownerKind: "me" | "teacher" | "other";
  due: string;
  timing: "overdue" | "today" | "week" | "later" | "none";
  status: Status;
  /** Set only while it is open. */
  closing: ClosingItem | null;
};

type Row = {
  id: string;
  title: string;
  type: string;
  origin: string | null;
  note: string | null;
  due_on: string | null;
  status: Status;
  close_note: string | null;
  closed_on: string | null;
  owner: PersonRow | null;
  students: { code: string; full_name: string; photo_path: string | null; batches: { name: string } } | null;
  tests: { id: string; name: string; held_on: string; owner_label: string; batches: { name: string } } | null;
  correction_requests: { decides: string } | null;
};

/** Every follow-up about my students and their tests, or about one student. Open ones by due date, closed ones newest first. */
export async function getFollowUps(code?: string): Promise<FollowUpRow[]> {
  const { supabase, person } = await requireMentor();
  let query = supabase
    .from("follow_ups")
    .select(
      `id, title, type, origin, note, due_on, status, close_note, closed_on,
       owner:people!follow_ups_owner_id_fkey (id, full_name, role, subject),
       students${code ? "!inner" : ""} (code, full_name, photo_path, batches (name)),
       tests (id, name, held_on, owner_label, batches (name)), correction_requests (decides)`,
    );
  if (code) query = query.eq("students.code", code);
  const [{ info }, result] = await Promise.all([
    getOpenWork(),
    query.order("due_on").order("title").overrideTypes<Row[], { merge: false }>(),
  ]);
  const today = info.sample_today;
  const rows = read(result, "follow-ups");
  const open = rows.filter((row) => row.status === "open");
  const closed = rows.filter((row) => row.status !== "open").sort((a, b) => b.closed_on!.localeCompare(a.closed_on!));
  return [...open, ...closed].map((row) => {
    const timing = row.due_on ? timingOf(row.due_on, today) : "none";
    const isOpen = row.status === "open";
    const student = row.students && {
      code: row.students.code,
      name: row.students.full_name,
      photo: row.students.photo_path,
      batch: row.students.batches.name,
    };
    const test = row.tests && { id: row.tests.id, name: row.tests.name, meta: `${row.tests.batches.name} · ${shortDate(row.tests.held_on)}` };
    // Several teachers can share one test, and a class teacher is not in the list of people: there is no single name.
    const owner = row.owner ? ownerName(row.owner, person.id) : (row.tests?.owner_label ?? row.correction_requests?.decides ?? "");
    return {
      id: row.id,
      student,
      test,
      closing: isOpen
        ? {
            id: row.id,
            title: row.title,
            type: row.type,
            owner,
            due: closingDue(row.due_on, today),
            late: timing === "overdue",
            callsParent: row.type === "parent_concern" && row.owner?.id === person.id,
            student,
            test,
            ownerStays: Boolean(test ?? row.correction_requests),
          }
        : null,
      title: row.title,
      detail: isOpen ? row.origin : `${row.status === "cancelled" ? "Cancelled" : "Closed"} ${shortDate(row.closed_on!)}: ${row.close_note}`,
      note: row.note,
      type: row.type,
      owner,
      ownerKind: row.owner?.id === person.id ? "me" : !row.owner || row.owner.role === "teacher" ? "teacher" : "other",
      due: !row.due_on
        ? "No date"
        : isOpen && timing === "overdue"
          ? `Overdue · ${count(daysBetween(row.due_on, today), "day")}`
          : isOpen && timing === "today"
            ? "Today"
            : shortDate(row.due_on),
      timing,
      status: row.status,
    };
  });
}
