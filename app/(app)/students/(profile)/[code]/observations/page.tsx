import { notFound } from "next/navigation";
import { shortDate } from "@/lib/format";
import { requireMentor } from "@/lib/session";
import { getStudent, newestObservations } from "@/lib/student";
import { ObservationsView } from "./observations-view";

export default async function StudentObservations({ params }: { params: Promise<{ code: string }> }) {
  const [{ person }, student] = await Promise.all([requireMentor(), params.then(({ code }) => getStudent(code))]);
  if (!student) notFound();
  return (
    <ObservationsView
      student={{ code: student.code, name: student.full_name, photo: student.photo_path, batch: student.batches.name }}
      notes={newestObservations(student).map((row) => ({
        id: row.id,
        category: row.category,
        note: row.note,
        by: `${shortDate(row.noted_on)} · by ${row.author.id === person.id ? "you" : row.author.full_name}`,
      }))}
    />
  );
}
