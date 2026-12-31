"use client";

import { useEffect, useId, useRef } from "react";
import styles from "./drawer.module.css";

/** A panel over the page. Escape, the X and a click outside close it. Its contents stay, so nothing typed is lost. */
export function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const box = dialog.current!;
    if (open && !box.open) {
      box.showModal();
      box.querySelector<HTMLElement>("[data-first], select, input:not([type=hidden])")?.focus();
    }
    if (!open && box.open) box.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className={styles.drawer}
      aria-labelledby={id}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
    >
      <div className={styles.inside}>
        <header>
          <h2 id={id}>{title}</h2>
          <button type="button" className={styles.close} aria-label="Close" onClick={() => dialog.current?.close()}>
            <svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
              <path d="M1 1l10 10M11 1L1 11" />
            </svg>
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
