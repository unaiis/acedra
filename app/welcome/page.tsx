import type { Metadata } from "next";
import { getInfo, getMyBatches } from "@/lib/onboarding";
import { requireNewMentor } from "@/lib/session";
import { dateTime } from "@/lib/format";
import { LinkButton } from "@/components/button";
import { Shell } from "./shell";
import { StudentsStage } from "./students-stage";
import { WrongList } from "./wrong-list";

export const metadata: Metadata = { title: "Your students" };

export default async function YourStudentsPage() {
  const { supabase } = await requireNewMentor();
  const [batches, info] = await Promise.all([getMyBatches(supabase), getInfo(supabase)]);
  const empty = batches.length === 0;

  return (
    <Shell
      step={1}
      title={empty ? "No students assigned yet." : "Your students are already here."}
      body={
        empty
          ? "Your admin assigns batches. Your students will appear here when they do."
          : "Your admin assigned these batches to you, so there is nothing to import or type. Check one thing: is this your list?"
      }
      problem="A wrong list leads to the wrong student or the wrong parent. Check it once, before any call or report."
      actions={
        <>
          <LinkButton href="/welcome/records">{empty ? "Continue" : "Yes, these are my students"}</LinkButton>
          <WrongList />
        </>
      }
    >
      <StudentsStage batches={batches} updated={dateTime(info.data_updated_at)} />
    </Shell>
  );
}
