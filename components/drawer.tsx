"use client";

import { useEffect, useId, useRef } from "react";
import styles from "./drawer.module.css";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Asked before closing. False keeps the panel open. */
  mayClose?: () => boolean;
  title: string;
  children: React.ReactNode;
};

/** A panel over the page. Escape, the X and a click outside close it. Its contents stay, so nothing typed is lost. */
export function Drawer({ open, onClose, mayClose, title, children }: Props) {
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

  const close = () => {
    if (mayClose?.() !== false) dialog.current?.close();
  };

  return (
    <dialog
      ref={dialog}
      className={styles.drawer}
      aria-labelledby={id}
      onClose={onClose}
      onCancel={(event) => event.target === event.currentTarget && mayClose?.() === false && event.preventDefault()}
      onClick={(event) => event.target === event.currentTarget && close()}
    >
      <div className={styles.inside}>
        <header>
          <h2 id={id}>{title}</h2>
          <button type="button" className={styles.close} aria-label="Close" onClick={close}>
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
