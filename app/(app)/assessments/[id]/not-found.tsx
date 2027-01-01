import { LinkButton } from "@/components/button";
import profile from "../../students/(profile)/[code]/profile.module.css";

export default function TestNotFound() {
  return (
    <section className={profile.card}>
      <h1>Page not found</h1>
      <p className={profile.soft}>You can open only the tests of your assigned batches.</p>
      <p className={profile.gap}>
        <LinkButton href="/assessments">Back to Assessments</LinkButton>
      </p>
    </section>
  );
}
