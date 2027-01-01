import type { Metadata } from "next";
import Link from "next/link";
import { getTests } from "@/lib/assessments";
import shared from "../follow-ups/follow-ups.module.css";
import profile from "../students/(profile)/[code]/profile.module.css";
import { TestList } from "./list";

export const metadata: Metadata = { title: "Assessments" };

export default async function AssessmentsPage({ searchParams }: PageProps<"/assessments">) {
  const [{ from }, { rows, batches, updated }] = await Promise.all([searchParams, getTests()]);
  return (
    <div className={shared.page}>
      {from === "dashboard" && (
        <Link className={profile.back} href="/dashboard">
          <span aria-hidden="true">‹</span> Back to dashboard
        </Link>
      )}
      <h1>Assessments</h1>
      <TestList rows={rows} batches={batches} updated={updated} />
    </div>
  );
}
