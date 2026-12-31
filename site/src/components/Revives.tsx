import { IconHeartPlus } from "@tabler/icons-react";
import type { Mode } from "../data/server.ts";
import styles from "./Revives.module.css";

/** Marks a run in co-op, where the dead were revived by teammates and didn't have to start over at the safezone. */
export function Revives({ mode, isShort }: { mode: Mode; isShort?: boolean }) {
  if (mode !== "coop") return null;
  return (
    <span className={styles.mark} title="Played in co-op: teammates could revive each other where they fell">
      <IconHeartPlus size={17} role="img" aria-label="With revives" />
      {!isShort && <span aria-hidden>Revives</span>}
    </span>
  );
}
