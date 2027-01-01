import "server-only";
import { cache } from "react";
import { daysBetween, getOpenWork, timingOf } from "./dashboard";
import { channelName, count, dateTime, monthName, shortDate, twoDigits } from "./format";
import { getInfo } from "./onboarding";
import { requireMentor } from "./session";

type Result = {
  status: "entered" | "pending" | "missed";
  score: number | null;
  accuracy: number | null;
  subject_scores: Record<string, number> | null;
  updated_on: string | null;
  tests: { name: string; type: string; held_on: string; max_score: number; owner_label: string };
};
export type Student = {
  id: string;
  code: string;
  full_name: string;
  roll_no: number;
  joined_on: string;
  photo_path: string | null;
  batches: { name: string };
  attendance: { class_date: string; status: "present" | "absent" | "leave"; updated_at: string }[];
  results: Result[];
  observations: { id: string; created_at: string; category: string; note: string; noted_on: string; author: { id: string; full_name: string } }[];
  guardians: { id: string; full_name: string; relation: string; phone_masked: string; verified: boolean }[];
  parent_contacts: {
    id: string;
    relation: string;
    channel: string;
    outcome: "spoke" | "not_reached" | "concern_raised";
    note: string;
    contacted_on: string;
    created_at: string;
    author: { id: string; full_name: string };
  }[];
  follow_ups: { title: string; closed_on: string | null; status: string }[];
  correction_requests: { record: string; status: string; decides: string; requested_on: string }[];
};

export const categoryName: Record<string, string> = {
  academic: "Academic",
  behaviour: "Behaviour",
  well_being: "Well-being",
};

/** One student with this month's attendance. Returns null for a wrong number or another mentor's student. */
export const getStudent = cache(async (code: string) => {
  const { supabase } = await requireMentor();
  const { sample_today: today } = await getInfo(supabase);
  const { data, error } = await supabase
    .from("students")
    .select(
      `id, code, full_name, roll_no, joined_on, photo_path, batches (name),
       attendance (class_date, status, updated_at),
       results (status, score, accuracy, subject_scores, updated_on, tests (name, type, held_on, max_score, owner_label)),
       observations (id, created_at, category, note, noted_on, author:people (id, full_name)),
       guardians (id, full_name, relation, phone_masked, verified),
       parent_contacts (id, relation, channel, outcome, note, contacted_on, created_at, author:people (id, full_name)),
       follow_ups (title, closed_on, status),
       correction_requests (record, status, decides, requested_on)`,
    )
    .eq("code", code)
    .gte("attendance.class_date", `${today.slice(0, 7)}-01`)
    .maybeSingle()
    .overrideTypes<Student, { merge: false }>();
  if (error) throw new Error(`Could not read the student: ${error.message}`);
  return data;
});

export type KeyFact = { label: string; value: string; note: string; tab: string };
export type Statement = { text: string; source: string };
export type Activity = { on: string; title: string; note: string };

