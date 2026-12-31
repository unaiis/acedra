"use client";

import { useRef } from "react";
import { Button, LinkButton } from "@/components/button";
import styles from "./welcome.module.css";

export function WrongList() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Button tone="soft" onClick={() => dialog.current?.showModal()}>
        Something is missing or wrong
      </Button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="wrong-title"
        onClick={(event) => event.target === dialog.current && dialog.current.close()}
      >
        <div>
          <h2 id="wrong-title">Ask your admin to fix the list</h2>
          <p>
            Only an admin can change batch assignments. Tell them who is missing or who should not be here. Acedra sends
            no message for you.
          </p>
          <p>You can keep going with the current list.</p>
          <div className={styles.dialogActions}>
            <LinkButton tone="soft" href="/welcome/records">
              Continue with this list
            </LinkButton>
            <Button tone="soft" onClick={() => dialog.current?.close()}>
              Back to the list
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
