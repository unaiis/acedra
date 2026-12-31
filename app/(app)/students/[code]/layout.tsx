import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { getFormOptions } from "@/lib/follow-ups";
import { requireMentor } from "@/lib/session";
import { getStudent } from "@/lib/student";
import { Actions, BackLink, Tabs } from "./tabs";
import styles from "./profile.module.css";

type Props = { children: React.ReactNode; params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await getStudent((await params).code))?.full_name ?? "Student not found" };
}

export default async function ProfileLayout({ children, params }: Props) {
  const { person } = await requireMentor();
  const student = await getStudent((await params).code);
  if (!student) notFound();
  const options = await getFormOptions();
  return (
    <div className={styles.page}>
      <BackLink />
      <p className={styles.kicker}>Student profile</p>
      <header className={styles.header}>
        <Avatar name={student.full_name} photo={student.photo_path} size={64} />
        <div className={styles.who}>
          <h1>{student.full_name}</h1>
          <p>
            {student.code} · {student.batches.name} · Roll {student.roll_no} · Mentor: {person.full_name}
          </p>
        </div>
        <Actions
          options={options}
          student={{ code: student.code, name: student.full_name, photo: student.photo_path, batch: student.batches.name }}
        />
      </header>
      <Tabs code={student.code} />
      {children}
    </div>
  );
}
