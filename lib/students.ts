import "server-only";
import { cache } from "react";
import { daysBetween, getOpenWork, read, typeName } from "./dashboard";
import { channelName, dateTime, dueDate, monthName, shortDate } from "./format";
import { requireMentor } from "./session";

type Row = {
  id: string;
  code: string;
  full_name: string;
  roll_no: number;
  joined_on: string;
  photo_path: string | null;
  batches: { name: string; exam: string };
};
type Summary = {
  student_id: string;
  present: number;
  held: number;
  test_held_on: string | null;
  test_status: "entered" | "missed" | "pending" | null;
  score: number | null;
  max_score: number | null;
};
type Queued = { student_id: string; kind: "review" | "follow_up" | "parent_update"; title: string; due_on: string | null; timing: string };

export type StudentRow = {
  code: string;
  name: string;
  photo: string | null;
  batch: string;
  roll: number;
  attendance: string;
  test: { value: string; note: string };
  contact: { value: string; note: string };
  open: number;
  status: { text: string; tone: "review" | "overdue" | "plain" } | null;
};

/** The one most urgent thing for a student, from the same work queue as the dashboard. */
function statusOf(row: Queued, today: string): NonNullable<StudentRow["status"]> {
  if (row.kind === "review") return { text: "To review", tone: "review" };
  const late = row.timing === "overdue";
  // In the next six days the weekday is enough. Later needs the date.
  const day =
    row.due_on &&
    (row.due_on === today ? "today" : daysBetween(today, row.due_on) < 7 ? dueDate(row.due_on).slice(0, 3) : shortDate(row.due_on));
  if (row.kind === "parent_update")
    return late ? { text: "Update overdue", tone: "overdue" } : { text: day ? `Update ${day}` : "First update due", tone: "plain" };
  if (late) return { text: "Follow-up overdue", tone: "overdue" };
  const what = /^make-up/i.test(row.title) ? "Make-up" : /session/i.test(row.title) ? "Session" : "Follow-up";
  return { text: day ? `${what} ${day}` : `${what} open`, tone: "plain" };
}

/** All assigned students. Open work first, then A to Z. Never ordered by marks. */
export const getStudentList = cache(async () => {
  const { supabase } = await requireMentor();
  const [work, students, summaries, queue] = await Promise.all([
    getOpenWork(),
    supabase
      .from("students")
      .select("id, code, full_name, roll_no, joined_on, photo_path, batches (name, exam)")
      .order("full_name")
      .overrideTypes<Row[], { merge: false }>(),
    supabase.from("student_summary").select("*").overrideTypes<Summary[], { merge: false }>(),
    supabase
      .from("work_queue")
      .select("student_id, kind, title, due_on, timing")
      .not("student_id", "is", null)
      .overrideTypes<Queued[], { merge: false }>(),
  ]);
  const { info, followUps, parents } = work;
  const summaryOf = new Map(read(summaries, "student records").map((row) => [row.student_id, row]));
  const queuedOf = new Map(read(queue, "the work queue").map((row) => [row.student_id, row]));
  const parentOf = new Map(parents.map((row) => [row.student_id, row]));
  const all = read(students, "students");

  const rows = all.map((student): StudentRow => {
    const summary = summaryOf.get(student.id);
    const parent = parentOf.get(student.id);
    const queued = queuedOf.get(student.id);
    return {
      code: student.code,
      name: student.full_name,
      photo: student.photo_path,
      batch: student.batches.name,
      roll: student.roll_no,
      attendance: summary?.held ? `${summary.present} / ${summary.held}` : "Pending",
      test: {
        value: summary?.test_status === "entered" ? `${summary.score} / ${summary.max_score}` : summary?.test_status === "missed" ? "Missed" : "Pending",
        note: summary?.test_held_on ? `${typeName.weekly} · ${shortDate(summary.test_held_on)}` : "Not received yet",
      },
      contact: parent?.last_contact_on
        ? { value: shortDate(parent.last_contact_on), note: channelName[parent.last_channel ?? ""] ?? "Contact" }
        : { value: "Never", note: `Joined ${shortDate(student.joined_on)}` },
      open: followUps.filter((row) => row.student_id === student.id).length,
      status: queued ? statusOf(queued, info.sample_today) : null,
    };
  });
  const byBatch = new Map<string, { name: string; exam: string; count: number }>();
  for (const { batches } of all) {
    const batch = byBatch.get(batches.name) ?? { ...batches, count: 0 };
    byBatch.set(batches.name, { ...batch, count: batch.count + 1 });
  }
  return {
    // The sort is stable, so each half stays A to Z.
    rows: rows.sort((a, b) => Number(!a.status) - Number(!b.status)),
    batches: [...byBatch.values()].sort((a, b) => b.exam.localeCompare(a.exam) || a.name.localeCompare(b.name)),
    month: monthName(info.sample_today).slice(0, 3),
    updated: dateTime(info.data_updated_at),
  };
});

export type StudentList = Awaited<ReturnType<typeof getStudentList>>;

/** Assigned students by name, ID or roll number, and tests by name. */
export async function search(query: string) {
  const words = query.toLowerCase();
  const { supabase } = await requireMentor();
  const [{ rows, month }, tests] = await Promise.all([
    getStudentList(),
    supabase
      .from("tests")
      .select("id, name, held_on, entered_count, expected_count, batches (name)")
      .order("held_on", { ascending: false })
      .overrideTypes<{ id: string; name: string; held_on: string; entered_count: number; expected_count: number; batches: { name: string } }[], { merge: false }>(),
  ]);
  return {
    month,
    students: rows.filter(
      (row) => row.name.toLowerCase().includes(words) || row.code.toLowerCase().includes(words) || String(row.roll) === words,
    ),
    tests: read(tests, "tests")
      .filter((test) => `${test.name} ${test.batches.name}`.toLowerCase().includes(words))
      .map((test) => ({
        id: test.id,
        name: test.name,
        note: `${test.batches.name} · ${shortDate(test.held_on)}`,
        results:
          test.entered_count === 0
            ? "Pending, not entered yet"
            : test.entered_count < test.expected_count
              ? `${test.entered_count} / ${test.expected_count} entered`
              : "All marks entered",
      })),
  };
}
