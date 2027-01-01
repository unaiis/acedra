import "server-only";
import { cache } from "react";
import type { ClosingItem } from "@/components/close-follow-up";
import type { Guardian } from "@/components/log-contact";
import { channelName, clock, count, dateTime, dueDate, monthName, shortDate } from "./format";
import { getInfo, getMyBatches, type Student } from "./onboarding";
import { requireMentor } from "./session";

export type Kind = "review" | "follow_up" | "parent_update";
export type Timing = "overdue" | "today" | "week" | "later";
export type Reason = {
  tag: string;
  title: string;
  source: string;
  due: string | null;
  overdue: boolean;
  action: { label: string; href: string };
  /** A follow-up opens over the dashboard instead of on another page. */
  closing?: ClosingItem;
};
export type Fact = { label: string; source: string; value: string };
export type DeskStudent = Student & {
  batch: string;
  facts: Fact[];
  reasons: Partial<Record<Kind, Reason>>;
  /** What the map and the queue show first for this student. */
  first: Kind | null;
  pendingTests: string[];
};
export type PendingTest = {
  id: string;
  name: string;
  batch: string;
  heldOn: string;
  type: string;
  entered: number;
  expected: number;
  owner: string;
  href: string;
};
export type Card = { key: Kind | "results"; value: number; name: string; detail: string; students: string[] };
export type QueueRow = {
  id: string;
  kind: Kind | "assessment";
  student: Student | null;
  name: string;
  meta: string;
  title: string;
  detail: string;
  due: string;
  timing: Timing;
  withTeacher: boolean;
  owner: string;
  /** Only for a parent update. Empty when no parent is on record. */
  guardians?: Guardian[];
  action: { label: string; href: string };
  closing?: ClosingItem;
};
export type RecentTest = {
  name: string;
  type: string;
  meta: string;
  status: "Complete" | "Partial" | "Pending";
  note: string;
  href: string;
};

export const typeName: Record<string, string> = { weekly: "Weekly", unit: "Unit test", mock: "Mock", dpp: "DPP" };

type Result<T> = { data: T | null; error: { message: string } | null };
export function read<T>({ data, error }: Result<T>, what: string): T {
  if (error || data === null) throw new Error(`Could not read ${what}: ${error?.message ?? "nothing came back"}`);
  return data;
}

export const addDays = (day: string, days: number) => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
/** Weeks run from Monday to Sunday. */
const endOfWeek = (day: string) => addDays(day, (7 - new Date(`${day}T00:00:00Z`).getUTCDay()) % 7);

export function timingOf(due: string | null, today: string): Timing {
  if (!due) return "week";
  if (due < today) return "overdue";
  if (due === today) return "today";
  return due <= endOfWeek(today) ? "week" : "later";
}

export const ownerName = (owner: { id: string; full_name: string; subject: string | null }, me: string) =>
  owner.id === me ? "Me" : owner.subject ? `${owner.full_name} (${owner.subject})` : owner.full_name;

/** The due date as the close form shows it. */
export const closingDue = (due: string | null, today: string) =>
  !due
    ? "No due date"
    : due < today
      ? `Overdue · ${count(daysBetween(due, today), "day")}`
      : due === today
        ? "Due today"
        : `Due ${dueDate(due)}`;

type Review = { student_id: string; reason: string; source: string; source_date: string; due_on: string | null };
type FollowUp = {
  id: string;
  student_id: string | null;
  title: string;
  type: string;
  origin: string | null;
  due_on: string | null;
  owner: { id: string; full_name: string; role: string; subject: string | null };
};
type ParentUpdate = {
  student_id: string;
  last_contact_on: string | null;
  last_channel: string | null;
  due_on: string | null;
  status: "never_contacted" | "overdue" | "due_this_week" | "later";
};

