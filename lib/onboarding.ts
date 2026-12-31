import "server-only";
import type { createClient } from "./supabase/server";
import { channelName, dateTime, dueDate, monthName, shortDate } from "./format";

type Supabase = Awaited<ReturnType<typeof createClient>>;
type StudentRow = { id: string; code: string; full_name: string; photo_path: string | null; batches: { name: string; exam: string } };

export type Student = { code: string; name: string; photo: string | null };
export type Batch = { name: string; students: Student[] };
export type SampleRecord = Student & { batch: string; rows: { label: string; source: string; value: string | null }[] };
export type QueueItem = Student & { reason: string; due: string; timing: "overdue" | "today" | "later" };

function read<T>({ data, error }: { data: T | null; error: { message: string } | null }, what: string): T {
  if (error || data === null) throw new Error(`Could not read ${what}: ${error?.message ?? "nothing came back"}`);
  return data;
}

const toStudent = (row: StudentRow): Student => ({ code: row.code, name: row.full_name, photo: row.photo_path });

async function getStudents(supabase: Supabase) {
  return read(
    await supabase
      .from("students")
      .select("id, code, full_name, photo_path, batches (name, exam)")
      .order("full_name")
      .overrideTypes<StudentRow[], { merge: false }>(),
    "students",
  );
}

export async function getInfo(supabase: Supabase) {
  return read(
    await supabase
      .from("app_info")
      .select("sample_today, data_updated_at, parent_update_weeks")
      .single<{ sample_today: string; data_updated_at: string; parent_update_weeks: number }>(),
    "the sample day",
  );
}

/** Batches with NEET first, students A to Z. Never ordered by marks. */
export async function getMyBatches(supabase: Supabase): Promise<Batch[]> {
  const groups = new Map<string, Batch & { exam: string }>();
  for (const row of await getStudents(supabase)) {
    const { name, exam } = row.batches;
    if (!groups.has(name)) groups.set(name, { name, exam, students: [] });
    groups.get(name)!.students.push(toStudent(row));
  }
  return [...groups.values()]
    .sort((a, b) => b.exam.localeCompare(a.exam) || a.name.localeCompare(b.name))
    .map(({ name, students }) => ({ name, students }));
}

async function getQueueRows(supabase: Supabase) {
  type Row = { student_id: string | null; kind: string; title: string; due_on: string | null; timing: string; days_overdue: number | null };
  return read(
    await supabase
      .from("work_queue")
      .select("student_id, kind, title, due_on, timing, days_overdue")
      .order("position")
      .overrideTypes<Row[], { merge: false }>(),
    "the work queue",
  );
}

export async function getQueue(supabase: Supabase): Promise<{ total: number; items: QueueItem[] }> {
  const [rows, students, info] = await Promise.all([getQueueRows(supabase), getStudents(supabase), getInfo(supabase)]);
  const byId = new Map(students.map((student) => [student.id, student]));
  const items = rows.flatMap((row): QueueItem[] => {
    const student = row.student_id ? byId.get(row.student_id) : undefined;
    if (!student) return [];
    const days = row.days_overdue ?? 0;
    return [
      {
        ...toStudent(student),
        reason: row.kind === "parent_update" ? `${row.title} · ${info.parent_update_weeks}-week cycle` : row.title,
        due:
          row.timing === "overdue"
            ? `Overdue · ${days} day${days === 1 ? "" : "s"}`
            : row.timing === "today"
              ? "Today"
              : row.due_on
                ? dueDate(row.due_on)
                : "This week",
        timing: row.timing === "overdue" || row.timing === "today" ? row.timing : "later",
      },
    ];
  });
  return { total: rows.length, items: items.slice(0, 4) };
}

/** The first student in the queue, shown as an example of one full record. */
export async function getSampleRecord(supabase: Supabase): Promise<SampleRecord | null> {
  const [rows, students, info] = await Promise.all([getQueueRows(supabase), getStudents(supabase), getInfo(supabase)]);
  const firstId = rows.find((row) => row.student_id)?.student_id;
  const student = students.find((row) => row.id === firstId) ?? students[0];
  if (!student) return null;

  const [classes, results, contact] = await Promise.all([
    supabase
      .from("attendance")
      .select("status")
      .eq("student_id", student.id)
      .gte("class_date", `${info.sample_today.slice(0, 7)}-01`)
      .overrideTypes<{ status: string }[], { merge: false }>(),
    supabase
      .from("results")
      .select("status, score, tests!inner (name, type, held_on, max_score, owner_label)")
      .eq("student_id", student.id)
      .eq("tests.type", "weekly")
      .overrideTypes<
        { status: string; score: number | null; tests: { name: string; held_on: string; max_score: number; owner_label: string } }[],
        { merge: false }
      >(),
    supabase
      .from("parent_updates")
      .select("last_contact_on, last_channel")
      .eq("student_id", student.id)
      .single<{ last_contact_on: string | null; last_channel: string | null }>(),
  ]);

  const held = read(classes, "attendance");
  const present = held.filter((row) => row.status === "present").length;
  const weekly = read(results, "results").sort((a, b) => b.tests.held_on.localeCompare(a.tests.held_on))[0];
  const last = read(contact, "parent contact");

  return {
    ...toStudent(student),
    batch: student.batches.name,
    rows: [
      {
        label: `Attendance · ${monthName(info.sample_today)}`,
        source: `Class teachers · ${dateTime(info.data_updated_at)}`,
        value: held.length ? `${present} / ${held.length} classes` : null,
      },
      {
        label: weekly?.tests.name ?? "Weekly test",
        source: weekly ? `${weekly.tests.owner_label} · ${shortDate(weekly.tests.held_on)}` : "Not received yet",
        value:
          weekly?.score != null ? `${weekly.score} / ${weekly.tests.max_score}` : weekly?.status === "missed" ? "Missed" : null,
      },
      {
        label: "Last parent contact",
        source: "Logged by you",
        value: last.last_contact_on
          ? `${shortDate(last.last_contact_on)} · ${channelName[last.last_channel ?? ""] ?? "Contact"}`
          : "Not contacted yet",
      },
    ],
  };
}
