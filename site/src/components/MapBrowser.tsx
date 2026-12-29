import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { batchesIn, type Catalog, type GameMap, KINDS, type Pack } from "../data/catalog.ts";
import { formatCount, formatSize, PLURAL, sizeOf } from "../data/downloads.ts";
import { type Filters, find, NO_FILTERS } from "../data/filters.ts";
import { BatchLinks } from "./BatchLinks.tsx";
import { FilterBar } from "./FilterBar.tsx";
import styles from "./MapBrowser.module.css";
import { MapCard } from "./MapCard.tsx";
import { PictureViewer } from "./PictureViewer.tsx";

const PAGE = 48;

export function MapBrowser({ catalog }: { catalog: Catalog }) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [shown, setShown] = useState(PAGE);
  const [picked, setPicked] = useState<{ file: string } | null>(null);
  const [enlarged, setEnlarged] = useState<GameMap | null>(null);
  const pickedCard = useRef<HTMLElement>(null);

  // Typing stays quick, as the cards may follow a moment later.
  const settled = useDeferredValue(filters);
  const maps = useMemo(() => find(catalog.maps, settled), [catalog, settled]);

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
          <MapCard key={map.file} map={map} needs={settled.needs} showsBatch={hasBatches} ref={map.file === picked?.file ? pickedCard : undefined} isPicked={map.file === picked?.file} onEnlarge={() => setEnlarged(map)} />
        ))}
      </div>
      {enlarged && <PictureViewer map={enlarged} onClose={() => setEnlarged(null)} />}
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