/** Everything that is still open. The side menu and the dashboard both use it, so their numbers always match. */
export const getOpenWork = cache(async () => {
  const { supabase } = await requireMentor();
  const [info, reviews, followUps, parents] = await Promise.all([
    getInfo(supabase),
    supabase
      .from("review_items")
      .select("student_id, reason, source, source_date, due_on")
      .is("decision", null)
      .order("due_on", { nullsFirst: false })
      .order("source_date")
      .overrideTypes<Review[], { merge: false }>(),
    supabase
      .from("follow_ups")
      .select("id, student_id, title, type, origin, due_on, owner:people!follow_ups_owner_id_fkey (id, full_name, role, subject), correction_requests (decides)")
      .eq("status", "open")
      .order("due_on")
      .order("title")
      .overrideTypes<(Omit<FollowUp, "owner"> & { owner: FollowUp["owner"] | null; correction_requests: { decides: string } | null })[], { merge: false }>(),
    supabase
      .from("parent_updates")
      .select("student_id, last_contact_on, last_channel, due_on, status")
      .order("due_on", { nullsFirst: false })
      .overrideTypes<ParentUpdate[], { merge: false }>(),
  ]);
  // A class teacher, or several teachers of one test, have no row in the list of people.
  const allFollowUps = read(followUps, "follow-ups").map(({ correction_requests: request, owner, ...row }): FollowUp & { ownerStays: boolean } => ({
    ...row,
    owner: owner ?? { id: "", full_name: request?.decides ?? "Subject teachers", role: "teacher", subject: null },
    ownerStays: Boolean(request),
  }));
  const allParents = read(parents, "parent updates");
  const weekEnd = endOfWeek(info.sample_today);
  return {
    info,
    reviews: read(reviews, "the review list"),
    followUps: allFollowUps,
    followUpsDue: allFollowUps.filter((item) => item.due_on && item.due_on <= weekEnd),
    parents: allParents,
    parentsDue: allParents.filter((item) => item.status !== "later"),
  };
});

type QueueSource = {
  student_id: string | null;
  test_id: string | null;
  kind: QueueRow["kind"];
  title: string;
  due_on: string | null;
};
type Summary = {
  student_id: string;
  present: number;
  held: number;
  test_held_on: string | null;
  test_status: string | null;
  score: number | null;
  max_score: number | null;
  test_owner: string | null;
  guardian_name: string | null;
  guardian_relation: string | null;
  guardian_verified: boolean | null;
};
type Test = {
  id: string;
  name: string;
  type: string;
  held_on: string;
  entered_count: number;
  expected_count: number;
  owner_label: string;
  updated_on: string | null;
  batches: { name: string };
};

