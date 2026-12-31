"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";
import styles from "../../account.module.css";

/** Opens the links in invite and password reset emails. */
async function openLink(): Promise<string> {
  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const read = (name: string) => query.get(name) ?? hash.get(name);
  // Take the one-time key out of the address bar and the browser history.
  window.history.replaceState(null, "", "/auth/open");

  const isReset = read("type") === "recovery";
  const next = isReset ? "/new-password" : "/set-up-account";
  const expired = isReset ? "/reset-password?expired=1" : "/invite-expired";
  const supabase = createClient();

  const code = query.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return error ? expired : next;
  }
  const access_token = hash.get("access_token");
  const refresh_token = hash.get("refresh_token");
  if (access_token && refresh_token) {
    const { error } = await supabase.auth.setSession({ access_token, refresh_token });
    return error ? expired : next;
  }
  return expired;
}

export default function OpenLinkPage() {
  const router = useRouter();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    openLink()
      .catch(() => "/invite-expired")
      .then((path) => router.replace(path));
  }, [router]);

  return (
    <p className={styles.lead} role="status">
      Opening your link…
    </p>
  );
}
