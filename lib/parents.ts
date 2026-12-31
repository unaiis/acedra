import "server-only";
import { daysBetween, getOpenWork, read } from "./dashboard";
import { channelName, count, shortDate } from "./format";
import { requireMentor } from "./session";
import { contactName, newestContacts, type Student } from "./student";

export const outcomeName = { spoke: "Spoke", not_reached: "Not reached", concern_raised: "Concern raised" };

/** Everything on the Parent communication tab of one student. */
export async function getParentTab(student: Student) {
  const { person } = await requireMentor();
  const { info, followUps, parents } = await getOpenWork();
  const today = info.sample_today;
  const update = parents.find((row) => row.student_id === student.id);
  const contacts = newestContacts(student);
  const present = student.attendance.filter((row) => row.status === "present").length;
  const lastEntry = student.attendance.map((row) => row.updated_at).sort().at(-1);
  const test = student.results
    .filter((row) => row.tests.type === "weekly")
    .sort((a, b) => b.tests.held_on.localeCompare(a.tests.held_on))
    .at(0);
  const open = followUps.filter((row) => row.student_id === student.id);
  const due = update?.due_on;

  return {
    guardians: [...student.guardians].sort((a, b) => Number(b.verified) - Number(a.verified)),
    lastContact: update?.last_contact_on
      ? `${shortDate(update.last_contact_on)} · ${channelName[update.last_channel ?? ""] ?? "Contact"}`
      : "Never",
    nextUpdate: !due
      ? "Not contacted yet"
      : `${shortDate(due)} · ${due < today ? `overdue ${count(daysBetween(due, today), "day")}` : `${info.parent_update_weeks}-week cycle`}`,
    before: [
      lastEntry
        ? `Attendance · ${present} of ${student.attendance.length} classes (${shortDate(lastEntry)})`
        : "Attendance · Pending, not entered yet",
      test
        ? `${test.tests.name} · ${{ entered: `${test.score} / ${test.tests.max_score} · Complete`, missed: "Missed", pending: "Pending" }[test.status]}`
        : "Weekly Test · Pending",
      contacts.length ? `Last note: ${contacts[0].note} (${shortDate(contacts[0].contacted_on)})` : "No earlier notes",
      ...(open.length ? open.map((row) => `Open: ${row.title}`) : ["No open follow-ups"]),
    ],
    log: contacts.map((row) => ({
      id: row.id,
      title: `${shortDate(row.contacted_on)} · ${contactName(row.channel)} · ${row.relation}`,
      outcome: row.outcome,
      note: row.note,
      by: row.author.id === person.id ? "Recorded by you" : `Recorded by ${row.author.full_name}`,
    })),
  };
}

type DueStudent = {
  id: string;
  code: string;
  full_name: string;
  photo_path: string | null;
  joined_on: string;
  batches: { name: string };
  guardians: { full_name: string; relation: string; verified: boolean }[];
  parent_contacts: { relation: string; outcome: string; contacted_on: string; created_at: string }[];
};

/** Parents who are due a regular update: overdue first, then never contacted, then by date. */
export async function getParentsDue() {
  const { supabase } = await requireMentor();
  const { info, parentsDue } = await getOpenWork();
  const students = read(
    await supabase
      .from("students")
      .select(
        `id, code, full_name, photo_path, joined_on, batches (name), guardians (full_name, relation, verified),
         parent_contacts (relation, outcome, contacted_on, created_at)`,
      )
      .in("id", parentsDue.map((row) => row.student_id))
      .overrideTypes<DueStudent[], { merge: false }>(),
    "students due a parent update",
  );
  const order = { overdue: 0, never_contacted: 1, due_this_week: 2, later: 3 };
  const rows = parentsDue.flatMap((update) => {
    const student = students.find((row) => row.id === update.student_id);
    if (!student) return [];
    const last = student.parent_contacts
      .filter((row) => row.outcome !== "not_reached")
      .sort((a, b) => b.contacted_on.localeCompare(a.contacted_on) || b.created_at.localeCompare(a.created_at))
      .at(0);
    const guardian = [...student.guardians].sort((a, b) => Number(b.verified) - Number(a.verified)).at(0);
    return [
      {
        code: student.code,
        name: student.full_name,
        photo: student.photo_path,
        batch: student.batches.name,
        status: update.status,
        sort: `${order[update.status]}${update.due_on ?? ""}`,
        last: update.last_contact_on ? shortDate(update.last_contact_on) : "Never",
        lastNote: last ? `${channelName[update.last_channel ?? ""] ?? "Contact"} · ${last.relation.toLowerCase()}` : `Joined ${shortDate(student.joined_on)}`,
        parent: guardian ? `${guardian.full_name} · ${guardian.relation}` : "No parent on record",
        verified: guardian ? (guardian.verified ? "Verified" : "Not verified") : "Ask the office to add one",
        due: !update.due_on
          ? "Not contacted"
          : update.status === "overdue"
            ? `Overdue · ${count(daysBetween(update.due_on, info.sample_today), "day")}`
            : shortDate(update.due_on),
      },
    ];
  });
  rows.sort((a, b) => a.sort.localeCompare(b.sort) || a.name.localeCompare(b.name));
  return { rows, weeks: info.parent_update_weeks };
}
