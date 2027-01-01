import "server-only";
import { unstable_rethrow } from "next/navigation";
import { read } from "./dashboard";
import { getFormOptions } from "./follow-ups";
import { requireMentor } from "./session";
import { getStudentList } from "./students";

type Row = { code: string; guardians: { id: string; full_name: string; relation: string; verified: boolean }[] };

/** Everything the phone's Quick add needs. Gives null when it could not be read, so the page behind it still works. */
export async function getQuickAdd() {
  try {
    const { supabase, person } = await requireMentor();
    const [{ rows }, options, parents] = await Promise.all([
      getStudentList(),
      getFormOptions(),
      supabase.from("students").select("code, guardians (id, full_name, relation, verified)").overrideTypes<Row[], { merge: false }>(),
    ]);
    const guardiansOf = new Map(read(parents, "parents").map((row) => [row.code, row.guardians]));
    return {
      me: person.id,
      options,
      students: rows.map(({ code, name, photo, batch, roll, status }) => ({
        code,
        name,
        photo,
        batch,
        roll,
        status,
        guardians: [...(guardiansOf.get(code) ?? [])].sort((a, b) => Number(b.verified) - Number(a.verified)),
      })),
    };
  } catch (error) {
    unstable_rethrow(error);
    console.error("Quick add was not read:", error);
    return null;
  }
}

export type QuickAddData = NonNullable<Awaited<ReturnType<typeof getQuickAdd>>>;
