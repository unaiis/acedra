"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useToast } from "@/components/toast";
import type { Report } from "@/lib/report";
import buttons from "@/components/button.module.css";
import form from "@/components/follow-up-form.module.css";
import shared from "../../../../follow-ups/follow-ups.module.css";
import styles from "./report.module.css";

type Props = { reports: Report[]; foot: string; file: string; code: string; name: string; batch: string };

/** What is on the right is what goes in the PDF, word for word. */
export function ReportView({ reports, foot, file, code, name, batch }: Props) {
  const id = useId();
  const toast = useToast();
  const params = useSearchParams();
  const noteBox = useRef<HTMLTextAreaElement>(null);
  const [key, setKey] = useState(reports[0].key);
  const [note, setNote] = useState("");
  const [state, setState] = useState<"check" | "making" | "done">("check");
  const [error, setError] = useState<{ in: "note" | "form"; text: string } | null>(null);
  const report = reports.find((row) => row.key === key)!;
  const about = `${code} · ${batch} · ${report.dates}`;
  const sections = note.trim() ? [...report.sections, { title: "Mentor note", lines: note.trim().split(/\n+/) }] : report.sections;
  const next = new URLSearchParams(params);
  next.set("log", "open");

  // A changed report needs a new check and a new download.
  function change(run: () => void) {
    run();
    setError(null);
    setState("check");
  }

  async function download() {
    setState("making");
    setError(null);
    try {
      const { makePdf } = await import("./make-pdf");
      const result = await makePdf({ name, about, sections, foot });
      if ("cannotWrite" in result) {
        setError({ in: "note", text: `The PDF cannot show “${result.cannotWrite}”. Write the note in English letters, without emoji.` });
        setState("check");
        noteBox.current?.focus();
        return;
      }
      const url = URL.createObjectURL(new Blob([result.bytes], { type: "application/pdf" }));
      const link = Object.assign(document.createElement("a"), { href: url, download: file });
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setState("done");
      toast({ title: "Report downloaded", detail: "Share it by WhatsApp or in a meeting, then log the contact" });
    } catch (problem) {
      console.error("The report was not made:", problem);
      setError({ in: "form", text: "The PDF was not made. Check your internet, then try again. Your note is still here." });
      setState("check");
    }
  }

  return (
    <div className={styles.columns}>
      <section className={`${shared.card} ${styles.options}`} aria-labelledby={`${id}-o`}>
        <div>
          <h2 id={`${id}-o`}>Report options</h2>
          <p className={shared.soft}>Check, approve, then download</p>
        </div>
        <div className={form.field}>
          <label htmlFor={`${id}-p`}>Period</label>
          <select id={`${id}-p`} value={key} disabled={state === "making"} onChange={(event) => change(() => setKey(event.target.value))}>
            {reports.map((row) => (
              <option key={row.key} value={row.key}>
                {row.choice}
              </option>
            ))}
          </select>
        </div>
        <div>
          <h3>Data check</h3>
          <dl className={styles.checks}>
            {report.checks.map((check) => (
              <div key={check.name}>
                <dt>{check.name}</dt>
                <dd className={check.good ? styles.good : styles.gap}>{check.tag}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className={form.field}>
          <label htmlFor={`${id}-n`}>Mentor note (optional)</label>
          <textarea
            ref={noteBox}
            id={`${id}-n`}
            rows={3}
            maxLength={600}
            value={note}
            readOnly={state === "making"}
            onChange={(event) => change(() => setNote(event.target.value))}
            aria-invalid={error?.in === "note" || undefined}
            aria-describedby={error?.in === "note" ? `${id}-e` : undefined}
          />
          {error?.in === "note" && (
            <p id={`${id}-e`} className={form.error}>
              {error.text}
            </p>
          )}
        </div>
        <div role="alert">{error?.in === "form" && <p className={form.error}>{error.text}</p>}</div>
        {state === "done" ? (
          <Link className={`${buttons.button} ${buttons.main}`} href={`/students/${code}/parent-communication?${next}`}>
            Log contact
          </Link>
        ) : (
          <button type="button" className={`${buttons.button} ${buttons.main}`} disabled={state === "making"} onClick={download}>
            {state === "making" ? "Making the PDF…" : "Approve and download PDF"}
          </button>
        )}
        <p className={shared.soft}>Share the PDF by WhatsApp or in a meeting, then log the contact.</p>
      </section>
      <section className={`${shared.card} ${styles.preview}`} aria-label="Preview of the report">
        <article className={styles.paper}>
          <p className={styles.brand}>Acedra · Progress report</p>
          <h2>{name}</h2>
          <p className={shared.soft}>{about}</p>
          {sections.map((section) => (
            <div key={section.title}>
              <h3>{section.title}</h3>
              {section.lines.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          ))}
          <p className={shared.soft}>{foot}</p>
        </article>
      </section>
    </div>
  );
}
