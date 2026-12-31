"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icon";
import styles from "./layout.module.css";

export function NavLink({ href, icon, label, children }: { href: string; icon: IconName; label: string; children?: React.ReactNode }) {
  const path = usePathname();
  // Search shows students, so My students stays marked there, as in the design.
  const here = path === href || path.startsWith(`${href}/`) || (href === "/students" && path === "/search");
  return (
    <Link className={styles.link} href={href} aria-current={here ? "page" : undefined}>
      <Icon name={icon} />
      <span>{label}</span>
      {children}
    </Link>
  );
}
