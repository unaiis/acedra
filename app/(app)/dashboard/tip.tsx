"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/button";
import styles from "./dashboard.module.css";

type Action = { label: string; act: () => void };
type Props = {
  as?: "div" | "li";
  place: "map" | "cards";
  step: 1 | 2;
  title: string;
  body: string;
  main: Action;
  other: Action;
  onClose: () => void;
};

/** A first-visit tip. The rest of the page is dimmed and cannot be used until the tip is closed. */
export function Tip({ as: Tag = "div", place, step, title, body, main, other, onClose }: Props) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.parentElement?.parentElement?.scrollIntoView({ block: "nearest" });
    box.current?.querySelector("button")?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") onClose();
    if (event.key !== "Tab") return;
    const buttons = [...box.current!.querySelectorAll("button")];
    const next = event.shiftKey ? -1 : 1;
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    buttons[(index + next + buttons.length) % buttons.length].focus();
    event.preventDefault();
  }

  return (
    <Tag className={styles.tipHolder}>
      <div className={styles.shield} />
      <div
        ref={box}
        className={`${styles.tip} ${place === "map" ? styles.tipMap : styles.tipCards}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tip-title"
        aria-describedby="tip-body"
        onKeyDown={onKeyDown}
      >
        <p className={styles.tipStep}>Tip {step} of 2</p>
        <h3 id="tip-title">{title}</h3>
        <p id="tip-body">{body}</p>
        <div className={styles.tipActions}>
          <Button onClick={main.act}>{main.label}</Button>
          <Button tone="soft" onClick={other.act}>
            {other.label}
          </Button>
        </div>
      </div>
    </Tag>
  );
}
