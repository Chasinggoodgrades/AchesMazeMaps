import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { batchesIn, type Catalog, type GameMap, KINDS, type Pack } from "../data/catalog.ts";
import { formatCount, formatSize, PLURAL, sizeOf } from "../data/downloads.ts";
import { type Filters, find, NO_FILTERS } from "../data/filters.ts";
import { NO_SUMMARY, type Summary } from "../data/server.ts";
import { BatchLinks } from "./BatchLinks.tsx";
import { FilterBar } from "./FilterBar.tsx";
import styles from "./MapBrowser.module.css";
import { MapCard } from "./MapCard.tsx";
import { PictureViewer } from "./PictureViewer.tsx";
import { TimesBoard } from "./TimesBoard.tsx";

const PAGE = 48;

/** Linked is the number of the map that a link leads to, or 0. */
export function MapBrowser({ catalog, linked, summary }: { catalog: Catalog; linked: number; summary: Summary }) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [shown, setShown] = useState(PAGE);
  const [picked, setPicked] = useState<{ file: string } | null>(null);
  const [enlarged, setEnlarged] = useState<GameMap | null>(null);
  const [timed, setTimed] = useState<GameMap | null>(null);
  const pickedCard = useRef<HTMLElement>(null);

  // Typing stays quick, as the cards may follow a moment later.
  const settled = useDeferredValue(filters);
  const maps = useMemo(() => find(catalog.maps, settled, summary), [catalog, settled, summary]);

  // To the map of a link, whatever was filtered before.
  useEffect(() => {
    const all = find(catalog.maps, NO_FILTERS, NO_SUMMARY);
    const at = all.findIndex((map) => map.number === linked);
    const file = all[at]?.file;
    if (!file) return;
    setFilters(NO_FILTERS);
    setShown((old) => Math.max(old, at + 1));
    setPicked({ file });
  }, [catalog, linked]);

  useEffect(() => {
    if (picked) pickedCard.current?.scrollIntoView({ block: "center" });
  }, [picked]);

  function change(changes: Partial<Filters>) {
    setFilters((old) => ({ ...old, ...changes }));
    setShown(PAGE);
  }

  function pickRandom() {
    const at = Math.floor(Math.random() * maps.length);
    const map = maps[at];
    if (!map) return;
    setShown((old) => Math.max(old, at + 1));
    setPicked({ file: map.file });
  }

  // Whole kinds are in the header already.
  const packs = catalog.packs.filter(
    ({ kind, difficulty, batch }) =>
      filters.difficulty !== null &&
      difficulty === filters.difficulty &&
      (filters.kind === null || kind === filters.kind) &&
      (filters.batch === null || batch === filters.batch),
  );
  const hasBatches = useMemo(() => batchesIn(catalog.maps).length > 1, [catalog]);

  function packLabel(pack: Pack, part: number | null, hasOlder: boolean) {
    const what = `${hasOlder ? `Newest ${pack.count}` : "All"} ${pack.difficulty?.toLowerCase()} ${pack.kind ? PLURAL[pack.kind] : "maps"}`;
    return [what, hasBatches && !hasOlder && `batch ${pack.batch}`, part && `part ${part}`, formatSize(sizeOf(pack))].filter(Boolean).join(", ");
  }

  return (
    <>
      <FilterBar maps={catalog.maps} filters={filters} onChange={change} onRandom={pickRandom} />
      <div className={styles.found}>
        <span className="soft" role="status">
          {formatCount(maps.length)}
        </span>
        <span className="row">
          {KINDS.map((kind) => (
            <span key={kind} className={`row ${styles.packs}`}>
              <BatchLinks packs={packs.filter((pack) => pack.kind === kind)} label={packLabel} />
            </span>
          ))}
        </span>
      </div>
      <div className={styles.cards}>
        {maps.slice(0, shown).map((map) => (
          <MapCard key={map.file} map={map} needs={settled.needs} showsBatch={hasBatches} ref={map.file === picked?.file ? pickedCard : undefined} isPicked={map.file === picked?.file} onEnlarge={() => setEnlarged(map)} summary={summary} onTimes={() => setTimed(map)} />
        ))}
      </div>
      {enlarged && <PictureViewer map={enlarged} onClose={() => setEnlarged(null)} />}
      {timed && <TimesBoard map={timed} onClose={() => setTimed(null)} />}
      {maps.length === 0 && (
        <p className="message">{catalog.maps.length === 0 ? "There are no maps here yet." : "No map has all of that. Try taking a filter off."}</p>
      )}
      {maps.length > shown && (
        <button type="button" className={styles.more} onClick={() => setShown(shown + PAGE)}>
          Show more maps
        </button>
      )}
    </>
  );
}
