import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LinkButton } from "@/components/button";
import { requireMentor } from "@/lib/session";
import styles from "./page.module.css";

/** Pages that are designed but not built yet. Remove a line here when its real page is ready. */
const pages: Record<string, { title: string; body: string }> = {
  students: { title: "My students", body: "All your students by batch, with their records, reviews and notes." },
  "parent-communication": { title: "Parent communication", body: "Which parents are due an update, and the log of every contact." },
  "follow-ups": { title: "Follow-ups", body: "Every promise you made, who owns it, and how it ended." },
  assessments: { title: "Assessments", body: "Which tests have results, which are waiting, and who to ask." },
  settings: { title: "Settings", body: "Your profile and how the app reminds you." },
  search: { title: "Search", body: "Find a student or a test by name or number." },
  help: { title: "Help", body: "Short answers, and the two dashboard tips whenever you want them again." },
};

type Props = { params: Promise<{ page: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: pages[(await params).page[0]]?.title ?? "Page not found" };
}

export default async function ComingPage({ params }: Props) {
  const { page } = await params;
  const coming = Object.hasOwn(pages, page[0]) ? pages[page[0]] : undefined;
  if (!coming) notFound();
  await requireMentor();
  return (
    <section className={styles.page}>
      <h1>{coming.title}</h1>
      <div className={styles.card}>
        <h2>This page is being built</h2>
        <p>{coming.body}</p>
        <div className={styles.actions}>
          <LinkButton href="/dashboard">Back to dashboard</LinkButton>
          {page[0] === "help" && (
            <LinkButton tone="soft" href="/dashboard?tips=1">
              Show the dashboard tips
            </LinkButton>
          )}
        </div>
      </div>
    </section>
  );
}
