import { notFound } from "next/navigation";
import { CloseFollowUpProvider } from "@/components/close-follow-up";
import { FollowUpTable } from "@/components/follow-up-table";
import { NewFollowUp } from "@/components/new-follow-up";
import buttons from "@/components/button.module.css";
import { getFollowUps, getFormOptions } from "@/lib/follow-ups";
import { getStudent } from "@/lib/student";
import styles from "../profile.module.css";

export default async function StudentFollowUps({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const [student, rows, options] = await Promise.all([getStudent(code), getFollowUps(code), getFormOptions()]);
  if (!student) notFound();
  return (
    <section className={`${styles.card} ${styles.list}`}>
      <header>
        <div>
          <h2>Follow-ups</h2>
          <p className={styles.soft}>What was promised, by whom and by when</p>
        </div>
        <NewFollowUp
          className={`${buttons.button} ${buttons.main}`}
          options={options}
          student={{ code: student.code, name: student.full_name, photo: student.photo_path, batch: student.batches.name }}
        />
      </header>
      {rows.length ? (
        <CloseFollowUpProvider options={options}>
          <FollowUpTable rows={rows} label={`Follow-ups for ${student.full_name}`} oneStudent />
        </CloseFollowUpProvider>
      ) : (
        <p>No follow-ups for {student.full_name} yet.</p>
      )}
    </section>
  );
}
