"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icon";
import styles from "./layout.module.css";

function useHere(href: string) {
  const path = usePathname();
  // Search shows students, so My students stays marked there, as in the design.
  return path === href || path.startsWith(`${href}/`) || (href === "/students" && path === "/search");
}

export function NavLink({ href, icon, label, children }: { href: string; icon: IconName; label: string; children?: React.ReactNode }) {
  const here = useHere(href);
  return (
    <Link className={styles.link} href={href} aria-current={here ? "page" : undefined}>
      <Icon name={icon} />
      <span>{label}</span>
      {children}
    </Link>
  );
}

/** One tab at the bottom of a phone. Your profile opens from Today, so Today stays marked there. */
export function TabLink({ href, icon, label }: { href: string; icon: IconName; label: string }) {
  const here = useHere(href);
  const profile = usePathname() === "/profile" && href === "/dashboard";
  return (
    <Link className={styles.tab} href={href} aria-current={here ? "page" : profile ? "true" : undefined}>
      <Icon name={icon} />
      <span>{label}</span>
    </Link>
  );
}
