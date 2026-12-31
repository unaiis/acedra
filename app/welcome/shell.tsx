import { Brand } from "@/components/brand";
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

export function Shell({ step, title, body, problem, actions, children }: Props) {
  return (
    <main className={styles.split}>
      <div className={styles.intro}>
        <Brand />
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

export function StageTop({ title, detail, pill }: { title: string; detail: string; pill: string }) {
  return (
    <div className={styles.top}>
      <div>
        <h2>{title}</h2>
        <p>{detail}</p>
      </div>
      <span className={styles.pill}>{pill}</span>
    </div>
  );
}
