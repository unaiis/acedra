import { notFound } from "next/navigation";
import { TabLink } from "../tabs";
import styles from "../profile.module.css";

/** Parts of the profile that are designed but not built yet. Remove a line here when the real page is ready. */
const parts: Record<string, { title: string; body: string }> = {
  attendance: { title: "Attendance", body: "Every class this month, who entered it and when." },
  performance: { title: "Performance", body: "Results by test type, with missing marks shown as Pending." },
  observations: { title: "Observations", body: "Your notes about this student, and a place to add a new one." },
  "parent-communication": { title: "Parent communication", body: "The parent’s contact, what to say, and the log of every contact." },
  "follow-ups": { title: "Follow-ups", body: "What was promised, by whom and by when." },
  review: { title: "Review", body: "The evidence for this review, and your decision." },
};

export default async function ComingPart({ params }: { params: Promise<{ code: string; tab: string[] }> }) {
  const { code, tab } = await params;
  if (tab.length > 1 || !Object.hasOwn(parts, tab[0])) notFound();
  const { title, body } = parts[tab[0]];
  return (
    <section className={styles.card}>
      <h2>{title}</h2>
      <p className={styles.soft}>{body} This part is being built.</p>
      <p>
        <TabLink code={code} slug="" className={styles.textLink}>
          Go to Overview
        </TabLink>
      </p>
    </section>
  );
}
