import type { Metadata } from "next";
import Link from "next/link";
import { StudentTable } from "@/components/student-table";
import { count } from "@/lib/format";
import { search } from "@/lib/students";
import shared from "../follow-ups/follow-ups.module.css";
import profile from "../students/(profile)/[code]/profile.module.css";
import styles from "./search.module.css";

export const metadata: Metadata = { title: "Search" };

const places: Record<string, string> = {
  students: "My students",
  "parent-communication": "Parent communication",
  "follow-ups": "Follow-ups",
  assessments: "Assessments",
};

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 60) : "";
  const from = typeof params.from === "string" && Object.hasOwn(places, params.from) ? params.from : null;
  const found = query ? await search(query) : null;
  const { students = [], tests = [] } = found ?? {};
  const title = !query
    ? "Type a name, ID or roll number"
    : students.length || tests.length
      ? `${[students.length && count(students.length, "student"), tests.length && count(tests.length, "assessment")].filter(Boolean).join(" and ")} for “${query}”`
      : `No student or assessment found for “${query}”`;
  return (
    <div className={shared.page}>
      <Link className={profile.back} href={from ? `/${from}` : "/dashboard"}>
        <span aria-hidden="true">‹</span> Back to {from ? places[from] : "Dashboard"}
      </Link>
      <h1>Search</h1>
      <section className={shared.card}>
        <h2 role="status">{title}</h2>
        <p className={shared.soft}>
          {query && !students.length && !tests.length
            ? "Only your assigned students are searched. Check the spelling, or try the ID or roll number."
            : "Searches your assigned students by name, ID or roll number, and your assessments."}
        </p>
        {students.length > 0 && (
          <div className={styles.results}>
            <StudentTable rows={students} month={found!.month} label="Students found" query={`?from=search&q=${encodeURIComponent(query)}`} />
          </div>
        )}
        {tests.length > 0 && (
          <ul className={styles.tests} aria-label="Assessments found">
            {tests.map((test) => (
              <li key={test.id}>
                <Link href={`/assessments/${test.id}?from=search&q=${encodeURIComponent(query)}`}>
                  <strong>{test.name}</strong>
                  <span>{test.note}</span>
                  <span>{test.results}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
