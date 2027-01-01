import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getReports } from "@/lib/report";
import { getStudent } from "@/lib/student";
import shared from "../../../../follow-ups/follow-ups.module.css";
import profile from "../../../(profile)/[code]/profile.module.css";
import { TabLink } from "../../../(profile)/[code]/tabs";
import { ReportView } from "./report-view";

export const metadata: Metadata = { title: "Progress report" };

export default async function ReportPage({ params }: PageProps<"/students/[code]/report">) {
  const student = await getStudent((await params).code);
  if (!student) notFound();
  const { reports, foot, file } = await getReports(student);
  return (
    <div className={shared.page}>
      <TabLink className={profile.back} code={student.code} slug="parent-communication">
        <span aria-hidden="true">‹</span> Back to {student.full_name}
      </TabLink>
      <h1>Progress report</h1>
      <ReportView reports={reports} foot={foot} file={file} code={student.code} name={student.full_name} batch={student.batches.name} />
    </div>
  );
}
