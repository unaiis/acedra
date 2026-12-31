import type { Metadata } from "next";
import { LinkButton } from "@/components/button";
import styles from "../account.module.css";

export const metadata: Metadata = { title: "This invite has expired" };

export default function InviteExpiredPage() {
  return (
    <>
      <h1>This invite has expired</h1>
      <p className={styles.lead}>
        Ask your admin to send a new one. If you already chose a password, you can sign in.
      </p>
      <LinkButton href="/sign-in">Go to sign in</LinkButton>
    </>
  );
}
