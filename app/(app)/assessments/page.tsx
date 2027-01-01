import type { Metadata } from "next";
import Link from "next/link";
import { getTests } from "@/lib/assessments";
import { countWaiting, getRequests } from "@/lib/requests";
import shared from "../follow-ups/follow-ups.module.css";
import profile from "../students/(profile)/[code]/profile.module.css";
import { TestList } from "./list";
import { RequestList } from "./requests";

export async function generateMetadata({ searchParams }: PageProps<"/assessments">): Promise<Metadata> {
  return { title: (await searchParams).view === "requests" ? "Correction requests" : "Assessments" };
}

export default async function AssessmentsPage({ searchParams }: PageProps<"/assessments">) {
  const { from, view } = await searchParams;
  const requests = view === "requests";
  const [waiting, list] = await Promise.all([
    countWaiting(),
    requests
      ? getRequests().then((data) => <RequestList {...data} />)
      : getTests().then(({ rows, batches, updated }) => <TestList rows={rows} batches={batches} updated={updated} />),
  ]);
  const href = (tab: Record<string, string>) => {
    const query = new URLSearchParams({ ...tab, ...(from === "dashboard" && { from }) }).toString();
    return `/assessments${query && `?${query}`}`;
  };
  return (
    <div className={shared.page}>
      {from === "dashboard" && (
        <Link className={profile.back} href="/dashboard">
          <span aria-hidden="true">‹</span> Back to dashboard
        </Link>
      )}
      <h1>Assessments</h1>
      <div className={shared.bar}>
        <nav className={shared.views} aria-label="Assessments">
          <Link href={href({})} aria-current={requests ? undefined : "page"}>
            Results
          </Link>
          <Link href={href({ view: "requests" })} aria-current={requests ? "page" : undefined}>
            Correction requests{waiting > 0 && ` (${waiting})`}
          </Link>
        </nav>
      </div>
      {list}
    </div>
  );
}
