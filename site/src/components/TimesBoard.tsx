import { IconX } from "@tabler/icons-react";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import type { GameMap } from "../data/catalog.ts";
import { formatDate, pictureStyle } from "../data/downloads.ts";
import { type Board, BOARDS, formatTime, isSignedIn, loadTimes, nameOfBoard, namesIn, setRemoved, type Time } from "../data/server.ts";
import { Choice } from "./Choice.tsx";
import { ErrorCard } from "./ErrorCard.tsx";
import { Badge, People } from "./People.tsx";
import { Revives } from "./Revives.tsx";
import styles from "./TimesBoard.module.css";

/** All times on a map. Whoever is signed in as the admin can take one off here. */
export function TimesBoard({ map, onClose }: { map: GameMap; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [times, setTimes] = useState<Record<Board, Time[]> | null>(null);
  const [board, setBoard] = useState<Board | null>(null);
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
  const shown = board ?? BOARDS.find((one) => (times?.[one.board].length ?? 0) > 0)?.board ?? "solo";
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
          <Choice options={BOARDS.map((one) => one.board)} value={shown} onChange={setBoard} label={nameOfBoard} />
        </div>
        {problem && <ErrorCard title="That didn't work">{problem}</ErrorCard>}
        {times && rows.length === 0 && (
          <p>
            Nobody has a time here yet. <a href="#times" onClick={() => dialog.current?.close()}>Upload yours</a>
          </p>
        )}
        {rows.length > 0 && <Ranking map={map} times={rows} isAlone={shown === "solo"} placeOf={placeOf} button={button} />}
      </div>
    </dialog>
  );
}

interface RankingProps {
  map: GameMap;
  times: Time[];
  /** Each time is of one player. */
  isAlone: boolean;
  placeOf: (time: Time) => number;
  button: (time: Time) => ReactNode;
}

const playersIn = (names: string[]) => `${names.length} ${names.length === 1 ? "player" : "players"}`;

/** The fastest large, over the map that they won, and the others in rows. Of a team everyone is on it. */
function Ranking({ map, times, isAlone, placeOf, button }: RankingProps) {
  const first = times.find((time) => !time.removed);
  const winners = first ? namesIn(first.name) : [];
  return (
    <>
      {first && (
        <div className={styles.first} style={{ "--picture": pictureStyle(map.pic) } as CSSProperties}>
          <div className={styles.about}>
            {isAlone && <Badge name={first.name} size={104} />}
            <div>
              <h3>{isAlone ? "Fastest alone" : "Fastest team"}</h3>
              {isAlone && <span className={styles.winner}>{first.name}</span>}
              <b>{formatTime(first.tenths)}</b>
            </div>
            <span className="soft">
              {!isAlone && playersIn(winners)} <Revives mode={first.mode} />
              {!isAlone && <br />}
              {formatDate(first.day)}, core {first.core ?? "?"}
            </span>
            {button(first)}
          </div>
          {!isAlone && (
            <div className={styles.winners}>
              {winners.map((name, i) => (
                <span key={i}>
                  <Badge name={name} size={56} />
                  {name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
      {times
        .filter((time) => time !== first)
        .map((time) => (
          <div key={time.id} className={time.removed ? `${styles.team} ${styles.off}` : styles.team}>
            <span className={styles.place}>{time.removed ? "" : placeOf(time)}</span>
            <span>
              <b>
                {formatTime(time.tenths)} <Revives mode={time.mode} isShort />
              </b>
              <span className="soft">
                {formatDate(time.day)}, core {time.core ?? "?"}
              </span>
            </span>
            <People names={namesIn(time.name)} size={24} />
            {button(time)}
          </div>
        ))}
    </>
  );
}
