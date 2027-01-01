import "server-only";
import { addDays, read } from "./dashboard";
import { dateTime, monthName, shortDate } from "./format";
import { getInfo } from "./onboarding";
import { littleChange } from "./reviews";
import { requireMentor } from "./session";
import type { Student } from "./student";

type ClassRow = { class_date: string; class_no: number; status: "present" | "absent" | "leave"; entered_by: string; updated_at: string };
export type Period = Awaited<ReturnType<typeof getAttendance>>["periods"][number];

/** Classes of this month, the last 30 days and this term. Leave applied is an absence the student asked for first. */
export async function getAttendance(student: Student) {
  const { supabase } = await requireMentor();
  const { sample_today: today } = await getInfo(supabase);
  const [classRows, termRow] = await Promise.all([
    supabase
      .from("attendance")
      .select("class_date, class_no, status, entered_by, updated_at")
      .eq("student_id", student.id)
      .gt("class_date", addDays(today, -30))
      .order("class_date")
      .order("class_no")
      .overrideTypes<ClassRow[], { merge: false }>(),
    supabase
      .from("students")
      .select("term_before")
      .eq("id", student.id)
      .overrideTypes<{ term_before: { held: number; absent: number; leave: number } | null }[], { merge: false }>(),
  ]);
  const classes = read(classRows, "attendance");
  // Classes older than 30 days are kept as totals only.
  const before = read(termRow, "the term totals")[0]?.term_before ?? { held: 0, absent: 0, leave: 0 };

  const period = (name: string, inWords: string, rows: ClassRow[], earlier = { held: 0, absent: 0, leave: 0 }) => {
    const absences = rows.filter((row) => row.status !== "present").reverse();
    const held = rows.length + earlier.held;
    const absent = absences.length + earlier.absent;
    return {
      name,
      inWords,
      held,
      absent,
      present: held - absent,
      leave: rows.filter((row) => row.status === "leave").length + earlier.leave,
      boxes: held <= 30 ? rows.map((row) => ({ label: `${shortDate(row.class_date)}: ${row.status === "present" ? "present" : "absent"}`, present: row.status === "present" })) : null,
      absences: absences.map((row) => ({
        id: `${row.class_date}:${row.class_no}`,
        date: shortDate(row.class_date),
        leave: row.status === "leave" ? "Leave applied" : "No leave applied",
        by: row.entered_by,
        updated: dateTime(row.updated_at),
      })),
    };
  };
  const month = monthName(today);
  const days = classes.map((row) => row.class_date);
  return {
    updated: classes.length ? dateTime(classes.map((row) => row.updated_at).sort().at(-1)!) : null,
    periods: [
      period(month, `in ${month}`, classes.filter((row) => row.class_date.startsWith(today.slice(0, 7)))),
      period("Last 30 days", "in the last 30 days", classes),
      period("This term", "this term", classes, before),
    ],
    // Every stored class can be reported. Absences come first, because they are reported most.
    records: [...classes]
      .reverse()
      .sort((a, b) => Number(a.status === "present") - Number(b.status === "present"))
      .map((row) => ({
        value: `${row.class_date}:${row.class_no}`,
        label: `${recordName(row, days.filter((day) => day === row.class_date).length > 1)} · ${row.status === "present" ? "Present" : "Absent"}`,
      })),
  };
}

/** The class number is written only on days with more than one class. */
export const recordName = (row: { class_date: string; class_no: number }, several: boolean) =>
  `Attendance · ${shortDate(row.class_date)}${several ? ` · class ${row.class_no}` : ""}`;

const types = [
  { type: "weekly", chip: "Weekly", title: "Weekly tests", one: "Weekly Test" },
  { type: "unit", chip: "Unit", title: "Unit tests", one: "Unit Test" },
  { type: "mock", chip: "Mock", title: "Mock tests", one: "Mock Test" },
  { type: "dpp", chip: "DPP", title: "Daily practice (DPP)", one: "DPP" },
];
const subjectOrder = ["Physics", "Chemistry", "Biology", "Maths"];
const statusName = { entered: "Complete", missed: "Missed", pending: "Pending" };
export type TestType = ReturnType<typeof getPerformance>[number];

