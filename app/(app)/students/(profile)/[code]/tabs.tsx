"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { NewFollowUp } from "@/components/new-follow-up";
import styles from "./profile.module.css";

const tabs = [
  { slug: "", label: "Overview" },
  { slug: "attendance", label: "Attendance" },
  { slug: "performance", label: "Performance" },
  { slug: "observations", label: "Observations" },
  { slug: "parent-communication", label: "Parent communication" },
  { slug: "follow-ups", label: "Follow-ups" },
];

/** Back goes to the page the mentor came from, also after changing tabs. */
export function usePlace(): { name: string; href: string } {
  const params = useSearchParams();
  const code = usePathname().split("/")[2];
  switch (params.get("from")) {
    case "dashboard":
      return { name: "dashboard", href: "/dashboard" };
    case "follow-ups":
      return { name: "Follow-ups", href: "/follow-ups" };
    case "parent-communication":
      return { name: "Parent communication", href: "/parent-communication" };
    case "review":
      return { name: "Review list", href: `/students?view=review&student=${code}` };
    case "search":
      return { name: "search results", href: `/search?q=${encodeURIComponent(params.get("q") ?? "")}` };
    default: {
      // The phone list keeps its search and batch in the address.
      const kept = new URLSearchParams([...params].filter(([key]) => key === "q" || key === "batch"));
      return { name: "My students", href: `/students${kept.size ? `?${kept}` : ""}` };
    }
  }
}

export function BackLink() {
  const { name, href } = usePlace();
  return (
    <Link className={styles.back} href={href}>
      <span aria-hidden="true">‹</span> Back to {name}
    </Link>
  );
}

export function TabLink({ code, slug, ...props }: { code: string; slug: string } & Omit<React.ComponentProps<typeof Link>, "href">) {
  const query = useSearchParams().toString();
  return <Link href={`/students/${code}${slug && `/${slug}`}${query && `?${query}`}`} scroll={false} {...props} />;
}

export function Tabs({ code }: { code: string }) {
  const here = usePathname().split("/")[3] ?? "";
  const bar = useRef<HTMLElement>(null);
  // On a narrow screen the bar scrolls sideways: keep the open tab in sight.
  useEffect(() => {
    const tab = bar.current?.querySelector<HTMLElement>("[aria-current]");
    if (tab) bar.current!.scrollLeft = tab.offsetLeft - (bar.current!.clientWidth - tab.offsetWidth) / 2;
  }, [here]);
  return (
    <nav ref={bar} className={styles.tabs} aria-label="Student profile">
      {tabs.map(({ slug, label }) => (
        <TabLink key={slug} code={code} slug={slug} aria-current={slug === here ? "page" : undefined}>
          {label}
        </TabLink>
      ))}
    </nav>
  );
}

export function Actions({ student, options }: Required<Pick<React.ComponentProps<typeof NewFollowUp>, "student" | "options">>) {
  const { code } = student;
  const here = usePathname().split("/")[3];
  return (
    <div className={styles.actions}>
      {here !== "observations" && (
        <TabLink code={code} slug="observations">
          Add observation
        </TabLink>
      )}
      <NewFollowUp student={student} options={options} />
      {here !== "parent-communication" && (
        <TabLink code={code} slug="parent-communication" className={styles.light}>
          Prepare parent update
        </TabLink>
      )}
    </div>
  );
}
