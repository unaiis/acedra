import { Brand } from "@/components/brand";
import { DemoLabel } from "@/components/demo-label";
import { getSession } from "@/lib/session";
import styles from "./welcome.module.css";

const steps = ["Your students", "Records", "Your day"];

type Props = {
  step: 1 | 2 | 3;
  title: string;
  body: string;
  problem: string;
  actions: React.ReactNode;
  children: React.ReactNode;
};

export async function Shell({ step, title, body, problem, actions, children }: Props) {
  const { isDemo } = await getSession();
  return (
    <main className={styles.split}>
      <div className={styles.intro}>
        <div className={styles.header}>
          <Brand />
          {isDemo && <DemoLabel />}
        </div>
        <ol className={styles.steps} aria-label={`Step ${step} of ${steps.length}`}>
          {steps.map((name, index) => (
            <li key={name} data-done={index < step || undefined} aria-current={index + 1 === step ? "step" : undefined}>
              {index + 1}. {name}
            </li>
          ))}
        </ol>
        <h1>{title}</h1>
        <p className={styles.body}>{body}</p>
        <div className={styles.problem}>
          <h2>The problem this solves</h2>
          <p>{problem}</p>
        </div>
      </div>
      <section className={styles.stage}>{children}</section>
      <div className={styles.actions}>{actions}</div>
    </main>
  );
}
