"use client";

import Link from "next/link";
import { useFormStatus } from "react-dom";
import styles from "./button.module.css";

export type Tone = "main" | "soft" | "plain" | "light";

export function Button({ tone = "main", ...props }: { tone?: Tone } & React.ComponentProps<"button">) {
  return <button type="button" className={`${styles.button} ${styles[tone]}`} {...props} />;
}

export function LinkButton({ tone = "main", ...props }: { tone?: Tone } & React.ComponentProps<typeof Link>) {
  return <Link className={`${styles.button} ${styles[tone]}`} {...props} />;
}

/** Sends the form it is in, and cannot be pressed twice. */
export function SubmitButton({ tone = "main", busy, children }: { tone?: Tone; busy: string; children: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${styles.button} ${styles[tone]}`} disabled={pending}>
      {pending ? busy : children}
    </button>
  );
}