export async function getDashboard() {
  const { supabase, person } = await requireMentor();
  const [work, batches, ids, queue, summaries, tests, pendingResults, parentsOnRecord] = await Promise.all([
    getOpenWork(),
    getMyBatches(supabase),
    supabase.from("students").select("id, code").overrideTypes<{ id: string; code: string }[], { merge: false }>(),
    supabase
      .from("work_queue")
      .select("student_id, test_id, kind, title, due_on")
      .order("position")
      .overrideTypes<QueueSource[], { merge: false }>(),
    supabase.from("student_summary").select("*").overrideTypes<Summary[], { merge: false }>(),
    supabase
      .from("tests")
      .select("id, name, type, held_on, entered_count, expected_count, owner_label, updated_on, batches (name)")
      .order("held_on", { ascending: false })
      .order("name")
      .overrideTypes<Test[], { merge: false }>(),
    supabase
      .from("results")
      .select("student_id, test_id")
      .eq("status", "pending")
      .overrideTypes<{ student_id: string; test_id: string }[], { merge: false }>(),
    supabase
      .from("guardians")
      .select("id, student_id, full_name, relation, verified")
      .order("verified", { ascending: false })
      .overrideTypes<(Guardian & { student_id: string })[], { merge: false }>(),
  ]);
  const { info, reviews, followUps, followUpsDue, parents, parentsDue } = work;
  const today = info.sample_today;
  const codeOf = new Map(read(ids, "students").map((row) => [row.id, row.code]));
  const summaryOf = new Map(read(summaries, "student records").map((row) => [row.student_id, row]));
  const parentOf = new Map(parents.map((row) => [row.student_id, row]));
  const queueRows = read(queue, "the work queue");
  const allTests = read(tests, "tests");
  const waiting = read(pendingResults, "pending results");
  const guardians = read(parentsOnRecord, "parents");

  const dueText = (due: string | null) => {
    const timing = timingOf(due, today);
    if (!due) return null;
    if (timing === "overdue") return `Overdue · ${count(daysBetween(due, today), "day")}`;
    return timing === "today" ? "Due today" : `Due ${shortDate(due)}`;
  };
  const cycle = `${info.parent_update_weeks}-week cycle`;
  const parentTitle = (row: ParentUpdate) =>
    row.last_contact_on ? `Parent update due (${cycle})` : "First parent update not made yet";
  const followUpAction = (item: FollowUp) => ({
    label: item.owner.id === person.id ? "Open follow-up" : "View follow-up",
    href: `/follow-ups#${item.id}`,
  });

  const idOf = new Map([...codeOf].map(([id, code]) => [code, id]));
  const deskBatches = batches.map((batch) => ({
    name: batch.name,
    students: batch.students.map((student): DeskStudent => {
      const id = idOf.get(student.code)!;
      const review = reviews.find((row) => row.student_id === id);
      const followUp = followUps.find((row) => row.student_id === id);
      const parent = parentsDue.find((row) => row.student_id === id);
      const contact = parentOf.get(id);
      const summary = summaryOf.get(id);
      const reasons: DeskStudent["reasons"] = {};
      if (review)
        reasons.review = {
          tag: "Review",
          title: review.reason,
          source: `${review.source} · ${shortDate(review.source_date)}`,
          due: dueText(review.due_on),
          overdue: timingOf(review.due_on, today) === "overdue",
          action: { label: "Open review", href: `/students?view=review&student=${student.code}&from=dashboard` },
        };
      if (followUp)
        reasons.follow_up = {
          tag: "Follow-up",
          title: followUp.title,
          source: [followUp.origin, `Owner: ${ownerName(followUp.owner, person.id)}`].filter(Boolean).join(" · "),
          due: dueText(followUp.due_on),
          overdue: timingOf(followUp.due_on, today) === "overdue",
          action: followUpAction(followUp),
          closing: {
            id: followUp.id,
            title: followUp.title,
            type: followUp.type,
            owner: ownerName(followUp.owner, person.id),
            due: closingDue(followUp.due_on, today),
            late: timingOf(followUp.due_on, today) === "overdue",
            callsParent: followUp.type === "parent_concern" && followUp.owner.id === person.id,
            student: { ...student, batch: batch.name },
            test: null,
            ownerStays: followUp.ownerStays,
          },
        };
      if (parent)
        reasons.parent_update = {
          tag: "Parent update",
          title: parentTitle(parent),
          source: summary?.guardian_name
            ? `${summary.guardian_relation}, ${summary.guardian_name} · ${summary.guardian_verified ? "verified" : "not verified"}`
            : "No parent contact on record",
          due: dueText(parent.due_on) ?? "Not contacted",
          overdue: parent.status === "overdue",
          action: { label: "Prepare update", href: `/students/${student.code}/parent-communication?from=dashboard` },
        };
      const score =
        summary?.test_status === "entered"
          ? `${summary.score} / ${summary.max_score}`
          : summary?.test_status === "missed"
            ? "Missed"
            : "Pending";
      const queued = queueRows.find((row) => row.student_id === id)?.kind;
      return {
        ...student,
        batch: batch.name,
        reasons,
        first: queued && queued !== "assessment" ? queued : null,
        pendingTests: waiting.filter((row) => row.student_id === id).map((row) => row.test_id),
        facts: [
          {
            label: `Attendance · ${monthName(today).slice(0, 3)}`,
            source: `Class teachers · ${shortDate(info.data_updated_at)}`,
            value: summary?.held ? `${summary.present} / ${summary.held}` : "Pending",
          },
          {
            label: "Latest weekly test",
            source: summary?.test_held_on ? `${summary.test_owner} · ${shortDate(summary.test_held_on)}` : "Not received yet",
            value: score,
          },
          {
            label: "Last parent contact",
            source: "Contact log",
            value: contact?.last_contact_on
              ? `${shortDate(contact.last_contact_on)} · ${channelName[contact.last_channel ?? ""] ?? "Contact"}`
              : "Never",
          },
        ],
      };
    }),
  }));

  const toPending = (test: Test): PendingTest => ({
    id: test.id,
    name: test.name,
    batch: test.batches.name,
    heldOn: shortDate(test.held_on),
    type: typeName[test.type] ?? test.type,
    entered: test.entered_count,
    expected: test.expected_count,
    owner: test.owner_label,
    href: `/assessments/${test.id}?from=dashboard`,
  });
  const pendingTests = allTests
    .filter((test) => test.entered_count < test.expected_count)
    .sort((a, b) => a.entered_count / a.expected_count - b.entered_count / b.expected_count)
    .map(toPending);

  const codes = (rows: { student_id: string | null }[]) => [
    ...new Set(rows.flatMap((row) => (row.student_id ? [codeOf.get(row.student_id)!] : []))),
  ];
  const lateFollowUps = followUpsDue.filter((row) => row.due_on! < today).length;
  const lateParents = parentsDue.filter((row) => row.status === "overdue").length;
  const neverContacted = parentsDue.filter((row) => row.status === "never_contacted").length;
  const cards: Card[] = [
    {
      key: "review",
      value: reviews.length,
      name: "Students to review",
      detail: reviews.length ? "Evidence to check today" : "No evidence to check",
      students: codes(reviews),
    },
    {
      key: "follow_up",
      value: followUpsDue.length,
      name: "Follow-ups due",
      detail: followUpsDue.length
        ? `${lateFollowUps} overdue · ${followUpsDue.length - lateFollowUps} due this week`
        : "Nothing due this week",
      students: codes(followUpsDue),
    },
    {
      key: "parent_update",
      value: parentsDue.length,
      name: "Parent updates due",
      detail: parentsDue.length ? `${lateParents} overdue · ${neverContacted} never contacted` : "All parents up to date",
      students: codes(parentsDue),
    },
    {
      key: "results",
      value: pendingTests.length,
      name: "Results pending",
      detail: pendingTests.length ? "Owner: Subject teachers" : "All marks entered",
      students: [],
    },
  ];

  const everyone = new Map(deskBatches.flatMap((batch) => batch.students.map((student) => [idOf.get(student.code)!, student])));
  const queueItems = queueRows.flatMap((row): QueueRow[] => {
    // A follow-up can be saved without a date. It waits under Later.
    const undated = row.kind === "follow_up" && !row.due_on;
    const timing = undated ? "later" : timingOf(row.due_on, today);
    const base = {
      kind: row.kind,
      timing,
      due:
        timing === "overdue"
          ? `Overdue · ${count(daysBetween(row.due_on!, today), "day")}`
          : timing === "today"
            ? "Today"
            : row.due_on
              ? dueDate(row.due_on)
              : undated
                ? "No date"
                : "This week",
    };
    if (row.kind === "assessment") {
      const test = allTests.find((item) => item.id === row.test_id);
      if (!test) return [];
      return [
        {
          ...base,
          id: test.id,
          student: null,
          name: test.name,
          meta: `${test.batches.name} · ${shortDate(test.held_on)}`,
          title: `${row.title} (${test.entered_count} / ${test.expected_count})`,
          detail: test.entered_count ? "Assessment · missing marks show as Pending" : "Assessment · shows as Pending, never 0",
          withTeacher: true,
          owner: test.owner_label,
          action: { label: "Ask teacher", href: `/assessments/${test.id}?from=dashboard` },
        },
      ];
    }
    const student = everyone.get(row.student_id!);
    const reason = student?.reasons[row.kind];
    if (!student || !reason) return [];
    const contact = parentOf.get(row.student_id!);
    const followUp = followUps.find((item) => item.student_id === row.student_id);
    const origin = followUp?.origin ? followUp.origin[0].toLowerCase() + followUp.origin.slice(1) : `owner: ${followUp && ownerName(followUp.owner, person.id)}`;
    const detail = {
      review: `Review · ${reason.source}`,
      follow_up: `Follow-up · ${origin}`,
      parent_update: contact?.last_contact_on
        ? `Parent update · last contact ${shortDate(contact.last_contact_on)}, ${channelName[contact.last_channel ?? ""] ?? "contact"}`
        : "Parent update · never contacted",
    }[row.kind];
    return [
      {
        ...base,
        id: student.code,
        student,
        name: student.name,
        meta: `${student.code} · ${student.batch}`,
        title: reason.title,
        detail,
        withTeacher: row.kind === "follow_up" && followUp?.owner.role === "teacher",
        owner: row.kind === "follow_up" && followUp ? ownerName(followUp.owner, person.id) : "Me",
        guardians:
          row.kind === "parent_update"
            ? guardians
                .filter((item) => item.student_id === row.student_id)
                .map(({ id, full_name, relation, verified }) => ({ id, full_name, relation, verified }))
            : undefined,
        action: reason.action,
        closing: reason.closing,
      },
    ];
  });

  return {
    today,
    batches: deskBatches,
    cards,
    pendingTests,
    queue: queueItems,
    recent: getRecent(allTests, today),
  };
}

