import "server-only";
import { addDays, getOpenWork, read } from "./dashboard";
import { count, dateTime, dueDate, shortDate } from "./format";
import { requireMentor } from "./session";

export type TestStatus = "Complete" | "Partial" | "Pending";
export type TestRow = {
  id: string;
  name: string;
  type: string;
  batch: string;
  date: string;
  entered: string;
  status: TestStatus;
  owner: string;
};

type Test = {
  id: string;
  name: string;
  type: string;
  held_on: string;
  max_score: number;
  entered_count: number;
  expected_count: number;
  absent_count: number;
  owner_label: string;
  updated_on: string | null;
  batches: { name: string };
  owner: { id: string; full_name: string; subject: string | null } | null;
};

const columns = `id, name, type, held_on, max_score, entered_count, expected_count, absent_count, owner_label, updated_on,
  batches (name), owner:people (id, full_name, subject)`;

const statusOf = (test: Test): TestStatus =>
  test.entered_count >= test.expected_count ? "Complete" : test.entered_count ? "Partial" : "Pending";

/** Every test of my batches, newest first. */
export async function getTests() {
  const { supabase } = await requireMentor();
  const [{ info }, tests] = await Promise.all([
    getOpenWork(),
    supabase.from("tests").select(columns).order("held_on", { ascending: false }).overrideTypes<Test[], { merge: false }>(),
  ]);
  const order = ["NEET", "JEE"];
  const byBatch = (a: string, b: string) => order.indexOf(a.split(" ")[0]) - order.indexOf(b.split(" ")[0]) || a.localeCompare(b);
  const all = read(tests, "tests").sort(
    (a, b) => b.held_on.localeCompare(a.held_on) || a.name.localeCompare(b.name) || byBatch(a.batches.name, b.batches.name),
  );
  return {
    updated: dateTime(info.data_updated_at),
    batches: [...new Set(all.map((test) => test.batches.name))].sort(byBatch),
    rows: all.map(
      (test): TestRow => ({
        id: test.id,
        name: test.name,
        type: test.type,
        batch: test.batches.name,
        date: shortDate(test.held_on),
        entered: `${test.entered_count} / ${test.expected_count}${test.absent_count ? ` · ${test.absent_count} absent` : ""}`,
        status: statusOf(test),
        owner: test.owner_label,
      }),
    ),
  };
}

export type ResultRow = {
  code: string;
  name: string;
  photo: string | null;
  marks: string;
  status: "Entered" | "Pending" | "Missed";
  updated: string;
};
type Result = {
  status: "entered" | "pending" | "missed";
  score: number | null;
  entered_by: string | null;
  updated_on: string | null;
  students: { id: string; code: string; full_name: string; photo_path: string | null };
};

const longType: Record<string, string> = { weekly: "Weekly test", unit: "Unit test", mock: "Mock test", dpp: "DPP" };
const fewest = 5;

/** One test with the marks of my own students. Null when it does not exist or belongs to another mentor's batch. */
export async function getTest(id: string) {
  const { supabase, person } = await requireMentor();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [work, found, results, requests] = await Promise.all([
    getOpenWork(),
    supabase.from("tests").select(columns).eq("id", id).maybeSingle().overrideTypes<Test, { merge: false }>(),
    supabase
      .from("results")
      .select("status, score, entered_by, updated_on, students (id, code, full_name, photo_path)")
      .eq("test_id", id)
      .overrideTypes<Result[], { merge: false }>(),
    supabase
      .from("follow_ups")
      .select("title, due_on")
      .eq("test_id", id)
      .eq("type", "results")
      .eq("status", "open")
      .overrideTypes<{ title: string; due_on: string | null }[], { merge: false }>(),
  ]);
  if (found.error) throw new Error(`Could not read the test: ${found.error.message}`);
  const test = found.data;
  if (!test) return null;

  const open = new Set(
    [...work.reviews, ...work.followUps, ...work.parentsDue].flatMap((row) => (row.student_id ? [row.student_id] : [])),
  );
  const all = read(results, "the marks").sort((a, b) => a.students.full_name.localeCompare(b.students.full_name));
  const rows = all.map(
    ({ status, score, entered_by, updated_on, students: student }): ResultRow => ({
      code: student.code,
      name: student.full_name,
      photo: student.photo_path,
      marks: status === "entered" ? `${score} / ${test.max_score}` : status === "missed" ? "Missed" : "Pending",
      status: status === "entered" ? "Entered" : status === "missed" ? "Missed" : "Pending",
      updated:
        status === "entered"
          ? [updated_on && shortDate(updated_on), entered_by].filter(Boolean).join(" · ")
          : status === "missed"
            ? `Absent on ${shortDate(test.held_on)}`
            : "Not entered yet",
    }),
  );
  // Students with open work come first. Without any, the first few from A to Z.
  const busy = all.flatMap((row, i) => (open.has(row.students.id) ? [rows[i]] : []));

  const status = statusOf(test);
  const missing = test.expected_count - test.entered_count;
  const teacher = test.owner && test.owner.id !== person.id ? test.owner : null;
  const owner = teacher?.subject ? `${teacher.full_name} (${teacher.subject} teacher)` : (teacher?.full_name ?? test.owner_label);
  const asks = "Asking adds a follow-up and sends no message.";
  const [request] = read(requests, "what was asked");
  const today = work.info.sample_today;
  return {
    id: test.id,
    name: test.name,
    batch: test.batches.name,
    meta: `${test.batches.name} · ${shortDate(test.held_on)} · ${longType[test.type] ?? test.type} · out of ${test.max_score}`,
    status,
    tag: `${status} · ${test.entered_count} / ${test.expected_count} entered`,
    share: test.entered_count / Math.max(test.expected_count, 1),
    detail:
      status === "Complete"
        ? `All marks are in. Entered by ${teacher ? owner : owner.toLowerCase()}${test.updated_on ? `, updated ${shortDate(test.updated_on)}` : ""}.`
        : `${status === "Pending" ? "No marks entered yet" : `${count(missing, "mark")} pending`}. ${owner} ${teacher ? "enters" : "enter"} ${missing === 1 ? "it" : "them"}. ${asks}`,
    rows,
    first: busy.length ? busy : rows.slice(0, fewest),
    ask:
      status === "Complete"
        ? null
        : {
            id: test.id,
            about: `${test.name} · ${test.batches.name} · ${status === "Pending" ? "no marks entered" : `${count(missing, "mark")} pending`}`,
            title:
              status === "Pending"
                ? `Enter the ${test.name} marks`
                : `Enter the remaining ${missing} ${teacher?.subject ? `${teacher.subject} ` : ""}${missing === 1 ? "mark" : "marks"}`,
            owner,
            speakTo: teacher?.full_name ?? "the teachers",
            today,
            days: [
              { value: addDays(today, 1), label: "Tomorrow" },
              { value: addDays(today, 2), label: dueDate(addDays(today, 2)) },
            ],
            asked: request ? { title: request.title, due: request.due_on ? `due ${dueDate(request.due_on)}` : "no due date" } : null,
          },
  };
}

export type Ask = NonNullable<NonNullable<Awaited<ReturnType<typeof getTest>>>["ask"]>;
