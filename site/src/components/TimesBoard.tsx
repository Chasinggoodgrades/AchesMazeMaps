import { IconX } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import type { GameMap } from "../data/catalog.ts";
import { formatDate } from "../data/downloads.ts";
import { formatTime, isSignedIn, loadTimes, type Mode, MODES, setRemoved, type Time } from "../data/server.ts";
import { Choice } from "./Choice.tsx";
import { ErrorCard } from "./ErrorCard.tsx";
import styles from "./TimesBoard.module.css";

const NAMES = Object.fromEntries(MODES.map(({ mode, name }) => [mode, name])) as Record<Mode, string>;

/** All times on a map. Whoever is signed in as the admin can take one off here. */
export function TimesBoard({ map, onClose }: { map: GameMap; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [times, setTimes] = useState<Record<Mode, Time[]> | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);
  const [problem, setProblem] = useState("");
  const isAdmin = isSignedIn();

  const fail = (error: unknown) => setProblem(error instanceof Error ? error.message : String(error));
  const load = () => loadTimes(map.maze ?? "").then(setTimes, fail);
  useEffect(() => {
    dialog.current?.showModal();
    load();
  }, []);

  async function change(time: Time) {
    if (!time.removed && !confirm(`Take ${time.name}'s ${formatTime(time.tenths)} off the board?`)) return;
    try {
      await setRemoved(time.id, !time.removed);
      await load();
    } catch (error) {
      fail(error);
    }
  }

  // The first that has any, until one is picked.
  const shown = mode ?? MODES.find((one) => (times?.[one.mode].length ?? 0) > 0)?.mode ?? "solo";
  const rows = times?.[shown] ?? [];
  // Level times have the same place, as those of a team do.
  const placeOf = (time: Time) => rows.filter((other) => !other.removed && other.tenths < time.tenths).length + 1;

  return (
    <dialog ref={dialog} className={styles.board} aria-label={`Best times on ${map.title}`} onClose={onClose} onClick={(e) => e.target === dialog.current && dialog.current.close()}>
      <div className={styles.inside}>
        <div className={styles.head}>
          <h2>{map.title}</h2>
          <button type="button" aria-label="Close" onClick={() => dialog.current?.close()}>
            <IconX size={22} aria-hidden />
          </button>
        </div>
        <div className="row">
          <Choice options={MODES.map((one) => one.mode)} value={shown} onChange={setMode} label={(one) => NAMES[one]} />
        </div>
        {problem && <ErrorCard title="That didn't work">{problem}</ErrorCard>}
        {times && rows.length === 0 && (
          <p>
            Nobody has a time here yet. <a href="#times" onClick={() => dialog.current?.close()}>Upload yours</a>
          </p>
        )}
        {rows.length > 0 && (
          <table>
            <thead>
              <tr>
                <th aria-label="Place" />
                <th>Player</th>
                <th>Time</th>
                <th title="The version of the map code that it was done with">Core</th>
                <th>Uploaded</th>
                {isAdmin && <th aria-label="Remove" />}
              </tr>
            </thead>
            <tbody>
              {rows.map((time) => (
                <tr key={time.id} className={time.removed ? styles.removed : undefined}>
                  <td>{time.removed ? "" : placeOf(time)}</td>
                  <td>{time.name}</td>
                  <td>
                    <b>{formatTime(time.tenths)}</b>
                  </td>
                  <td>{time.core ?? "?"}</td>
                  <td className="soft">{formatDate(time.day)}</td>
                  {isAdmin && (
                    <td>
                      <button type="button" onClick={() => change(time)}>
                        {time.removed ? "Put back" : "Delete"}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </dialog>
  );
}
