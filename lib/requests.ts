import "server-only";
import { addDays, daysBetween, getOpenWork, ownerName, read } from "./dashboard";
import { count, dueDate, shortDate } from "./format";
import { requireMentor } from "./session";

type Request = {
  id: string;
  record: string;
  problem: string;
  decides: string;
  status: "waiting" | "accepted" | "rejected";
  decision_note: string | null;
  requested_on: string;
  students: { code: string; full_name: string; photo_path: string | null; batches: { name: string } };
  follow_ups: { title: string; due_on: string | null; status: string }[];
};

/** How many requests still wait for a teacher. Shown on the tab. */
export async function countWaiting() {
  const { supabase } = await requireMentor();
  const { count: waiting, error } = await supabase
    .from("correction_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "waiting");
  if (error) throw new Error(`Could not count the correction requests: ${error.message}`);
  return waiting ?? 0;
}

const asSentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);

/** "Weekly Test 05 · Chemistry" is a mark. "Attendance · 08 Dec" is a class. */
function whatToDo(record: string) {
  const [first, ...rest] = record.split(" · ");
  return first === "Attendance" ? `Check attendance for ${rest.join(", ")}` : `Check the ${[first, ...rest].join(" ")} mark`;
}

/** What was reported and how long it waits, ready to change. */
function startNote(name: string, problem: string, waiting: string) {
  const says = problem.match(/^Says (.+?), shows (.+)$/);
  const reported = says ? `${name.split(" ")[0]} says ${says[1]}, the record shows ${says[2]}` : problem.slice(0, 1900);
  return `${asSentence(reported)} ${waiting}.`;
}

/** Every wrong record reported for my students. Waiting ones come first, and then the newest. */
export async function getRequests() {
  const { supabase } = await requireMentor();
  const [{ info }, result] = await Promise.all([
    getOpenWork(),
    supabase
      .from("correction_requests")
      .select(
        `id, record, problem, decides, status, decision_note, requested_on,
         students (code, full_name, photo_path, batches (name)), follow_ups (title, due_on, status)`,
      )
      .order("requested_on", { ascending: false })
      .order("created_at", { ascending: false })
      .overrideTypes<Request[], { merge: false }>(),
  ]);
  const today = info.sample_today;
  const all = read(result, "the correction requests");
  const sorted = [...all.filter((row) => row.status === "waiting"), ...all.filter((row) => row.status !== "waiting")];
  return {
    today,
    days: [
      { value: addDays(today, 1), label: "Tomorrow" },
      { value: addDays(today, 2), label: dueDate(addDays(today, 2)) },
    ],
    rows: sorted.map(({ id, record, problem, decides, status, decision_note, requested_on, students: student, follow_ups }) => {
      const days = daysBetween(requested_on, today);
      const waiting = days > 0 ? `Waiting ${count(days, "day")}` : "Sent today";
      const open = follow_ups.find((row) => row.status === "open");
      return {
        id,
        student: { code: student.code, name: student.full_name, photo: student.photo_path, batch: student.batches.name },
        record,
        problem,
        decides,
        status,
        tag:
          status === "waiting"
            ? waiting
            : status === "accepted"
              ? ["Accepted", lower(decision_note)].filter(Boolean).join(" · ")
              : ["Rejected", lower(decision_note)].filter(Boolean).join(": "),
        /** Only a waiting request can be followed up. */
        start: status === "waiting" ? { title: whatToDo(record).slice(0, 200), note: startNote(student.full_name, problem, waiting) } : null,
        asked: open ? { title: open.title, due: open.due_on ? `due ${shortDate(open.due_on)}` : "no due date" } : null,
      };
    }),
  };
}
const lower = (text: string | null) => text && text[0].toLowerCase() + text.slice(1);

export type RequestRow = Awaited<ReturnType<typeof getRequests>>["rows"][number];

/** "Ravi (Chemistry)" is a person who can own a follow-up. "Class teacher" is not. */
export function whoDecides(decides: string, staff: { id: string; full_name: string; subject: string | null }[]) {
  return staff.find((row) => ownerName(row, "") === decides)?.id ?? null;
}
