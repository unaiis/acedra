import { notFound } from "next/navigation";
import { getFormOptions } from "@/lib/follow-ups";
import { shortDate } from "@/lib/format";
import { getQuickView } from "@/lib/quick-view";
import { getOverview, getStudent } from "@/lib/student";
import { QuickView } from "./quick-view";
import { TabLink } from "./tabs";
import styles from "./profile.module.css";

export default async function OverviewPage({ params }: { params: Promise<{ code: string }> }) {
  const student = await getStudent((await params).code);
  if (!student) notFound();
  const [{ facts, statements, activity }, quick, options] = await Promise.all([getOverview(student), getQuickView(student), getFormOptions()]);
  return (
    <>
      <ul className={styles.facts}>
        {facts.map((fact) => (
          <li key={fact.label}>
            <TabLink code={student.code} slug={fact.tab}>
              <span className={styles.label}>{fact.label}</span>
              <span className={styles.value}>{fact.value}</span>
              <span className={styles.soft}>{fact.note}</span>
            </TabLink>
          </li>
        ))}
      </ul>
      <div className={styles.columns}>
        <section className={styles.card} aria-labelledby="briefing">
          <h2 id="briefing">Progress briefing</h2>
          <p className={styles.soft}>Written from the records · check before you use it</p>
          <ul className={styles.statements}>
            {statements.map(({ text, source }) => (
              <li key={text}>
                <p>{text}</p>
                <p className={styles.soft}>{source}</p>
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.card} aria-labelledby="activity">
          <h2 id="activity">Recent activity</h2>
          {activity.length ? (
            <ol className={styles.activity}>
              {activity.map(({ on, title, note }) => (
                <li key={title + on}>
                  <time dateTime={on}>{shortDate(on)}</time>
                  <div>
                    <p>{title}</p>
                    <p className={styles.soft}>{note}</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className={styles.soft}>Nothing recorded yet.</p>
          )}
        </section>
      </div>
      <QuickView
        data={quick}
        options={options}
        student={{ code: student.code, name: student.full_name, photo: student.photo_path, batch: student.batches.name, roll: student.roll_no }}
      />
    </>
  );
}
