import shared from "../../follow-ups/follow-ups.module.css";
import phone from "../phone.module.css";

export default function Loading() {
  return (
    <>
      <div className={`${shared.page} ${phone.web}`}>
        <h1>My students</h1>
        <p className={shared.card} role="status">
          Getting your students…
        </p>
      </div>
      <div className={phone.page} data-phone-page>
        <header className={phone.header}>
          <h1>My students</h1>
          <p role="status">Getting your students…</p>
        </header>
        <div className={phone.search} aria-hidden="true" />
        <div className={phone.wait} aria-hidden="true" />
      </div>
    </>
  );
}
