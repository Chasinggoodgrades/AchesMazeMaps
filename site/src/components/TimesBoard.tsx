import { IconX } from "@tabler/icons-react";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import type { GameMap } from "../data/catalog.ts";
import { formatDate, picture } from "../data/downloads.ts";
import { formatTime, isSignedIn, loadTimes, type Mode, MODES, nameOfMode, namesIn, setRemoved, type Time } from "../data/server.ts";
import { Choice } from "./Choice.tsx";
import { ErrorCard } from "./ErrorCard.tsx";
import { Badge, People } from "./People.tsx";
import styles from "./TimesBoard.module.css";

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
    if (!time.removed && !confirm(`Take the ${formatTime(time.tenths)} by ${time.name} off the board?`)) return;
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

  const button = (time: Time) =>
    isAdmin && (
      <button type="button" onClick={() => change(time)}>
        {time.removed ? "Put back" : "Delete"}
      </button>
    );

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
          <Choice options={MODES.map((one) => one.mode)} value={shown} onChange={setMode} label={nameOfMode} />
        </div>
        {problem && <ErrorCard title="That didn't work">{problem}</ErrorCard>}
        {times && rows.length === 0 && (
          <p>
            Nobody has a time here yet. <a href="#times" onClick={() => dialog.current?.close()}>Upload yours</a>
          </p>
        )}
        {shown !== "solo" && rows.length > 0 && <Teams map={map} times={rows} placeOf={placeOf} button={button} />}
        {shown === "solo" && rows.length > 0 && (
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
                  {isAdmin && <td>{button(time)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </dialog>
  );
}

interface TeamsProps {
  map: GameMap;
  times: Time[];
  placeOf: (time: Time) => number;
  button: (time: Time) => ReactNode;
}

const playersIn = (names: string[]) => `${names.length} ${names.length === 1 ? "player" : "players"}`;

/** The fastest team large, over the map that they won, and the others in rows. Everyone is on it. */
function Teams({ map, times, placeOf, button }: TeamsProps) {
  const first = times.find((time) => !time.removed);
  const winners = first ? namesIn(first.name) : [];
  return (
    <>
      {first && (
        <div className={styles.first} style={{ "--picture": `url("${picture(map.pic)}")` } as CSSProperties}>
          <div className={styles.about}>
            <div>
              <h3>Fastest team</h3>
              <b>{formatTime(first.tenths)}</b>
            </div>
            <span className="soft">
              {playersIn(winners)}
              <br />
              {formatDate(first.day)}, core {first.core ?? "?"}
            </span>
            {button(first)}
          </div>
          <div className={styles.winners}>
            {winners.map((name, i) => (
              <span key={i}>
                <Badge name={name} size={56} />
                {name}
              </span>
            ))}
          </div>
        </div>
      )}
      {times
        .filter((time) => time !== first)
        .map((time) => (
          <div key={time.id} className={time.removed ? `${styles.team} ${styles.off}` : styles.team}>
            <span className={styles.place}>{time.removed ? "" : placeOf(time)}</span>
            <span>
              <b>{formatTime(time.tenths)}</b>
              <span className="soft">{formatDate(time.day)}</span>
            </span>
            <People names={namesIn(time.name)} size={24} />
            {button(time)}
          </div>
        ))}
    </>
  );
}
