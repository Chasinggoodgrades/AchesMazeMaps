import { IconArrowsMaximize, IconCheck, IconLink } from "@tabler/icons-react";
import { type Ref, useState } from "react";
import { type GameMap, tilesPerPatrol } from "../data/catalog.ts";
import { aboutOf, challengesOf, nameOf } from "../data/challenges.ts";
import { formatDate, formatSize, mapLink, picture, shareLink } from "../data/downloads.ts";
import { type Filters, numberOf } from "../data/filters.ts";
import { bestOf, BOARDS, countDownload, downloadsOf, formatTime, HAS_SERVER, namesIn, type Summary } from "../data/server.ts";
import { ChallengeIcon } from "./ChallengeIcon.tsx";
import { KindIcon } from "./KindIcon.tsx";
import styles from "./MapCard.module.css";
import { Circles } from "./People.tsx";
import { Revives } from "./Revives.tsx";

const SHOWN_AT_FIRST = 6;

interface Props {
  map: GameMap;
  needs: Filters["needs"];
  /** Not while there is a single batch. */
  showsBatch: boolean;
  isPicked: boolean;
  onEnlarge: () => void;
  summary: Summary;
  onTimes: () => void;
  ref?: Ref<HTMLElement>;
}

export function MapCard({ map, needs, showsBatch, isPicked, onEnlarge, summary, onTimes, ref }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const isNeeded = (what: string) => needs.some((need) => need.what === what);
  const all = challengesOf(map);
  const spacing = tilesPerPatrol(map);
  const records = map.maze === null ? undefined : summary.records[map.maze];
  const downloads = downloadsOf(map, summary);
  const shown = all.filter(([what], i) => isOpen || i < SHOWN_AT_FIRST || isNeeded(what));

  async function copyLink() {
    await navigator.clipboard.writeText(shareLink(map.number));
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  }

  return (
    <article ref={ref} data-kind={map.kind} className={isPicked ? `${styles.card} ${styles.picked}` : styles.card}>
      <div className={styles.picture}>
        <button type="button" className={styles.enlarge} onClick={onEnlarge} title="Enlarge" aria-label={`Enlarge the minimap of ${map.title}`}>
          <img src={picture(map.pic)} alt="" loading="lazy" />
          <IconArrowsMaximize size={20} aria-hidden />
        </button>
        <div className={styles.tags}>
          <span className={styles.kind}>
            <KindIcon kind={map.kind} />
            {map.kind} {numberOf(map)}
            {showsBatch && `, batch ${map.batch}`}
          </span>
          <b className={`${styles.difficulty} ${styles[map.difficulty]}`}>{map.difficulty}</b>
        </div>
        {map.date !== null && (
          <time className={styles.date} dateTime={map.date}>
            {formatDate(map.date)}
          </time>
        )}
      </div>
      <div className={styles.about}>
        <div className={styles.title}>
          <h2>{map.title}</h2>
          <button type="button" className={styles.share} onClick={copyLink} title="Copy a link to this map" aria-label={`Copy a link to ${map.title}`}>
            {isCopied ? <IconCheck size={20} aria-hidden /> : <IconLink size={20} aria-hidden />}
          </button>
        </div>
        <div className={styles.stats}>
          <div>
            <b>{map.checkpoints}</b> checkpoints
          </div>
          {map.tiles !== null && (
            <div>
              <b>{map.tiles}</b> tiles apart
            </div>
          )}
          {spacing !== null && (
            <div>
              <b>{spacing.toFixed(1)}</b> tiles per patrol
            </div>
          )}
        </div>
        <ul>
          {shown.map(([what, count]) => (
            <li key={what} title={aboutOf(what)} className={isNeeded(what) ? styles.needed : undefined}>
              <ChallengeIcon what={what} />
              <span>{nameOf(what, count)}</span>
              <b>{count}</b>
            </li>
          ))}
        </ul>
        {shown.length < all.length && (
          <button type="button" className={styles.rest} onClick={() => setIsOpen(true)}>
            {all.length - shown.length} more
          </button>
        )}
        {HAS_SERVER && map.maze !== null && (
          <button type="button" className={styles.times} onClick={onTimes} title="All times on this map">
            {BOARDS.map(({ board, name }) => {
              const best = bestOf(records, board);
              return (
                best && (
                  <span key={board}>
                    <span className="soft">{name}</span> <b>{formatTime(best.tenths)}</b> <Revives mode={best.mode} isShort /> <Circles names={namesIn(best.name)} size={21} />
                  </span>
                )
              );
            })}
            {!records && <span className="soft">No times yet</span>}
          </button>
        )}
        <a className="download" href={mapLink(map.release, map.file)} download onClick={() => countDownload(map)}>
          Download, {formatSize(map.size)}
        </a>
        {(map.core !== null || downloads > 0) && (
          <span className={styles.core}>
            {map.core !== null && <span title="The version of the map code: commands, fixes and how everything plays">Core {map.core}</span>}
            {downloads > 0 && (
              <span>
                {downloads.toLocaleString("en-US")} {downloads === 1 ? "download" : "downloads"}
              </span>
            )}
          </span>
        )}
      </div>
    </article>
  );
}
