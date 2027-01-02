import "server-only";
import { closingDue, daysBetween, getOpenWork, ownerName, read, type Kind } from "./dashboard";
import { channelName, count, dateTime, dueDate, monthName, shortDate } from "./format";
import { getParentTab } from "./parents";
import { getPerformance } from "./records";
import { requireMentor } from "./session";
import { categoryName, contactName, newestContacts, newestObservations, type Student } from "./student";

/** One student on a phone: why they are listed, and the facts a mentor needs before a talk. */
export async function getQuickView(student: Student) {
  const { supabase, person } = await requireMentor();
  const [{ info, reviews, followUps, parents }, queue, parentTab] = await Promise.all([
    getOpenWork(),
    supabase.from("work_queue").select("kind, title").eq("student_id", student.id).limit(1).overrideTypes<{ kind: Kind; title: string }[], { merge: false }>(),
    getParentTab(student),
  ]);
  const today = info.sample_today;
  const classes = [...student.attendance].sort((a, b) => a.class_date.localeCompare(b.class_date));
  const entered = classes.map((row) => row.updated_at).sort().at(-1);
  const open = followUps.filter((row) => row.student_id === student.id);

  const [listed] = read(queue, "the work queue");
  const review = reviews.find((row) => row.student_id === student.id);
  const parent = parents.find((row) => row.student_id === student.id);
  const updated = entered ? `Attendance updated ${dateTime(entered)}` : "Attendance is not entered yet";
  let why = { tag: "Nothing open", title: "No open work", note: updated };
  if (listed?.kind === "review")
    why = {
      tag: "Why listed · To review",
      title: review?.reason ?? listed.title,
      note:
        review?.source === "Attendance" && entered
          ? `Attendance · entered by class teachers · updated ${dateTime(entered)}`
          : review
            ? `${review.source} · ${shortDate(review.source_date)}`
            : updated,
    };
  if (listed?.kind === "follow_up" && open.length)
    why = {
      tag: "Why listed · Follow-up",
      title: open[0].title,
      note: `${closingDue(open[0].due_on, today)} · Owner: ${ownerName(open[0].owner, person.id)}`,
    };
  if (listed?.kind === "parent_update") {
    // A call nobody answered does not count as an update.
    const last = newestContacts(student).find((row) => row.outcome !== "not_reached");
    const due = parent?.due_on;
    why = {
      tag: "Why listed · Parent update",
      title: !due
        ? "First parent update not made yet"
        : `Parent update · ${due < today ? `overdue ${count(daysBetween(due, today), "day")}` : due === today ? "due today" : `due ${dueDate(due)}`}`,
      note: last
        ? `Last contact ${shortDate(last.contacted_on)}, ${channelName[last.channel] ?? "Contact"} · ${last.relation}`
        : `Never contacted · joined ${shortDate(student.joined_on)}`,
    };
  }

  const test = student.results.filter((row) => row.tests.type === "weekly").sort((a, b) => b.tests.held_on.localeCompare(a.tests.held_on))[0];
  // The same words and the same rule as the Performance tab.
  const [trend, basis] = getPerformance(student)[0].tag.split(" · ");
  const note = newestObservations(student).at(0);
  const absent = classes.filter((row) => row.status !== "present").length;
  const leave = classes.filter((row) => row.status === "leave").length;
  return {
    why,
    attendance: {
      boxes: classes.map((row) => row.status === "present"),
      text: classes.length
        ? [`${classes.length - absent} present (green)`, `${absent} absent (outlined)${leave ? `, ${leave} with leave` : ""}`, monthName(today)].join(" · ")
        : `Attendance · Pending, not entered yet · ${monthName(today)}`,
    },
    facts: [
      test
        ? {
            label: `${test.tests.name} · ${shortDate(test.tests.held_on)}`,
            value: { entered: `${test.score} / ${test.tests.max_score}`, missed: "Missed", pending: "Pending" }[test.status],
            note: {
              entered: [test.accuracy !== null && `Accuracy ${test.accuracy}%`, "Complete"].filter(Boolean).join(" · "),
              missed: "No result",
              pending: "Not entered yet",
            }[test.status],
          }
        : { label: "Weekly Test", value: "Pending", note: "No weekly test recorded yet" },
      {
        label: "Weekly tests · trend",
        value: trend,
        note: basis?.startsWith("last ") ? `Last ${parseInt(basis.slice(5))} Weekly Tests only` : basis ? `${basis} · needs at least 3` : "No results recorded yet",
      },
    ],
    followUps: open.map((row) => ({ id: row.id, title: row.title, note: `${closingDue(row.due_on, today)} · Owner: ${ownerName(row.owner, person.id)}` })),
    lastContact: parentTab.lastContact,
    nextUpdate: parentTab.nextUpdate,
    parentDates: [
      parent?.last_contact_on
        ? `Last contact ${shortDate(parent.last_contact_on)}, ${parent.last_channel === "whatsapp" ? "WhatsApp" : contactName(parent.last_channel ?? "").toLowerCase()}`
        : "Never contacted",
      !parent?.due_on
        ? "First update not made yet"
        : parent.due_on < today
          ? `Update was due ${shortDate(parent.due_on)}`
          : parent.due_on === today
            ? "Update due today"
            : `Next update due ${shortDate(parent.due_on)}`,
    ].join(" · "),
    guardians: parentTab.guardians,
    observation: note && {
      category: categoryName[note.category] ?? "Note",
      text: note.note,
      by: `${shortDate(note.noted_on)} · by ${note.author.id === person.id ? "you" : note.author.full_name}`,
    },
    me: person.id,
  };
}

export type QuickViewData = Awaited<ReturnType<typeof getQuickView>>;
