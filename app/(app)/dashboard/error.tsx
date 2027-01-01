"use client";

import { Button, LinkButton } from "@/components/button";
import AppError from "../error";
import styles from "./today.module.css";

export default function DashboardError(props: { error: Error; retry: () => void }) {
  return (
    <>
      <div className={styles.web}>
        <AppError {...props} />
      </div>
      <div className={styles.page} data-phone-page>
        <section className={styles.message}>
          <span aria-hidden="true">!</span>
          <h1>Today did not load</h1>
          <p>The problem is on our side. Your students’ records have not changed.</p>
          <Button onClick={() => props.retry()}>Try again</Button>
          <LinkButton tone="soft" href="/students">
            Open Students
          </LinkButton>
        </section>
      </div>
    </>
  );
}
