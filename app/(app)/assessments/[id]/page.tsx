import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTest } from "@/lib/assessments";
import shared from "../../follow-ups/follow-ups.module.css";
import profile from "../../students/(profile)/[code]/profile.module.css";
import styles from "../assessments.module.css";
import { AskTeacher } from "./ask-teacher";
import { Marks } from "./marks";

type Props = PageProps<"/assessments/[id]">;

export const metadata: Metadata = { title: "Assessment detail" };

export default async function AssessmentPage({ params, searchParams }: Props) {
  const [{ id }, { from, q }] = await Promise.all([params, searchParams]);
  const test = await getTest(id);
  if (!test) notFound();
  const back =
    from === "dashboard"
      ? { name: "dashboard", href: "/dashboard" }
      : from === "follow-ups"
        ? { name: "Follow-ups", href: "/follow-ups" }
        : from === "search"
          ? { name: "search results", href: `/search?q=${encodeURIComponent(typeof q === "string" ? q : "")}` }
          : { name: "Assessments", href: "/assessments" };
  return (
    <div className={shared.page}>
      <Link className={profile.back} href={back.href}>
        <span aria-hidden="true">‹</span> Back to {back.name}
      </Link>
      <h1>Assessment detail</h1>
      <section className={shared.card} aria-labelledby="test">
        <div className={styles.head}>
          <div>
            <h2 id="test">{test.name}</h2>
            <p className={shared.soft}>{test.meta}</p>
          </div>
          <span className={test.status === "Complete" ? styles.good : styles.waiting}>{test.tag}</span>
        </div>
        <div className={styles.bar} aria-hidden="true">
          <div style={{ width: `${test.share * 100}%` }} />
        </div>
        <div className={styles.owner}>
          <p>{test.detail}</p>
          {test.ask && <AskTeacher ask={test.ask} />}
        </div>
      </section>
      <section className={shared.card} aria-labelledby="marks">
        <h2 id="marks">Your students in this test</h2>
        {test.rows.length ? (
          <Marks rows={test.rows} first={test.first} batch={test.batch} />
        ) : (
          <p className={shared.soft}>None of your students are in this test.</p>
        )}
        <p className={styles.note}>
          {test.ask
            ? "Subject teachers enter the marks. If one is pending, ask the teacher."
            : "Marks are entered by subject teachers. Scores are compared only within the same test type."}
        </p>
      </section>
    </div>
  );
}
