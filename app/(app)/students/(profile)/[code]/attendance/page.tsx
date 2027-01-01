import { notFound } from "next/navigation";
import { getAttendance } from "@/lib/records";
import { getStudent } from "@/lib/student";
import { AttendanceView } from "./attendance-view";

export default async function StudentAttendance({ params }: { params: Promise<{ code: string }> }) {
  const student = await getStudent((await params).code);
  if (!student) notFound();
  return (
    <AttendanceView {...await getAttendance(student)} student={{ code: student.code, name: student.full_name, batch: student.batches.name }} />
  );
}
