import { type Ref, useState } from "react";
import type { GameMap } from "../data/catalog.ts";
import { challengesOf, nameOf } from "../data/challenges.ts";
import { formatSize, mapLink } from "../data/downloads.ts";
import { type Filters, numberOf } from "../data/filters.ts";
import styles from "./MapCard.module.css";

const SHOWN_AT_FIRST = 6;

interface Props {
  map: GameMap;
  needs: Filters["needs"];
  /** Not while there is a single batch. */
  showsBatch: boolean;
  isPicked: boolean;
  ref?: Ref<HTMLElement>;
}

export function MapCard({ map, needs, showsBatch, isPicked, ref }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const isNeeded = (what: string) => needs.some((need) => need.what === what);
  const all = challengesOf(map);
  const shown = all.filter(([what], i) => isOpen || i < SHOWN_AT_FIRST || isNeeded(what));

  return (
    <article ref={ref} className={isPicked ? `${styles.card} ${styles.picked}` : styles.card}>
      <img src={`pics/${encodeURIComponent(map.pic)}`} alt={`Minimap of ${map.title}`} loading="lazy" />
      <div className={styles.about}>
        <h2>{map.title}</h2>
        <div className="soft">
          {map.kind} {numberOf(map)}, <b className={styles[map.difficulty]}>{map.difficulty}</b>, {map.checkpoints} checkpoints
          {showsBatch && `, batch\u00a0${map.batch}`}
        </div>
        <ul>
          {shown.map(([what, count]) => (
            <li key={what} className={isNeeded(what) ? styles.needed : undefined}>
              {count} {nameOf(what, count)}
            </li>
          ))}
          {shown.length < all.length && (
            <li className={styles.rest}>
              <button type="button" onClick={() => setIsOpen(true)}>
                {all.length - shown.length} more
              </button>
            </li>
          )}
        </ul>
        <a className="download" href={mapLink(map.release, map.file)} download>
          Download, {formatSize(map.size)}
        </a>
      </div>
    </article>
  );
}
