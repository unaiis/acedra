import type { Metadata } from "next";
import Link from "next/link";
import { getReviewList } from "@/lib/reviews";
import { getStudentList } from "@/lib/students";
import shared from "../../follow-ups/follow-ups.module.css";
import profile from "../(profile)/[code]/profile.module.css";
import { AllStudents } from "./all-students";
import { ReviewView } from "./review-view";

export async function generateMetadata({ searchParams }: PageProps<"/students">): Promise<Metadata> {
  return { title: (await searchParams).view === "review" ? "Review list" : "My students" };
}

export default async function StudentsPage({ searchParams }: PageProps<"/students">) {
  const [{ view, student, from }, list, reviews] = await Promise.all([searchParams, getStudentList(), getReviewList()]);
  const reviewing = view === "review";
  const fromDashboard = from === "dashboard";
  return (
    <div className={shared.page}>
      {fromDashboard && (
        <Link className={profile.back} href="/dashboard">
          <span aria-hidden="true">‹</span> Back to dashboard
        </Link>
      )}
      <h1>My students</h1>
      <div className={shared.bar}>
        <nav className={shared.views} aria-label="Students">
          <Link href="/students" aria-current={reviewing ? undefined : "page"}>
            All students ({list.rows.length})
          </Link>
          <Link href="/students?view=review" aria-current={reviewing ? "page" : undefined}>
            Review list ({reviews.length})
          </Link>
        </nav>
      </div>
      {reviewing ? (
        <ReviewView reviews={reviews} code={typeof student === "string" ? student : undefined} fromDashboard={fromDashboard} />
      ) : (
        <AllStudents list={list} />
      )}
    </div>
  );
}
