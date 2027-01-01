import "server-only";
import { addDays } from "./dashboard";
import { count, dateTime, longDate, shortDate } from "./format";
import { getInfo } from "./onboarding";
import { getAttendance } from "./records";
import { littleChange } from "./reviews";
import { requireMentor } from "./session";
import type { Student } from "./student";

export type Check = { name: string; tag: string; good: boolean };
export type Section = { title: string; lines: string[] };
export type Report = {
  key: string;
  /** In the list of periods. */
  choice: string;
  /** On the report. */
  dates: string;
  checks: Check[];
  sections: Section[];
};
type Result = Student["results"][number];

const none = "Not available for this period";
const types = [
  { type: "weekly", check: "Weekly tests", title: "Weekly tests" },
  { type: "unit", check: "Unit tests", title: "Unit tests" },
  { type: "mock", check: "Mock tests", title: "Mock tests" },
  { type: "dpp", check: "DPP", title: "DPP practice" },
];
const subjectOrder = ["Physics", "Chemistry", "Biology", "Maths"];

/** A missing mark is always a word. It is never left out and never 0. */
function marks({ status, score, subject_scores, tests }: Result, withSubjects: boolean) {
  if (status !== "entered") return status === "missed" ? "Missed" : "Pending";
  const subjects = subjectOrder.filter((name) => name in (subject_scores ?? {})).map((name) => `${name} ${subject_scores![name]}`);
  return `${score} / ${tests.max_score}${withSubjects && subjects.length > 1 ? ` · ${subjects.join(", ")}` : ""}`;
}

/** The same report for each period the mentor can choose. Fixed rules only: it repeats the records and adds no opinion. */
export async function getReports(student: Student) {
  const { supabase, person } = await requireMentor();
  const [info, attendance] = await Promise.all([getInfo(supabase), getAttendance(student)]);
  const today = info.sample_today;
  const results = [...student.results].sort((a, b) => b.tests.held_on.localeCompare(a.tests.held_on));
  const year = (value: string) => value.slice(0, 4);
  const monthStart = `${today.slice(0, 7)}-01`;
  const monthAgo = addDays(today, -29);
  const day = (value: string) => shortDate(value).replace(/^0/, "");
  const fromYear = (from: string) => (year(from) === year(today) ? "" : ` ${year(from)}`);
  // 1 Dec – 15 Dec 2025 in the list, and 1–15 December 2025 on the report.
  const short = (from: string) => `${day(from)}${fromYear(from)} – ${day(today)} ${year(today)}`;
  const long = (from: string) =>
    `${from.slice(0, 7) === today.slice(0, 7) ? `${Number(from.slice(8))}–` : `${longDate(from)}${fromYear(from)} – `}${longDate(today)} ${year(today)}`;

  const periods = [
    { key: "month", from: monthStart, choice: short(monthStart), dates: long(monthStart) },
    { key: "30-days", from: monthAgo, choice: `Last 30 days · ${short(monthAgo)}`, dates: long(monthAgo) },
    {
      key: "term",
      from: "",
      choice: `This term · until ${day(today)} ${year(today)}`,
      dates: `This term, until ${longDate(today)} ${year(today)}`,
    },
  ];

  const reports = periods.map(({ key, from, choice, dates }, i): Report => {
    const classes = attendance.periods[i];
    const inPeriod = (type: string) => results.filter((row) => row.tests.type === type && row.tests.held_on >= from && row.tests.held_on <= today);
    const weekly = inPeriod("weekly");
    // Weekly tests are compared with the last 4, also when some are older than the period.
    const lastWeekly = results.filter((row) => row.tests.type === "weekly").slice(0, 4).reverse();
    const scores = lastWeekly.flatMap((row) => (row.status === "entered" ? [row.score!] : []));
    const change = scores.length ? scores.at(-1)! - scores[0] : 0;
    const trend =
      scores.length < 3
        ? "too few for a trend"
        : Math.abs(change) <= lastWeekly[0].tests.max_score * littleChange
          ? "little change"
          : change > 0
            ? "rising"
            : "falling";

    const checks: Check[] = [
      classes.held
        ? { name: "Attendance", tag: "Complete", good: true }
        : { name: "Attendance", tag: "Not entered yet", good: false },
      ...types.map(({ type, check }): Check => {
        const rows = inPeriod(type);
        const how = (status: Result["status"]) => rows.filter((row) => row.status === status).length;
        const entered = type === "weekly" && rows.length ? scores.length : how("entered");
        const gaps = [how("pending") && `${how("pending")} pending`, how("missed") && `${how("missed")} missed`].filter(Boolean).join(" · ");
        if (!rows.length) return { name: check, tag: "Not available", good: false };
        if (gaps) return { name: check, tag: gaps, good: false };
        if (entered < 3) return { name: check, tag: `Only ${count(entered, "result")} · no trend`, good: false };
        return { name: check, tag: "Complete", good: true };
      }),
    ];

    const sections: Section[] = [
      {
        title: "Attendance",
        lines: [
          classes.held
            ? `${classes.present} of ${classes.held} ${classes.held === 1 ? "class" : "classes"} present · ${classes.absent} absent`
            : "Pending, not entered yet",
        ],
      },
      weekly.length
        ? { title: `${weekly[0].tests.name} (${shortDate(weekly[0].tests.held_on)})`, lines: [marks(weekly[0], true)] }
        : { title: "Weekly tests", lines: [none] },
      ...(weekly.length && lastWeekly.length > 1
        ? [
            {
              title: `Weekly tests, last ${lastWeekly.length}`,
              lines: [`${lastWeekly.map((row) => (row.status === "entered" ? row.score : marks(row, false))).join(", ")} · ${trend}`],
            },
          ]
        : []),
      ...types.slice(1).map(({ type, title }) => {
        const rows = inPeriod(type);
        return { title, lines: rows.length ? rows.map((row) => `${row.tests.name} (${shortDate(row.tests.held_on)}): ${marks(row, false)}`) : [none] };
      }),
    ];
    return { key, choice, dates, checks, sections };
  });
  return {
    reports,
    foot: `Prepared by ${person.full_name}, mentor. Data as of ${dateTime(info.data_updated_at)}. Missing data is not counted as zero.`,
    file: `${student.full_name.trim().replace(/[^A-Za-z0-9]+/g, "-")}-progress-report-${today}.pdf`,
  };
}