/** The newest three tests of the last 7 days. One test held in several batches is one card. */
function getRecent(tests: Test[], today: string): RecentTest[] {
  const groups = new Map<string, Test[]>();
  for (const test of tests) {
    if (test.held_on <= addDays(today, -7) || test.held_on > today) continue;
    groups.set(test.name, [...(groups.get(test.name) ?? []), test]);
  }
  return [...groups.values()].slice(0, 3).map((group) => {
    const [test] = group;
    const entered = group.reduce((sum, item) => sum + item.entered_count, 0);
    const expected = group.reduce((sum, item) => sum + item.expected_count, 0);
    const status = entered === expected ? "Complete" : entered ? "Partial" : "Pending";
    const owner = test.owner_label;
    return {
      name: test.name,
      type: typeName[test.type] ?? test.type,
      meta: `${group.length > 1 ? `${group.length} batches` : test.batches.name} · ${shortDate(test.held_on)} · ${entered} / ${expected} entered`,
      status,
      note:
        status === "Complete"
          ? `Updated ${shortDate(test.updated_on ?? test.held_on)} by ${owner.toLowerCase()}`
          : `Owner: ${owner} · ${status === "Partial" ? "ask to complete" : "results not entered yet"}`,
      href: group.length > 1 ? "/assessments?from=dashboard" : `/assessments/${test.id}?from=dashboard`,
    };
  });
}

const getUpdated = cache(async () => {
  const { supabase } = await requireMentor();
  const [info, latest] = await Promise.all([
    getInfo(supabase),
    supabase
      .from("tests")
      .select("updated_on")
      .not("updated_on", "is", null)
      .gt("entered_count", 0)
      .order("updated_on", { ascending: false })
      .limit(1)
      .overrideTypes<{ updated_on: string }[], { merge: false }>(),
  ]);
  const results = read(latest, "the latest results")[0];
  return { attendance: info.data_updated_at, today: info.sample_today, results: results ? ` · Results ${shortDate(results.updated_on)}` : "" };
});

/** When the records shown on every page were last updated. */
export async function getFreshness() {
  const { attendance, today, results } = await getUpdated();
  const day = shortDate(attendance);
  return `Attendance ${day === shortDate(today) ? "today" : day} ${clock(attendance)}${results}`;
}

/** The same, as the phone shows it. */
export async function getFreshnessWithDate() {
  const { attendance, results } = await getUpdated();
  return `Data updated · Attendance ${dateTime(attendance)}${results}`;
}
