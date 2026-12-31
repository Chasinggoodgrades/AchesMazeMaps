import { type CSSProperties, type ReactNode, useEffect, useMemo, useState } from "react";
import { type GameMap, type Kind, KINDS } from "../data/catalog.ts";
import { formatDate, pictureStyle, PLURAL } from "../data/downloads.ts";
import { type AllTimes, findLeaders, type Leader, type Run } from "../data/leaders.ts";
import { boardOf, formatTime, loadLeaders, nameOfBoard } from "../data/server.ts";
import { Choice } from "./Choice.tsx";
import { ErrorCard } from "./ErrorCard.tsx";
import styles from "./Leaderboards.module.css";
import { Badge, Circles } from "./People.tsx";
import { Revives } from "./Revives.tsx";
import { TimesBoard } from "./TimesBoard.tsx";

const ON_PODIUM = 3;
const ROWS = 7;
const TILES = 24;
const LATEST = 5;

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Who holds the most records, some stats, and the record of every map. */
export function Leaderboards({ maps }: { maps: GameMap[] }) {
  const [times, setTimes] = useState<AllTimes | null>(null);
  const [problem, setProblem] = useState("");
  const [opened, setOpened] = useState<GameMap | null>(null);

  const load = () => {
    loadLeaders().then(setTimes, (error: unknown) => setProblem(error instanceof Error ? error.message : String(error)));
  };
  useEffect(load, []);
  const leaders = useMemo(() => times && findLeaders(times, maps), [times, maps]);

  if (problem) return <ErrorCard title="The leaderboards didn't load">{problem}</ErrorCard>;
  if (!leaders) return null;
  if (leaders.records.length === 0) {
    return (
      <p className="message">
        Nobody has a time yet. <a href="#times">Upload yours</a>
      </p>
    );
  }

  return (
    <div className={styles.boards}>
      <Players players={leaders.players} />
      <Stats {...leaders} onOpen={setOpened} />
      <Wall records={leaders.records} onOpen={setOpened} />
      {opened && <TimesBoard map={opened} onClose={() => { setOpened(null); load(); }} />}
    </div>
  );
}

