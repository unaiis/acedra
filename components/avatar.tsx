import Image from "next/image";
import { initials } from "@/lib/format";
import styles from "./avatar.module.css";

type Props = { name: string; photo: string | null; size: number };

/** Decorative: the student's name is always written next to it or given to screen readers. */
export function Avatar({ name, photo, size }: Props) {
  return (
    <span className={styles.avatar} style={{ width: size, height: size, fontSize: size * 0.31 }} aria-hidden="true">
      {photo ? <Image src={photo} alt="" width={size} height={size} /> : initials(name)}
    </span>
  );
}
