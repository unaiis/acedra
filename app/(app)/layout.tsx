import { Suspense } from "react";
import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { Avatar } from "@/components/avatar";
import { Brand } from "@/components/brand";
import { DemoLabel } from "@/components/demo-label";
import { ToastProvider } from "@/components/toast";
import { getFreshness, getOpenWork } from "@/lib/dashboard";
import { getQuickAdd } from "@/lib/quick-add";
import { requireMentor } from "@/lib/session";
import { NavLink, TabLink } from "./nav-link";
import { QuickAddButton, QuickAddProvider } from "./quick-add";
import { SearchBox } from "./search-box";
import { SignOutButton } from "./sign-out-button";
import styles from "./layout.module.css";

async function Badge({ of }: { of: "parentsDue" | "followUpsDue" }) {
  const number = (await getOpenWork())[of].length;
  if (!number) return null;
  return (
    <span className={styles.badge}>
      {number}
      <span className="sr-only"> due</span>
    </span>
  );
}

async function DemoNote() {
  const { isDemo } = await requireMentor();
  if (!isDemo) return null;
  return (
    <div className={styles.demo}>
      <DemoLabel />
      <p>Only you can see your changes. They are deleted after 7 days.</p>
    </div>
  );
}

async function Profile() {
  const { isDemo, person } = await requireMentor();
  return (
    <div className={styles.profile}>
      <Avatar name={person.full_name} photo={null} size={40} />
      <div>
        <p className={styles.name}>{person.full_name}</p>
        <p className={styles.role}>Mentor</p>
      </div>
      <form action={signOut}>
        <SignOutButton isDemo={isDemo} />
      </form>
    </div>
  );
}

async function Freshness() {
  return <>{await getFreshness()}</>;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#content">
        Skip to content
      </a>
      <aside className={styles.sidebar}>
        <Link className={styles.brand} href="/dashboard" aria-label="Acedra, go to dashboard">
          <Brand />
        </Link>
        <nav className={styles.nav} aria-label="Main">
          <NavLink href="/dashboard" icon="home" label="Dashboard" />
          <NavLink href="/students" icon="students" label="My students" />
          <NavLink href="/parent-communication" icon="parents" label="Parent communication">
            <Suspense>
              <Badge of="parentsDue" />
            </Suspense>
          </NavLink>
          <NavLink href="/follow-ups" icon="followUps" label="Follow-ups">
            <Suspense>
              <Badge of="followUpsDue" />
            </Suspense>
          </NavLink>
          <NavLink href="/assessments" icon="assessments" label="Assessments" />
        </nav>
        <div className={styles.foot}>
          <Suspense>
            <DemoNote />
          </Suspense>
          <nav className={styles.nav} aria-label="Settings and help">
            <NavLink href="/settings" icon="settings" label="Settings" />
            <NavLink href="/help" icon="help" label="Help" />
          </nav>
          <Suspense fallback={<div className={styles.profile} />}>
            <Profile />
          </Suspense>
        </div>
      </aside>
      <ToastProvider>
        <QuickAddProvider data={getQuickAdd()}>
          <div className={styles.main}>
            <div className={styles.topbar}>
              <Suspense fallback={<div className={styles.search} />}>
                <SearchBox />
              </Suspense>
              <p className={styles.fresh}>
                <Suspense fallback="Getting the latest records…">
                  <Freshness />
                </Suspense>
              </p>
            </div>
            <main id="content" tabIndex={-1} className={styles.content}>
              {children}
            </main>
          </div>
          <div className={styles.tabs}>
            <nav aria-label="Main">
              <TabLink href="/dashboard" icon="home" label="Today" />
              <TabLink href="/students" icon="students" label="Students" />
              <TabLink href="/follow-ups" icon="followUps" label="Follow-ups" />
            </nav>
            <QuickAddButton className={styles.add} aria-label="Quick add">
              <svg width="28" height="28" viewBox="0 0 28 28" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                <path d="M14 6v16M6 14h16" />
              </svg>
            </QuickAddButton>
          </div>
        </QuickAddProvider>
      </ToastProvider>
    </div>
  );
}