function Players({ players }: { players: Leader[] }) {
  const [isWhole, setIsWhole] = useState(false);
  const rest = players.slice(ON_PODIUM);
  const most = Math.max(...players.map((one) => one.finished));
  return (
    <section>
      <div className={styles.head}>
        <h2>Most records</h2>
      </div>
      <ol className={styles.podium}>
        {players.slice(0, ON_PODIUM).map((one, i) => (
          <li key={i}>
            <Badge name={one.name} size={i === 0 ? 100 : 72} />
            <b>{one.name}</b>
            <div className={styles.step}>
              <b>{i + 1}</b>
              {count(one.records, "record", "records")}
              <span>{count(one.finished, "map finished", "maps finished")}</span>
            </div>
          </li>
        ))}
      </ol>
      {rest.length > 0 && (
        <>
          <div className={styles.key}>
            {KINDS.map((kind) => (
              <span key={kind} data-kind={kind}>
                {PLURAL[kind]}
              </span>
            ))}
          </div>
          <table className={styles.table}>
            <thead>
              <tr>
                <th aria-label="Place" />
                <th>Player</th>
                <th>Records</th>
                <th colSpan={2}>Maps finished</th>
              </tr>
            </thead>
            <tbody>
              {(isWhole ? rest : rest.slice(0, ROWS)).map((one, i) => (
                <tr key={i}>
                  <td>{ON_PODIUM + i + 1}</td>
                  <td>
                    <span className={styles.player}>
                      <Badge name={one.name} />
                      {one.name}
                    </span>
                  </td>
                  <td>{one.records}</td>
                  <td>{one.finished}</td>
                  <td>
                    <div className={styles.bar}>
                      {KINDS.map((kind) => (
                        <div key={kind} data-kind={kind} title={`${one.kinds[kind]} ${PLURAL[kind]}`} style={{ width: `${(one.kinds[kind] / most) * 100}%` }} />
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!isWhole && rest.length > ROWS && (
            <button type="button" className={styles.more} onClick={() => setIsWhole(true)}>
              Show all {players.length} players
            </button>
          )}
        </>
      )}
    </section>
  );
}

function Stats({ players, records, biggest, onOpen }: { players: Leader[]; records: Run[]; biggest: Run[]; onOpen: (map: GameMap) => void }) {
  const top = (countOf: (one: Leader) => number) => players.filter((one) => countOf(one) > 0).sort((a, b) => countOf(b) - countOf(a)).slice(0, 3);
  const latest = [...records].sort((a, b) => b.day.localeCompare(a.day)).slice(0, LATEST);
  const nightmares = top((one) => one.nightmares);
  return (
    <section className={styles.stats}>
      <Card title="Most maps finished">
        {top((one) => one.finished).map((one, i) => (
          <Line key={i} names={[one.name]} value={one.finished} />
        ))}
      </Card>
      {nightmares.length > 0 && (
        <Card title="Nightmare slides finished">
          {nightmares.map((one, i) => (
            <Line key={i} names={[one.name]} value={one.nightmares} />
          ))}
        </Card>
      )}
      {biggest.length > 0 && (
        <Card title="Biggest teams">
          {biggest.slice(0, 3).map((run, i) => (
            <Line key={i} names={run.names} mark={<Revives mode={run.mode} isShort />} value={run.names.length} about="players" onOpen={() => onOpen(run.map)} />
          ))}
        </Card>
      )}
      <Card title="Latest records" isWide>
        {latest.map((run, i) => (
          <Line key={i} names={run.names} mark={<Revives mode={run.mode} isShort />} value={formatTime(run.tenths)} about={`${run.map.title}, ${formatDate(run.day)}`} onOpen={() => onOpen(run.map)} />
        ))}
      </Card>
    </section>
  );
}

function Card({ title, isWide, children }: { title: string; isWide?: boolean; children: ReactNode }) {
  return (
    <div className={isWide ? `${styles.card} ${styles.wide}` : styles.card}>
      <h3>{title}</h3>
      {children}
    </div>
  );
}

function Line({ names, mark, value, about, onOpen }: { names: string[]; mark?: ReactNode; value: ReactNode; about?: string; onOpen?: () => void }) {
  const inside = (
    <>
      <Circles names={names} />
      <span className={styles.value}>
        {mark} <b>{value}</b> {about && <span className="soft">{about}</span>}
      </span>
    </>
  );
  return onOpen ? (
    <button type="button" className={styles.line} onClick={onOpen}>
      {inside}
    </button>
  ) : (
    <div className={styles.line}>{inside}</div>
  );
}

function Wall({ records, onOpen }: { records: Run[]; onOpen: (map: GameMap) => void }) {
  const [kind, setKind] = useState<Kind | null>(null);
  const [shown, setShown] = useState(TILES);
  // Each map once, with its record alone and that of a team.
  const tiles = useMemo(() => {
    const byMap = new Map<number, { map: GameMap; runs: Run[] }>();
    for (const run of records) {
      const tile = byMap.get(run.map.number);
      if (tile) tile.runs.push(run);
      else byMap.set(run.map.number, { map: run.map, runs: [run] });
    }

    for (const { runs } of byMap.values()) runs.sort((a, b) => Number(a.mode !== "solo") - Number(b.mode !== "solo"));
    return [...byMap.values()].sort((a, b) => b.map.number - a.map.number);
  }, [records]);
  const found = tiles.filter(({ map }) => kind === null || map.kind === kind);

  return (
    <section>
      <div className={styles.head}>
        <h2>The record of every map</h2>
        <div className="row">
          <Choice options={[null, ...KINDS]} value={kind} onChange={(one) => { setKind(one); setShown(TILES); }} label={(one) => (one ? <Plural kind={one} /> : "All")} />
        </div>
      </div>
      {found.length === 0 && <p>None yet.</p>}
      <div className={styles.wall}>
        {found.slice(0, shown).map(({ map, runs }) => (
          <button key={map.number} type="button" data-kind={map.kind} style={{ "--picture": pictureStyle(map.pic) } as CSSProperties} onClick={() => onOpen(map)}>
            <span className={styles.name}>{map.title}</span>
            {runs.map(({ mode, tenths, names }) => (
              <span key={mode} className={styles.record}>
                <span className={styles.time}>
                  <b>{formatTime(tenths)}</b> {nameOfBoard(boardOf(mode))} <Revives mode={mode} isShort />
                </span>
                <Circles names={names} size={24} />
              </span>
            ))}
          </button>
        ))}
      </div>
      {found.length > shown && (
        <button type="button" className={styles.more} onClick={() => setShown(shown + TILES)}>
          Show more
        </button>
      )}
    </section>
  );
}

const Plural = ({ kind }: { kind: Kind }) => <span className={styles.plural}>{PLURAL[kind]}</span>;
