import { useMemo } from "react";
import { batchesIn, DIFFICULTIES, type GameMap, KINDS } from "../data/catalog.ts";
import { challengesIn, nameOf } from "../data/challenges.ts";
import { type Filters, fits, type Length, LENGTHS, type Sort, SORTS } from "../data/filters.ts";
import { HAS_SERVER } from "../data/server.ts";
import { Choice } from "./Choice.tsx";
import styles from "./FilterBar.module.css";
import { KindIcon } from "./KindIcon.tsx";

interface Props {
  maps: GameMap[];
  filters: Filters;
  onChange: (changes: Partial<Filters>) => void;
  onRandom: () => void;
}

export function FilterBar({ maps, filters, onChange, onRandom }: Props) {
  const { needs } = filters;
  const challenges = useMemo(() => challengesIn(maps), [maps]);
  const batches = useMemo(() => batchesIn(maps), [maps]);
  const countOf = (kind: Filters["kind"]) => maps.filter((map) => fits(map, { ...filters, kind })).length;

  return (
    <div className={styles.bar}>
      <div className={`row ${styles.kinds}`}>
        {[null, ...KINDS].map((kind) => (
          <button
            key={kind ?? ""}
            type="button"
            data-kind={kind ?? undefined}
            className={kind === filters.kind ? "on" : undefined}
            aria-pressed={kind === filters.kind}
            onClick={() => onChange({ kind })}
          >
            {kind && <KindIcon kind={kind} />}
            {kind ?? "All"} {countOf(kind)}
          </button>
        ))}
      </div>
      <div className="row">
        <Choice
          options={[null, ...DIFFICULTIES]}
          value={filters.difficulty}
          onChange={(difficulty) => onChange({ difficulty })}
          label={(difficulty) => difficulty ?? "Any difficulty"}
        />
      </div>
      <div className="row">
        <input
          type="search"
          className={styles.search}
          placeholder="Search by name or number"
          aria-label="Search by name or number"
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
        />
        <select aria-label="Must have" value="" onChange={(e) => onChange({ needs: [...needs, { what: e.target.value, least: 1 }] })}>
          <option value="">Must have…</option>
          {challenges
            .filter((what) => !needs.some((need) => need.what === what))
            .map((what) => (
              <option key={what} value={what}>
                {nameOf(what, 2)}
              </option>
            ))}
        </select>
        <select aria-label="Checkpoint length" value={filters.length ?? ""} onChange={(e) => onChange({ length: (e.target.value || null) as Length | null })}>
          <option value="">Any checkpoint length</option>
          {Object.entries(LENGTHS).map(([length, { label }]) => (
            <option key={length} value={length}>
              {label}
            </option>
          ))}
        </select>
        {batches.length > 1 && (
          <select aria-label="Batch" value={filters.batch ?? ""} onChange={(e) => onChange({ batch: Number(e.target.value) || null })}>
            <option value="">Any batch</option>
            {batches.map((batch) => (
              <option key={batch} value={batch}>
                Batch {batch}
              </option>
            ))}
          </select>
        )}
        <select aria-label="Sort by" value={filters.sort} onChange={(e) => onChange({ sort: e.target.value as Sort })}>
          {Object.entries(SORTS).filter(([sort]) => HAS_SERVER || sort !== "loved").map(([sort, { label }]) => (
            <option key={sort} value={sort}>
              {label}
            </option>
          ))}
        </select>
        <button type="button" onClick={onRandom}>
          Random map
        </button>
      </div>
      {needs.length > 0 && (
        <div className="row">
          {needs.map(({ what, least }) => (
            <span key={what} className="row">
              <button
                type="button"
                className="on"
                title="Ask for one more"
                onClick={() => onChange({ needs: needs.map((need) => (need.what === what ? { what, least: least + 1 } : need)) })}
              >
                At least {least} {nameOf(what, least)}
              </button>
              <button type="button" aria-label={`Remove ${nameOf(what, 2)}`} onClick={() => onChange({ needs: needs.filter((need) => need.what !== what) })}>
                Remove
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
