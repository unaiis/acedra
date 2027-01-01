"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";
import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icon";
import { count } from "@/lib/format";
import type { StudentList, StudentRow } from "@/lib/students";
import { NoStudents } from "../../dashboard/today";
import { readRecent, watchRecent } from "../recent";
import styles from "../phone.module.css";

type Shown = Pick<StudentRow, "code" | "name" | "photo" | "batch" | "roll" | "status">;

export const matches = (row: Shown, words: string) =>
  row.name.toLowerCase().includes(words) || row.code.toLowerCase().includes(words) || String(row.roll) === words;

/** My students on a phone: find one student fast. Full lists and filters stay on the web. */
export function PhoneStudents({ list: { rows, batches }, me }: { list: StudentList; me: string }) {
  const params = useSearchParams();
  const [text, setText] = useState(params.get("q") ?? "");
  const [batch, setBatch] = useState(() => batches.find(({ name }) => name === params.get("batch"))?.name ?? null);
  const recent = useSyncExternalStore(
    watchRecent,
    () => readRecent(me),
    () => "",
  );
  const input = useRef<HTMLInputElement>(null);
  const words = text.trim().toLowerCase();

  const address = (q: string, chosen: string | null) => {
    const kept = new URLSearchParams();
    if (q.trim()) kept.set("q", q.trim());
    if (chosen) kept.set("batch", chosen);
    return kept.size ? `?${kept}` : "";
  };
  // Kept in the address, so Back from a student shows the same list again.
  function change(q: string, chosen: string | null) {
    setText(q);
    setBatch(chosen);
    window.history.replaceState(null, "", `/students${address(q, chosen)}`);
  }
  const query = address(text, batch);

  const sorted = [...rows].sort((a, b) => a.name.localeCompare(b.name));
  const inBatch = sorted.filter((row) => !batch || row.batch === batch);
  const opened = recent.split(",").flatMap((code) => inBatch.find((row) => row.code === code) ?? []);
  // Search looks in all batches, so a chosen batch never hides a student.
  const found = sorted.filter((row) => matches(row, words));

  return (
    <div className={styles.page} data-phone-page>
      <header className={styles.header}>
        <h1>My students</h1>
        {rows.length > 0 && (
          <p>
            {count(rows.length, "student")} · {batches.map(({ name }) => name).join(", ")}
          </p>
        )}
      </header>
      {!rows.length ? (
        <NoStudents />
      ) : (
        <>
          <form className={styles.search} role="search" onSubmit={(event) => (event.preventDefault(), input.current?.blur())}>
            <Icon name="search" />
            <input
              ref={input}
              type="text"
              enterKeyHint="search"
              autoComplete="off"
              maxLength={60}
              aria-label="Search your students"
              placeholder="Search name, ID or roll no."
              value={text}
              onChange={(event) => change(event.target.value, batch)}
            />
            {text && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  change("", batch);
                  input.current?.focus();
                }}
              >
                <svg width="10" height="10" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M1 1l10 10M11 1L1 11" />
                </svg>
              </button>
            )}
          </form>
          <p className="sr-only" role="status">
            {words && (found.length ? count(found.length, "result") : "No student found")}
          </p>
          {!words ? (
            <>
              <div className={styles.batches} role="group" aria-label="Batch">
                {[null, ...batches.map(({ name }) => name)].map((name) => (
                  <button key={name ?? "all"} type="button" aria-pressed={batch === name} onClick={() => change(text, name)}>
                    {batch === name && <span aria-hidden="true">✓</span>}
                    {name ?? "All batches"}
                  </button>
                ))}
              </div>
              {opened.length > 0 && <List title="Recently opened" rows={opened} query={query} />}
              <List title="All students · A–Z" rows={inBatch} query={query} />
              <p className={styles.note}>Showing your assigned students only. Full lists and filters are on the web.</p>
            </>
          ) : found.length ? (
            <List title={count(found.length, "result")} rows={found} query={query} />
          ) : (
            <div className={styles.none}>
              <h2>No student found</h2>
              <p>Only your assigned students are searched. Check the spelling, or try the ID or roll number.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function List({ title, rows, query }: { title: string; rows: StudentRow[]; query: string }) {
  return (
    <section>
      <h2 className={styles.label}>{title}</h2>
      <ul className={styles.list}>
        {rows.map((row) => (
          <li key={row.code}>
            <Link href={`/students/${row.code}${query}`}>
              <RowInside row={row} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** One student in a list: face, name, why they are listed. Used here and in Quick add. */
export function RowInside({ row }: { row: Shown }) {
  return (
    <>
      <Avatar name={row.name} photo={row.photo} size={44} />
      <span className={styles.name}>
        <strong>{row.name}</strong>
        <span>
          {row.code} · {row.batch.replace(" ", "\u00a0")} · Roll{"\u00a0"}
          {row.roll}
        </span>
      </span>
      {row.status && (
        <em className={styles.status} data-tone={row.status.tone}>
          {row.status.text}
        </em>
      )}
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M7.5 5l5 5-5 5" />
      </svg>
    </>
  );
}
