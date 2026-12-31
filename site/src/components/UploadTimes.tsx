import { IconFolderOpen } from "@tabler/icons-react";
import { type ChangeEvent, type InputHTMLAttributes, useEffect, useMemo, useRef, useState } from "react";
import type { GameMap } from "../data/catalog.ts";
import { type Found, readFolder } from "../data/saveFiles.ts";
import { type Added, boardOf, formatTime, nameOfBoard, sendTimes } from "../data/server.ts";
import { ErrorCard } from "./ErrorCard.tsx";
import styles from "./UploadTimes.module.css";

const FOLDER = "Documents\\Warcraft III\\CustomMapData\\AchesMaze";
// React's types don't know it, though every browser on a computer does.
const PICKS_FOLDER = { webkitdirectory: "" } as InputHTMLAttributes<HTMLInputElement>;

type State = { is: "waiting" } | { is: "reading" } | { is: "failed"; why: string } | { is: "done"; found: Found; result: Added };

/** Players pick the folder that the game saves their times in, and what is new in it goes on the boards. */
export function UploadTimes({ maps, onAdded }: { maps: GameMap[]; onAdded: () => void }) {
  const [state, setState] = useState<State>({ is: "waiting" });
  const outcome = useRef<HTMLDivElement>(null);
  const byMaze = useMemo(() => new Map(maps.flatMap((map) => (map.maze === null ? [] : [[map.maze, map] as const]))), [maps]);

  useEffect(() => {
    if (state.is === "done" || state.is === "failed") outcome.current?.scrollIntoView({ block: "center" });
  }, [state]);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const picked = [...(event.target.files ?? [])];
    event.target.value = ""; // so that the same folder can be picked again
    setState({ is: "reading" });
    try {
      const found = await readFolder(picked, new Set(byMaze.keys()));
      const result = await sendTimes(found.files);
      setState({ is: "done", found, result });
      if (result.added.length > 0) onAdded();
    } catch (error) {
      setState({ is: "failed", why: error instanceof Error ? error.message : String(error) });
    }
  }

  return (
    <section className={styles.upload}>
      <h2>Put your best times on the site</h2>
      <p>The game saves your best time on every map you finish. Pick this folder, and all of them go up at once. A team win goes up for everyone who was there:</p>
      <code>{FOLDER}</code>
      <label className={`download ${styles.pick}`}>
        <IconFolderOpen size={22} aria-hidden />
        {state.is === "reading" ? "Reading your times…" : "Pick the AchesMaze folder"}
        <input type="file" {...PICKS_FOLDER} disabled={state.is === "reading"} onChange={upload} />
      </label>
      <p className="soft">Your browser asks whether to upload the files. Only times on maps that are here get sent. Come back after you beat one.</p>
      <div role="status" ref={outcome}>
        {state.is === "failed" && <ErrorCard title="That didn't work">{state.why}</ErrorCard>}
        {state.is === "done" && <Result {...state} byMaze={byMaze} />}
      </div>
    </section>
  );
}

function Result({ found, result, byMaze }: { found: Found; result: Added; byMaze: Map<string, GameMap> }) {
  if (result.added.length > 0) {
    return (
      <>
        <h3>
          {result.added.length} new {result.added.length === 1 ? "time" : "times"}
        </h3>
        <ul>
          {result.added.map(({ map, mode, tenths }, i) => (
            <li key={i}>
              <a href={`#map-${byMaze.get(map)?.number}`}>{byMaze.get(map)?.title}</a>
              <span className="soft">{nameOfBoard(boardOf(mode))}</span>
              <b>{formatTime(tenths)}</b>
            </li>
          ))}
        </ul>
      </>
    );
  }

  if (found.maps === 0) return <ErrorCard title="No saved times in that folder">Make sure it's the one named AchesMaze.</ErrorCard>;
  if (result.refused > 0) return <ErrorCard title="Those files were changed">They aren't as the game wrote them, so their times don't count.</ErrorCard>;
  if (result.known > 0) return <p>Your times are all up already. Nothing new since then.</p>;
  if (found.hasOffline && found.files.length === 0) return <ErrorCard title="Those games were played offline">Only times under your Battle.net name count.</ErrorCard>;
  if (found.hasOldTeam && found.files.length === 0) return <ErrorCard title="Those team times are from an older map">It didn't save who was in the team. Wins on maps from now on do.</ErrorCard>;
  return <ErrorCard title="Nothing to upload yet">You haven't finished any of the maps on this site.</ErrorCard>;
}
