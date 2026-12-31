"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Icon } from "@/components/icon";
import styles from "./layout.module.css";

const pause = 250;

/** Results appear while typing. Enter works too, also before the page's scripts are ready. */
export function SearchBox() {
  const router = useRouter();
  const path = usePathname();
  const query = useSearchParams().get("q") ?? "";
  const searching = path === "/search";
  const [value, setValue] = useState(searching ? query : "");
  const [wasSearching, setWasSearching] = useState(searching);
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Leaving the results empties the box. Coming back with Back fills it again.
  if (searching !== wasSearching) {
    setWasSearching(searching);
    if (!searching) setValue("");
    else if (!value) setValue(query);
  }
  useEffect(() => {
    if (path !== "/search") clearTimeout(timer.current);
  }, [path]);

  function go(text: string) {
    clearTimeout(timer.current);
    const here = new URL(window.location.href);
    const place = here.pathname.split("/")[1];
    const already = place === "search";
    const params = new URLSearchParams({ q: text.trim() });
    const from = already ? here.searchParams.get("from") : place;
    if (from) params.set("from", from);
    if (already) router.replace(`/search?${params}`);
    else if (text.trim()) router.push(`/search?${params}`);
  }

  return (
    <form
      className={styles.search}
      role="search"
      action="/search"
      onSubmit={(event) => {
        event.preventDefault();
        go(value);
      }}
    >
      <Icon name="search" size={16} />
      <input
        ref={input}
        name="q"
        type="text"
        enterKeyHint="search"
        autoComplete="off"
        maxLength={60}
        aria-label="Search students and assessments"
        placeholder="Search students, assessments..."
        value={value}
        onChange={(event) => {
          const text = event.target.value;
          setValue(text);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => go(text), pause);
        }}
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            setValue("");
            go("");
            input.current?.focus();
          }}
        >
          <span aria-hidden="true">✕</span>
        </button>
      )}
    </form>
  );
}
