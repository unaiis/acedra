import { notFound } from "next/navigation";
import { LogContact } from "@/components/log-contact";
import { getFormOptions } from "@/lib/follow-ups";
import { getParentTab, outcomeName } from "@/lib/parents";
import { getStudent } from "@/lib/student";
import { TabLink } from "../tabs";
import profile from "../profile.module.css";
import styles from "./parent.module.css";

export default async function StudentParent({ params, searchParams }: PageProps<"/students/[code]/parent-communication">) {
  const [{ code }, { log: logging }] = await Promise.all([params, searchParams]);
  const student = await getStudent(code);
  if (!student) notFound();
  const [{ guardians, lastContact, nextUpdate, before, log }, options] = await Promise.all([getParentTab(student), getFormOptions()]);
  return (
    <div className={styles.columns}>
      <div className={styles.side}>
        <section className={profile.card} aria-label="Parent">
          {guardians.map((row) => (
            <div key={row.id} className={styles.parent}>
              <div>
                <h2>
                  {row.full_name} · {row.relation}
                </h2>
                <p className={profile.soft}>{row.phone_masked}</p>
              </div>
              <span className={row.verified ? styles.good : styles.check}>{row.verified ? "Verified" : "Not verified"}</span>
            </div>
          ))}
          {guardians.length ? (
            <p className={profile.soft}>Check the name and number before you share anything.</p>
          ) : (
            <p>No parent on record for {student.full_name}.</p>
          )}
          <dl className={styles.dates}>
            <div>
              <dt>Last contact</dt>
              <dd>{lastContact}</dd>
            </div>
            <div>
              <dt>Next update due</dt>
              <dd>{nextUpdate}</dd>
            </div>
          </dl>
        </section>
        <section className={profile.card} aria-labelledby="before">
          <h2 id="before">Before you call</h2>
          <ul className={styles.before}>
            {before.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
          <TabLink className={styles.report} code={student.code} slug="report">
            Create progress report
          </TabLink>
        </section>
      </div>
      <section className={`${profile.card} ${profile.list}`} aria-labelledby="log">
        <header>
          <div>
            <h2 id="log">Contact log</h2>
            <p className={profile.soft}>Calls and messages happen outside Acedra. Record them here.</p>
          </div>
          {guardians.length > 0 && (
            <LogContact
              startOpen={logging === "open"}
              options={options}
              guardians={guardians}
              student={{ code: student.code, name: student.full_name, photo: student.photo_path, batch: student.batches.name }}
            />
          )}
        </header>
        {log.length ? (
          <ol className={styles.log}>
            {log.map((row) => (
              <li key={row.id}>
                <div>
                  <h3>{row.title}</h3>
                  <span className={row.outcome === "spoke" ? styles.good : styles.check}>{outcomeName[row.outcome]}</span>
                </div>
                <p>{row.note}</p>
                <p className={profile.soft}>{row.by}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p>No contacts recorded for {student.full_name} yet.</p>
        )}
      </section>
    </div>
  );
}
