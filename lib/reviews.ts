import "server-only";
import { addDays, daysBetween, getOpenWork, read } from "./dashboard";
import { count, monthName, shortDate } from "./format";
import { requireMentor } from "./session";
import type { Student } from "./student";

export type Decision = "attention_needed" | "no_action_now" | "more_info_needed";
export type Evidence = { label: string; value: string; source: string };
type Row = {
  id: string;
  reason: string;
  source: string;
  source_date: string;
  decision: Decision | null;
  decided_on: string | null;
  facts: Evidence[];
  students: { code: string; full_name: string; photo_path: string | null; roll_no: number; batches: { name: string } };
};
export type Review = Awaited<ReturnType<typeof getReviewList>>[number];

/** Same order as the work queue. "No action now" stays for the day it was chosen, so it can still be changed. */
export async function getReviewList() {
  const { supabase } = await requireMentor();
  const [{ info }, rows] = await Promise.all([
    getOpenWork(),
    supabase
      .from("review_items")
      .select("id, reason, source, source_date, decision, decided_on, facts, students (code, full_name, photo_path, roll_no, batches (name))")
      .order("due_on", { nullsFirst: false })
      .order("source_date")
      .order("reason")
      .overrideTypes<Row[], { merge: false }>(),
  ]);
  return read(rows, "the review list")
    .filter((row) => row.decision !== "no_action_now" || row.decided_on! >= info.sample_today)
    .map(({ students: student, decided_on, ...row }) => ({
      ...row,
      code: student.code,
      name: student.full_name,
      photo: student.photo_path,
      about: `${student.code} · ${student.batches.name} · Roll ${student.roll_no}`,
      from: `${row.source} · ${shortDate(row.source_date)}`,
      decidedOn: decided_on && shortDate(decided_on),
    }));
}

/** Marks that move less than this part of the total are called "little change". A default the institute can change. */
const littleChange = 0.03;
const seriesOf = (name: string) => name.replace(/\s*\d+$/, "");

/** The facts behind a review, made by fixed rules from the records. There is no score and no advice. */
export async function getEvidence(student: Student, review: Review): Promise<Evidence[]> {
  const { info, parents } = await getOpenWork();
  const today = info.sample_today;

  const classes = student.attendance;
  const entered = classes.map((row) => row.updated_at).sort().at(-1);
  const attendanceSource = entered ? `Class teachers · ${shortDate(entered)}` : "Class teachers";
  const recent = classes.filter((row) => row.class_date > addDays(today, -7) && row.class_date <= today);
  const absent = recent.filter((row) => row.status === "absent").map((row) => row.class_date).sort();
  const absences: Evidence = {
    label: `Absent ${dayList([...new Set(absent)])}`,
    value: `${absent.length} ${absent.length === 1 ? "class" : "classes"} · ${recent.some((row) => row.status === "leave") ? "also on leave" : "no leave applied"}`,
    source: attendanceSource,
  };
  const month: Evidence = {
    label: `Attendance in ${monthName(today)}`,
    value: classes.length ? `${classes.filter((row) => row.status === "present").length} of ${classes.length} classes` : "Pending",
    source: attendanceSource,
  };

  const results = [...student.results].sort((a, b) => b.tests.held_on.localeCompare(a.tests.held_on));
  /** One series only, such as Weekly Test 02 to 05. Test types are never mixed. */
  const marks = (type: string, full: boolean): Evidence | null => {
    const latest = results.find((row) => row.tests.type === type);
    if (!latest) return null;
    const series = results.filter((row) => seriesOf(row.tests.name) === seriesOf(latest.tests.name) && row.status === "entered").slice(0, 4);
    const max = latest.tests.max_score;
    const source = `${latest.tests.owner_label} · ${shortDate(latest.tests.held_on)}`;
    if (latest.status !== "entered" || series.length < 2)
      return {
        label: latest.tests.name,
        value: latest.status === "entered" ? `${latest.score} / ${max}` : latest.status === "missed" ? "Missed" : "Pending",
        source,
      };
    const scores = series.map((row) => row.score!).reverse();
    const steady = Math.max(...scores) - Math.min(...scores) <= max * littleChange;
    return {
      label: `${seriesOf(latest.tests.name)}s, last ${series.length}`,
      value: steady && !full ? `Little change · latest ${latest.score} / ${max}` : `${scores.join(", ")} / ${max}`,
      source,
    };
  };

  const note = [...student.observations].sort((a, b) => b.noted_on.localeCompare(a.noted_on)).at(0);
  const { person } = await requireMentor();
  const observation: Evidence | null = note
    ? {
        label: `${note.author.id === person.id ? "Your observation" : "Observation"}, ${shortDate(note.noted_on)}`,
        value: note.note,
        source: note.author.id === person.id ? "You" : note.author.full_name,
      }
    : null;
  const requests = student.correction_requests
    .filter((row) => row.status === "waiting")
    .map((row) => ({
      label: `Correction request, ${row.record}`,
      value: `Waiting ${count(daysBetween(row.requested_on, today), "day")}`,
      source: row.decides,
    }));
  const parent = parents.find((row) => row.student_id === student.id);
  const neverContacted: Evidence | null =
    parent && !parent.last_contact_on ? { label: "Parent contact", value: `Never · joined ${shortDate(student.joined_on)}`, source: "Contact log" } : null;

  // The reason for the review comes first.
  const unit = review.source === "Results" && /unit test/i.test(review.reason);
  const first =
    review.source === "Attendance"
      ? [absent.length ? absences : null]
      : review.source === "Results"
        ? [marks(unit ? "unit" : "weekly", true)]
        : review.source === "Your observation"
          ? [observation]
          : [];
  const rest = [...review.facts, month, review.source === "Results" && !unit ? null : marks("weekly", false), ...requests, observation, neverContacted];
  const rows = [...new Set([...first, ...rest])].filter((row) => row !== null);
  if (!observation && rows.length < 4) rows.push({ label: "Your observation", value: "None recorded", source: "You" });
  return rows;
}

/** 10, 11 and 12 Dec */
function dayList(days: string[]) {
  const names = days.map((day, i) => (days[i + 1]?.slice(0, 7) === day.slice(0, 7) ? shortDate(day).slice(0, 2) : shortDate(day)));
  return new Intl.ListFormat("en-GB").format(names);
}
