"use client";

import { Button } from "@/components/button";
import styles from "./dashboard/dashboard.module.css";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <main className={styles.page}>
      <h1>This page did not load</h1>
      <p className={styles.soft}>The problem is on our side. Your students’ records have not changed.</p>
      <div>
        <Button onClick={() => retry()}>Try again</Button>
      </div>
    </main>
  );
}
