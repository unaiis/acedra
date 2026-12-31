"use client";

import { createContext, useCallback, useContext, useEffect, useState, useTransition } from "react";
import styles from "./toast.module.css";

type Message = { title: string; detail?: string; undo?: () => Promise<boolean>; undone?: string; undoneDetail?: string };
const ToastContext = createContext<(message: Message) => void>(() => {});
export const useToast = () => useContext(ToastContext);

const showFor = 10_000;

/** A short message after saving. It stays while the pointer or the keyboard is on it. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState<Message | null>(null);
  const [held, setHeld] = useState(false);
  const [busy, startUndo] = useTransition();
  const show = useCallback((next: Message) => {
    setHeld(false);
    setMessage(next);
  }, []);

  useEffect(() => {
    if (!message || held || busy) return;
    const timer = setTimeout(() => setMessage(null), showFor);
    return () => clearTimeout(timer);
  }, [message, held, busy]);

  function undo({ undo: run, undone, detail, undoneDetail = detail }: Message) {
    startUndo(async () => {
      const done = await run!().catch(() => false);
      show(done ? { title: undone ?? "Undone", detail: undoneDetail } : { title: "Undo did not work", detail: "It is still saved." });
    });
  }

  return (
    <ToastContext value={show}>
      {children}
      <div className={styles.place} role="status">
        {message && (
          <div
            className={styles.toast}
            onPointerEnter={() => setHeld(true)}
            onPointerLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={() => setHeld(false)}
          >
            <div>
              <p className={styles.title}>{message.title}</p>
              {message.detail && <p className={styles.detail}>{message.detail}</p>}
            </div>
            {message.undo && (
              <button type="button" disabled={busy} onClick={() => undo(message)}>
                {busy ? "Undoing…" : "Undo"}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext>
  );
}
