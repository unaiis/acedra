import shared from "../follow-ups/follow-ups.module.css";

export default function Loading() {
  return (
    <div className={shared.page}>
      <h1>Assessments</h1>
      <p className={shared.card} role="status">
        Getting the test results…
      </p>
    </div>
  );
}
