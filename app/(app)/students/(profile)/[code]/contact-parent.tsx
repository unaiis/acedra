"use client";

import { useState } from "react";
import { Drawer } from "@/components/drawer";
import buttons from "@/components/button.module.css";
import type { QuickViewData } from "@/lib/quick-view";
import { useQuickAdd } from "../../../quick-add";
import styles from "./contact-parent.module.css";

type Props = { student: string; guardians: QuickViewData["guardians"]; dates: string; children: React.ReactNode };

const ways = [
  {
    channel: "phone",
    label: "Call",
    path: "M5 3.67h2.17L8.42 7 6.75 8.17a8.33 8.33 0 0 0 5.33 5.33l1.17-1.67 3.33 1.25v2.17a1.67 1.67 0 0 1-1.67 1.67A13.75 13.75 0 0 1 3.33 5.33 1.67 1.67 0 0 1 5 3.67Z",
  },
  {
    channel: "whatsapp",
    label: "WhatsApp",
    path: "M7.5 7.08c0 2.92 2.5 5.42 5.42 5.42M2.92 17.08 4 13.42A7.08 7.08 0 1 1 6.67 16l-3.75 1.08Z",
  },
];

/** The number to check first, then the form to log the call. No app opens: the parents are made up. */
export function ContactParent({ student, guardians, dates, children }: Props) {
  const [open, setOpen] = useState(false);
  const quickAdd = useQuickAdd();
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        {children}
      </button>
      <Drawer open={open} title="Contact parent" onClose={() => setOpen(false)}>
        {guardians.length > 1 && <p className={styles.dates}>{dates}</p>}
        {guardians.map((row) => (
          <section key={row.id} className={styles.parent} aria-label={row.full_name}>
            <div className={styles.contact}>
              <h3>
                {/* Some records have no name, only "Mother of …". */}
                {row.full_name}
                {!row.full_name.endsWith(` of ${student}`) && ` · ${row.relation} of ${student}`}
              </h3>
              <p className={row.verified ? styles.verified : styles.check}>
                {row.verified ? "Verified parent contact" : "Not verified · check the name before you share anything"}
              </p>
              <p className={styles.number}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
                {row.phone_masked}
              </p>
            </div>
            {guardians.length === 1 && <p className={styles.dates}>{dates}</p>}
            <div className={styles.ways}>
              {ways.map(({ channel, label, path }) => (
                <button
                  key={channel}
                  type="button"
                  className={`${buttons.button} ${buttons.main}`}
                  aria-label={`${label} ${row.full_name}`}
                  onClick={() => {
                    setOpen(false);
                    quickAdd("contact", { channel, guardian: row.id });
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.42" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={path} />
                  </svg>
                  {label}
                </button>
              ))}
            </div>
          </section>
        ))}
        <p className={styles.hint}>Demo: parents are made up, so no app opens. Log the call or message next.</p>
      </Drawer>
    </>
  );
}
