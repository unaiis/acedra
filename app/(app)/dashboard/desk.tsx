"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Avatar } from "@/components/avatar";
import { CloseFollowUpButton } from "@/components/close-follow-up";
import type { Card, DeskStudent, PendingTest, Reason } from "@/lib/dashboard";
import { count, twoDigits } from "@/lib/format";
import { useHighlight } from "./highlight";
import { Tip } from "./tip";
import styles from "./dashboard.module.css";

type Props = {
  batches: { name: string; students: DeskStudent[] }[];
  cards: Card[];
  pendingTests: PendingTest[];
  startWith: string | null;
  showTips: boolean;
};
type CardKey = Card["key"];

const legends: Record<CardKey, string[]> = {
  review: ["R  On your review list", "No mark: not listed"],
  follow_up: ["!  Overdue", "F  Open follow-up", "No mark: none due"],
  parent_update: ["!  Overdue", "P  Update due", "No mark: not due"],
  results: ["…  Result pending", "Amber: results not fully entered"],
};
const letters = { review: "R", follow_up: "F", parent_update: "P" };
const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export function Desk({ batches, cards, pendingTests, startWith, showTips }: Props) {
  const students = batches.flatMap((batch) => batch.students);
  const open = students.filter((student) => student.first);
  const [chosenCard, setChosenCard] = useState<CardKey | null>(null);
  const [code, setCode] = useState(startWith);
  const [testId, setTestId] = useState(pendingTests[0]?.id);
  const [tip, setTip] = useState(showTips ? 1 : 0);
  const [glow, setGlow] = useHighlight();
  const panel = useRef<HTMLElement>(null);

  // A card that became empty after an update cannot stay selected.
  const card = cards.find((item) => item.key === chosenCard && item.value > 0)?.key ?? null;
  const shown = cards.find((item) => item.key === card)?.students ?? [];
  const student = students.find((item) => item.code === code) ?? null;
  const test = pendingTests.find((item) => item.id === testId) ?? pendingTests[0];

  function pickCard(next: CardKey) {
    if (card === next) return setChosenCard(null);
    setChosenCard(next);
    const first = cards.find((item) => item.key === next)!.students[0];
    if (first) setCode(first);
  }

  function pickSeat(seat: DeskStudent) {
    if (card === "results") {
      const pending = pendingTests.find((item) => item.batch === seat.batch);
      if (pending) setTestId(pending.id);
    } else setCode(seat.code);
    // On a small screen the record sits below the map, so bring it into view.
    if (window.matchMedia("(max-width: 67rem)").matches) {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      requestAnimationFrame(() => panel.current?.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" }));
    }
  }

  function closeTips() {
    setTip(0);
    window.history.replaceState(null, "", "/dashboard");
  }

  const total = `${shown.length} of ${students.length} students`;
  const subtitle = {
    review: `${total} to review`,
    follow_up: `${total} have a follow-up due`,
    parent_update: `${total} are due a parent update`,
    results: `${count(pendingTests.length, "test")} ${pendingTests.length === 1 ? "has" : "have"} results pending`,
    all: open.length
      ? `${open.length} of ${students.length} students have open work. Select a card above to see only those students.`
      : `No open work · ${students.length} students`,
  }[card ?? "all"];
  const legend = card
    ? legends[card]
    : open.length
      ? ["!  Overdue", "•  Has open work", "No mark: nothing open"]
      : ["No mark: nothing open"];

  function reasonFor({ reasons, first }: DeskStudent) {
    return (card && card !== "results" && reasons[card]) || (first ? reasons[first] : undefined);
  }

  function markOf(seat: DeskStudent) {
    if (card === "results") {
      const pending = seat.pendingTests.some((id) => pendingTests.some((item) => item.id === id));
      return pending ? { sign: "…", tone: styles.amber, words: "result pending" } : null;
    }
    const kind = card ?? seat.first;
    const reason = kind && (!card || shown.includes(seat.code)) ? seat.reasons[kind] : undefined;
    if (!kind || !reason) return null;
    if (reason.overdue) return { sign: "!", tone: styles.red, words: `overdue, ${reason.title}` };
    return { sign: card ? letters[kind] : "•", tone: styles.black, words: reason.title };
  }

  return (
    <div className={styles.desk}>
      <ul className={cx(styles.cards, tip === 2 && styles.spot)}>
        {cards.map((item) => {
          const selected = item.key === card;
          return (
            <li key={item.key}>
              <button
                type="button"
                className={styles.card}
                aria-pressed={selected}
                disabled={item.value === 0}
                onClick={() => pickCard(item.key)}
                onPointerEnter={() => setGlow(item.students)}
                onPointerLeave={() => setGlow([])}
              >
                <span className={styles.value}>{item.value ? twoDigits(item.value) : "0"}</span>
                {item.value > 0 && <span className={styles.hint}>{selected ? "✓ Showing" : "Show on map"}</span>}
                <strong>{item.name}</strong>
                <span className={styles.detail}>{item.detail}</span>
              </button>
            </li>
          );
        })}
        {tip === 2 && (
          <Tip
            as="li"
            place="cards"
            step={2}
            title="Each number opens on the map"
            body="Select a card, like Follow-ups due, to see only those students. Select it again to see everyone."
            main={{ label: "Got it", act: closeTips }}
            other={{ label: "Back", act: () => setTip(1) }}
            onClose={closeTips}
          />
        )}
      </ul>

      <section className={cx(styles.map, tip === 1 && styles.spot)} aria-labelledby="map">
        <header className={styles.mapHead}>
          <div>
            <h2 id="map" className={styles.mapTitle}>
              My students map
            </h2>
            <p aria-live="polite">{subtitle}</p>
          </div>
          {card && (
            <button type="button" className={styles.showAll} onClick={() => setChosenCard(null)}>
              Show all
            </button>
          )}
        </header>
        <div className={styles.zones}>
          {batches.map((batch) => {
            const pending = card === "results" ? pendingTests.find((item) => item.batch === batch.name) : undefined;
            return (
              <section
                key={batch.name}
                className={cx(styles.zone, pending && styles.zonePending, pending && pending.id === test?.id && styles.zoneChosen)}
                aria-label={batch.name}
              >
                <div className={styles.zoneHead}>
                  <div>
                    <h3>{batch.name}</h3>
                    <p>{count(batch.students.length, "student")}</p>
                  </div>
                  {pending && (
                    <button type="button" className={styles.entered} aria-pressed={pending.id === test?.id} onClick={() => setTestId(pending.id)}>
                      {pending.entered} / {pending.expected} entered
                    </button>
                  )}
                  {card === "results" && !pending && <span className={styles.allIn}>Complete</span>}
                </div>
                <ul className={styles.seats}>
                  {batch.students.map((seat) => {
                    const mark = markOf(seat);
                    const chosen = card !== "results" && seat.code === student?.code;
                    return (
                      <li key={seat.code}>
                        <button
                          type="button"
                          className={cx(styles.seat, mark && styles.bright, glow.includes(seat.code) && styles.glow)}
                          aria-pressed={chosen}
                          aria-label={`${seat.name}${mark ? `, ${mark.words}` : ""}`}
                          disabled={card === "results" && !pending}
                          onClick={() => pickSeat(seat)}
                        >
                          <span className={styles.face}>
                            <Avatar name={seat.name} photo={seat.photo} size={44} />
                            {mark && (
                              <span className={cx(styles.mark, mark.tone)} aria-hidden="true">
                                {mark.sign}
                              </span>
                            )}
                          </span>
                          <span className={styles.seatName}>{seat.name.split(" ")[0]}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
        <ul className={styles.legend}>
          {legend.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
        <p>Grouped by batch, A–Z. Not a seating plan and not a ranking.</p>
        {tip === 1 && (
          <Tip
            place="map"
            step={1}
            title={`Your ${students.length} students are on this map`}
            body="Bright circles have open work. A red ! means it is overdue. Select a bright circle to see why and what to do next."
            main={{ label: "Next", act: () => setTip(2) }}
            other={{ label: "Skip tips", act: closeTips }}
            onClose={closeTips}
          />
        )}
      </section>

      <section ref={panel} className={styles.panel} aria-label="Selected on the map">
        {card === "results" && test ? (
          <TestPanel test={test} />
        ) : student ? (
          <StudentPanel student={student} reason={reasonFor(student)} />
        ) : (
          <div className={styles.nothing}>
            <h3>Nothing is due today</h3>
            <p>You can still pick a student on the map to see their record.</p>
            <Link className={styles.main} href="/students">
              Open My students
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}

function StudentPanel({ student, reason }: { student: DeskStudent; reason?: Reason }) {
  const profile = `/students/${student.code}?from=dashboard`;
  return (
    <>
      <header className={styles.who}>
        <Avatar name={student.name} photo={student.photo} size={56} />
        <div>
          <h3>{student.name}</h3>
          <p className={styles.soft}>
            {student.code} · {student.batch}
          </p>
        </div>
      </header>
      <p className={styles.tags}>
        <span className={styles.tag}>{reason?.tag ?? "Nothing open"}</span>
        {reason?.due && <span className={reason.overdue ? styles.late : styles.due}>{reason.due}</span>}
      </p>
      {reason && (
        <div className={styles.why}>
          <p>{reason.title}</p>
          <p className={styles.soft}>{reason.source}</p>
        </div>
      )}
      <dl className={styles.facts}>
        {student.facts.map((fact) => (
          <div key={fact.label}>
            <dt>
              {fact.label}
              <span>{fact.source}</span>
            </dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
      <div className={styles.actions}>
        {reason &&
          (reason.closing ? (
            <CloseFollowUpButton className={styles.main} item={reason.closing}>
              {reason.action.label}
            </CloseFollowUpButton>
          ) : (
            <Link className={styles.main} href={reason.action.href}>
              {reason.action.label}
            </Link>
          ))}
        <Link className={reason ? styles.second : styles.main} href={profile}>
          Open profile
        </Link>
      </div>
    </>
  );
}

function TestPanel({ test }: { test: PendingTest }) {
  return (
    <>
      <p className={styles.tags}>
        <span className={styles.tag}>Assessment</span>
      </p>
      <header>
        <h3>{test.name}</h3>
        <p className={styles.soft}>
          {test.batch} · {test.heldOn} · {test.type}
        </p>
      </header>
      <div className={`${styles.why} ${styles.whyPending}`}>
        <p>
          {test.entered} of {test.expected} results entered
        </p>
        <p className={styles.soft}>Owner: {test.owner}</p>
      </div>
      <div className={styles.bar} aria-hidden="true">
        <span style={{ width: `${(test.entered / test.expected) * 100}%` }} />
      </div>
      <p className={styles.soft}>
        Missing results show as Pending, never 0. You ask the teacher; mentors do not enter marks.
      </p>
      <div className={styles.actions}>
        <Link className={styles.main} href={test.href}>
          Ask teacher
        </Link>
      </div>
    </>
  );
}