/** Results by test type. Types are never mixed, and a trend needs at least 3 results. */
export function getPerformance(student: Student) {
  return types.map(({ type, chip, title, one }) => {
    const rows = student.results.filter((row) => row.tests.type === type).sort((a, b) => b.tests.held_on.localeCompare(a.tests.held_on));
    const max = rows[0]?.tests.max_score ?? 0;
    const entered = rows.filter((row) => row.status === "entered");
    const subjects = subjectOrder.filter((name) => rows.some((row) => name in (row.subject_scores ?? {})));
    const bySubject = type === "unit";
    const mixed = bySubject && subjects.length > 1;
    const short = (name: string) => (type === "weekly" ? name.replace("Weekly ", "") : name.replace("Unit Test", "UT"));

    const last = mixed ? [] : entered.slice(0, 4).reverse();
    const trend = last.length >= 3;
    const scores = last.map((row) => row.score!);
    const [low, high] = [Math.min(...scores), Math.max(...scores)];
    const change = trend ? scores.at(-1)! - scores[0] : 0;
    const steady = Math.abs(change) <= max * littleChange;
    const results = (n: number) => `${n} result${n === 1 ? "" : "s"}`;
    const across = `across ${last.length} ${one}s`;

    return {
      type,
      chip: `${chip} (${rows.length})`,
      title,
      about: !rows.length
        ? type === "dpp"
          ? "Practice results recorded by subject teachers"
          : "Results recorded by subject teachers"
        : `Marks out of ${max} · ${mixed ? "different subjects are not compared" : `compared only with other ${bySubject && subjects[0] ? `${subjects[0]} ` : ""}${one}s`}`,
      tag: !rows.length
        ? "Not available"
        : trend
          ? `${steady ? "Little change" : change > 0 ? "Improving" : "Declining"} · last ${results(last.length)}`
          : `No trend · ${results(entered.length)}`,
      good: trend && !steady && change > 0,
      headline: !trend
        ? "No trend yet"
        : steady
          ? high === low
            ? "Stayed the same"
            : `Stayed within ${high - low} marks`
          : `${change > 0 ? "Up" : "Down"} ${Math.abs(change)} marks since ${short(last[0].tests.name)}`,
      detail: !trend
        ? entered.length === 0
          ? rows.some((row) => row.status === "pending")
            ? "No marks entered yet"
            : "Test missed, so there are no marks"
          : mixed
            ? `${results(entered.length)} in different subjects`
            : `${results(entered.length)}. A trend needs at least 3`
        : steady
          ? `Lowest ${low}, highest ${high} ${across}`
          : `${scores[0]} to ${scores.at(-1)} ${across}`,
      empty: type === "dpp" ? "No DPP results recorded for this student" : `No ${one} results recorded for this student`,
      wide: type !== "weekly",
      bars: rows
        .slice(0, 4)
        .reverse()
        .map((row, i, all) => ({
          name: short(row.tests.name),
          value: row.status === "entered" ? String(row.score) : statusName[row.status],
          // Height in rem. Bars start at 0, so they never make a small change look big.
          height: row.status === "entered" ? (row.score! / row.tests.max_score) * (max > 100 ? 10 : 7.5) : 0,
          latest: trend && i === all.length - 1,
        })),
      columns: bySubject
        ? [`Marks / ${max}`, "Subject"]
        : [
            `${subjects.length > 1 ? "Total" : "Marks"} / ${max}`,
            ...(subjects.length > 1
              ? subjects.map((name) => `${name} / ${!subjects.includes("Biology") ? max / subjects.length : name === "Biology" ? max / 2 : max / 4}`)
              : []),
          ],
      rows: rows.map((row) => ({
        name: row.tests.name,
        date: shortDate(row.tests.held_on),
        cells: [
          row.status === "entered" ? String(row.score) : "–",
          ...(bySubject
            ? [Object.keys(row.subject_scores ?? {})[0] ?? row.tests.name.split(" ")[0]]
            : subjects.length > 1
              ? subjects.map((name) => String(row.subject_scores?.[name] ?? "–"))
              : []),
        ],
        accuracy: row.accuracy === null ? "–" : `${row.accuracy}%`,
        status: statusName[row.status],
      })),
    };
  });
}
