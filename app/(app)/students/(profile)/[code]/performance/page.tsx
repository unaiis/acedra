import { notFound } from "next/navigation";
import { getPerformance } from "@/lib/records";
import { getStudent } from "@/lib/student";
import { PerformanceView } from "./performance-view";

export default async function StudentPerformance({ params }: { params: Promise<{ code: string }> }) {
  const student = await getStudent((await params).code);
  if (!student) notFound();
  return <PerformanceView types={getPerformance(student)} />;
}