export async function getOverview(student: Student) {
  const { person } = await requireMentor();
  const { info, reviews, followUps, parents } = await getOpenWork();
  const today = info.sample_today;
  const month = monthName(today);

  const classes = [...student.attendance].sort((a, b) => a.class_date.localeCompare(b.class_date));
  const absences = classes.filter((row) => row.status === "absent");
  const leaves = classes.filter((row) => row.status === "leave").length;
  const present = classes.filter((row) => row.status === "present").length;
  const lastEntry = classes.map((row) => row.updated_at).sort().at(-1);

  const results = [...student.results].sort((a, b) => b.tests.held_on.localeCompare(a.tests.held_on));
  const weekly = results.filter((row) => row.tests.type === "weekly");
  const latest = weekly.at(0);
  const observation = newestObservations(student).at(0);
  const contacts = newestContacts(student);
  // A call nobody answered does not count as an update.
  const contact = contacts.find((row) => row.outcome !== "not_reached");
  const lastTry = contacts.at(0);
  const closed = student.follow_ups
    .filter((row) => row.closed_on)
    .sort((a, b) => b.closed_on!.localeCompare(a.closed_on!))
    .at(0);
  const open = followUps.filter((row) => row.student_id === student.id);
  const review = reviews.find((row) => row.student_id === student.id);
  const parent = parents.find((row) => row.student_id === student.id);
  const parentLate = parent?.due_on ? timingOf(parent.due_on, today) === "overdue" : false;

  const facts: KeyFact[] = [
    {
      label: `Attendance · ${month.slice(0, 3)}`,
      value: classes.length ? `${present} / ${classes.length}` : "Pending",
      note: lastEntry
        ? [`${absences.length} absent`, leaves && `${leaves} on leave`, `updated ${dateTime(lastEntry)}`].filter(Boolean).join(" · ")
        : "Not entered by the class teacher yet",
      tab: "attendance",
    },
    latest
      ? {
          label: latest.tests.name,
          value: { entered: `${latest.score} / ${latest.tests.max_score}`, missed: "Missed", pending: "Pending" }[latest.status],
          note:
            latest.status === "entered"
              ? [latest.accuracy !== null && `Accuracy ${latest.accuracy}%`, "Complete", shortDate(latest.tests.held_on)].filter(Boolean).join(" · ")
              : `Held ${shortDate(latest.tests.held_on)}${latest.status === "pending" ? " · not entered yet" : ""}`,
          tab: "performance",
        }
      : { label: "Weekly Test", value: "Pending", note: "No weekly test recorded yet", tab: "performance" },
    {
      label: "Open follow-ups",
      value: open.length ? twoDigits(open.length) : "0",
      note: open.length
        ? `${open[0].title} · ${!open[0].due_on ? "no date" : open[0].due_on < today ? `overdue ${count(daysBetween(open[0].due_on, today), "day")}` : `due ${shortDate(open[0].due_on)}`}`
        : "No open follow-ups",
      tab: "follow-ups",
    },
    {
      label: "Parent update",
      value: parent?.due_on ? shortDate(parent.due_on) : "Due",
      note: contact
        ? parentLate
          ? `Overdue · ${count(daysBetween(parent!.due_on!, today), "day")} · last ${shortDate(contact.contacted_on)}`
          : `Last: ${shortDate(contact.contacted_on)}, ${contact.channel === "whatsapp" ? "WhatsApp" : contactName(contact.channel).toLowerCase()}`
        : "Never contacted",
      tab: "parent-communication",
    },
  ];

  const activity: Activity[] = [];
  if (review) activity.push({ on: review.source_date, title: "To review", note: review.reason });
  if (parent?.due_on && parent.due_on <= today)
    activity.push({ on: parent.due_on, title: "Parent update due", note: `${info.parent_update_weeks}-week cycle` });
  const newest = results.find((row) => row.status !== "pending");
  if (newest)
    activity.push(
      newest.status === "missed"
        ? { on: newest.tests.held_on, title: `${newest.tests.name} missed`, note: "No result" }
        : {
            on: newest.updated_on ?? newest.tests.held_on,
            title: `${newest.tests.name} entered`,
            note: `${newest.score} / ${newest.tests.max_score}`,
          },
    );
  if (observation)
    activity.push({ on: observation.noted_on, title: "Observation added", note: categoryName[observation.category] ?? "Note" });
  if (lastTry)
    activity.push({
      on: lastTry.contacted_on,
      title: lastTry.outcome === "not_reached" ? "Parent not reached" : "Parent contacted",
      note: `${contactName(lastTry.channel)} · ${lastTry.relation.toLowerCase()}`,
    });
  if (closed)
    activity.push({ on: closed.closed_on!, title: closed.status === "cancelled" ? "Follow-up cancelled" : "Follow-up closed", note: closed.title });
  activity.sort((a, b) => b.on.localeCompare(a.on));

  return {
    facts,
    activity: activity.slice(0, 5),
    statements: getStatements({ month, classes: classes.length, absences, leaves, lastEntry, results, observation, me: person.id }),
  };
}

