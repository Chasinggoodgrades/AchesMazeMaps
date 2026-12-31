import { IconAlertTriangle } from "@tabler/icons-react";
import type { ReactNode } from "react";
import styles from "./ErrorCard.module.css";

/** Anything that went wrong, so that nobody misses it. */
export function ErrorCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="alert" className={styles.card}>
      <IconAlertTriangle size={34} aria-hidden />
      <div>
        <b>{title}</b>
        {children}
      </div>
    </div>
  );
}
