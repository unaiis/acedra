"use client";

import { useFormStatus } from "react-dom";
import styles from "./layout.module.css";

export function SignOutButton({ isDemo }: { isDemo: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button className={styles.signOut} type="submit" disabled={pending}>
      {isDemo ? (pending ? "Ending…" : "End demo") : pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
