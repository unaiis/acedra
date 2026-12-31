"use client";

import { Avatar } from "@/components/avatar";
import { count } from "@/lib/format";
import type { QueueItem } from "@/lib/onboarding";
import { StageTop } from "../stage-top";
import { useStages } from "../use-stages";
import styles from "../welcome.module.css";

const loop = ["See what is due", "Act on it", "Close with a note"];

export function DayStage({ total, items }: { total: number; items: QueueItem[] }) {
  // Collect, sort, then show how one item is closed. The example changes nothing in the real records.
  const [stage, ref] = useStages([700, 3200]);
  const closed = stage === 2 && items.length > 0;
  const more = total - items.length;

  return (
    <>
      <StageTop
        title="Today’s work queue"
        detail={
          total === 0
            ? "Nothing is open right now"
            : stage === 0
              ? "Collecting what is open…"
              : closed
                ? "Example: closing one item"
                : "Overdue first, then by due date"
        }
        pill={count(closed ? total - 1 : total, "item")}
      />
      <div ref={ref} className={styles.middle}>
        <ol className={styles.queue} data-sorted={stage > 0 || undefined}>
          {items.map((item, index) => {
            const done = closed && index === 0;
            return (
              <li
                key={item.code}
                data-done={done || undefined}
                style={{ "--row": items.length - 1 - 2 * index, "--shift": `${[-44, 28, -36, 40][index]}px` } as React.CSSProperties}
              >
                <Avatar name={item.name} photo={item.photo} size={48} />
                <div>
                  <h3>{item.name}</h3>
                  <p>{done ? "Example: call logged · Spoke to parent" : item.reason}</p>
                </div>
                <span className={styles.due} data-timing={done ? "done" : item.timing}>
                  {done ? "Closed with a note" : item.due}
                </span>
              </li>
            );
          })}
        </ol>
        {more > 0 && <p className={styles.more}>+ {count(more, "more item")}</p>}
        <ol className={styles.loop}>
          {loop.map((name, index) => (
            <li key={name} data-on={stage >= [1, 1, 2][index] || undefined}>
              {index + 1}&ensp;{name}
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
