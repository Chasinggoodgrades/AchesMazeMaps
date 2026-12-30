import { IconArrowsMaximize } from "@tabler/icons-react";
import { type Ref, useState } from "react";
import { type GameMap, tilesPerPatrol } from "../data/catalog.ts";
import { aboutOf, challengesOf, nameOf } from "../data/challenges.ts";
import { formatDate, formatSize, mapLink, picture } from "../data/downloads.ts";
import { type Filters, numberOf } from "../data/filters.ts";
import { ChallengeIcon } from "./ChallengeIcon.tsx";
import { KindIcon } from "./KindIcon.tsx";
import styles from "./MapCard.module.css";

const SHOWN_AT_FIRST = 6;

interface Props {
  map: GameMap;
  needs: Filters["needs"];
  /** Not while there is a single batch. */
  showsBatch: boolean;
  isPicked: boolean;
  onEnlarge: () => void;
  ref?: Ref<HTMLElement>;
}

export function MapCard({ map, needs, showsBatch, isPicked, onEnlarge, ref }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const isNeeded = (what: string) => needs.some((need) => need.what === what);
  const all = challengesOf(map);
  const spacing = tilesPerPatrol(map);
  const shown = all.filter(([what], i) => isOpen || i < SHOWN_AT_FIRST || isNeeded(what));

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
        <h2>{map.title}</h2>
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
        <a className="download" href={mapLink(map.release, map.file)} download>
          Download, {formatSize(map.size)}
        </a>
      </div>
    </article>
  );
}
