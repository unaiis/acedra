"use client";

import { useId, useState } from "react";
import styles from "./field.module.css";

type Props = { label: string; help?: string; error?: string; invalid?: boolean } & React.ComponentProps<"input">;

export function Field({ label, help, error, invalid = Boolean(error), type = "text", ...input }: Props) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const isPassword = type === "password";
  const note = error ?? help;

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.box} data-invalid={invalid || undefined}>
        <input
          id={id}
          type={isPassword && shown ? "text" : type}
          aria-invalid={invalid || undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          {...input}
        />
        {isPassword && (
          <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? "Hide password" : "Show password"}>
            {shown ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {note && (
        <p id={`${id}-note`} className={error ? styles.error : styles.help} role={error ? "alert" : undefined}>
          {note}
        </p>
      )}
    </div>
  );
}
