"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";
import { Button, type Tone } from "./button";
import styles from "./demo-button.module.css";

const messages: Record<string, string> = {
  anonymous_provider_disabled: "The demo is not open yet. Please come back later.",
  signup_disabled: "The demo is not open yet. Please come back later.",
  over_request_rate_limit: "Many people opened the demo from your network. Try again in an hour.",
  demo_full: "The demo is full right now. Try again tomorrow.",
};

/** Gives the visitor their own copy of the sample data. A visitor who comes back continues their demo. */
async function openDemo(): Promise<string | null> {
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  if (data.session?.user.is_anonymous) {
    const { error } = await supabase.rpc("start_demo");
    if (!error) return null;
    await supabase.auth.signOut({ scope: "local" });
  }

  const visitor = await supabase.auth.signInAnonymously();
  if (visitor.error) return visitor.error.code ?? "unknown";
  const copy = await supabase.rpc("start_demo");
  if (!copy.error) return null;
  await supabase.auth.signOut({ scope: "local" });
  return copy.error.message;
}

export function DemoButton({ tone = "main", children = "Try the demo" }: { tone?: Tone; children?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setProblem(null);
    const code = await openDemo().catch(() => "unknown");
    if (code === null) {
      router.push("/welcome");
      return;
    }
    setProblem(messages[code] ?? "The demo did not open. Try again in a few minutes.");
    setBusy(false);
  }

  return (
    <div className={styles.demo}>
      <Button tone={tone} onClick={start} disabled={busy}>
        {busy ? "Opening the demo…" : children}
      </Button>
      {problem && <p role="alert">{problem}</p>}
    </div>
  );
}