/** Newest first. Two contacts on one day keep the order they were saved in. */
export const newestContacts = (student: Student) =>
  [...student.parent_contacts].sort((a, b) => b.contacted_on.localeCompare(a.contacted_on) || b.created_at.localeCompare(a.created_at));

export const newestObservations = (student: Student) =>
  [...student.observations].sort((a, b) => b.noted_on.localeCompare(a.noted_on) || b.created_at.localeCompare(a.created_at));

export const contactName = (channel: string) => (channel === "phone" ? "Phone call" : (channelName[channel] ?? "Contact"));

/** Plain sentences made by fixed rules from the records. They describe; they never judge or predict. */
function getStatements(from: {
  month: string;
  classes: number;
  absences: { class_date: string }[];
  leaves: number;
  lastEntry?: string;
  results: Result[];
  observation?: Student["observations"][number];
  me: string;
}): Statement[] {
  const { month, classes, absences, leaves, lastEntry, results, observation, me } = from;
  const list: Statement[] = [];

  if (lastEntry) {
    const days = [...new Set(absences.map((row) => shortDate(row.class_date)))];
    const missed = absences.length
      ? `Absent from ${absences.length} of ${classes} classes in ${month}: ${days.join(", ")}.`
      : leaves
        ? `No absences in ${month}. On leave for ${leaves} of ${classes} classes.`
        : `Attended all ${classes} classes in ${month}.`;
    list.push({ text: missed, source: `Source: Attendance, updated ${shortDate(lastEntry)}` });
  }

  // Scores are compared only inside one series, such as Weekly Test 02 to 05, never between test types.
  const series = new Map<string, Result[]>();
  for (const row of results.filter((item) => item.status === "entered")) {
    const name = row.tests.name.replace(/\s*\d+$/, "");
    series.set(name, [...(series.get(name) ?? []), row]);
  }
  const [name, newestFirst] = [...series].sort((a, b) => b[1].length - a[1].length)[0] ?? ["", []];
  const recent = newestFirst.slice(0, 4).reverse();
  if (recent.length > 1) {
    const scores = recent.map((row) => row.score!);
    const [first, last] = [scores[0], scores.at(-1)!];
    const [low, high] = [Math.min(...scores), Math.max(...scores)];
    const always = (test: (now: number, before: number) => boolean) => scores.every((now, i) => i === 0 || test(now, scores[i - 1]));
    // Two tests are too few to call it a rise or a fall.
    const change = recent.length === 2
      ? `were ${first} and ${last}`
      : always((now, before) => now > before)
      ? `rose from ${first} to ${last}`
      : always((now, before) => now < before)
        ? `fell from ${first} to ${last}`
        : low === high
          ? `stayed at ${low}`
          : `were between ${low} and ${high}`;
    list.push({
      text: `${name} marks ${change} (out of ${recent[0].tests.max_score}) in the last ${recent.length} tests entered.`,
      source: `Source: ${recent[0].tests.name} to ${recent.at(-1)!.tests.name}`,
    });
  }

  const missedTests = results.filter((row) => row.status === "missed");
  if (missedTests.length)
    list.push({
      text: `Missed ${missedTests.map((row) => `${row.tests.name} on ${shortDate(row.tests.held_on)}`).join(", ")}.`,
      source: "Source: Results",
    });

  if (observation) {
    const mine = observation.author.id === me;
    list.push({
      text: `${mine ? "You" : observation.author.full_name} noted on ${shortDate(observation.noted_on)}: “${observation.note}”`,
      source: mine ? "Source: Your observation" : "Source: Observation",
    });
  }

  const missing = [
    !lastEntry && `attendance for ${month}`,
    ...results.filter((row) => row.status === "pending").map((row) => `the ${row.tests.name} result`),
    !results.some((row) => row.tests.type === "dpp") && "DPP results",
    !observation && "observations",
  ].filter(Boolean);
  if (missing.length)
    list.push({ text: `Not recorded yet: ${missing.join(", ")}. This briefing does not cover them.`, source: "Not available" });
  return list;
}
