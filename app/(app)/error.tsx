"use client";

import { Button } from "@/components/button";
import styles from "../error.module.css";

/** Keeps the menu on screen when one page inside the app fails. */
export default function AppError({ retry }: { error: Error; retry: () => void }) {
  return (
    <section className={styles.page}>
      <h1>This page did not load</h1>
      <p>The problem is on our side. Your students’ records have not changed.</p>
      <Button onClick={() => retry()}>Try again</Button>
    </section>
  );
}
