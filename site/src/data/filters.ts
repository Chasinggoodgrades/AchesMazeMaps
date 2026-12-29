import type { Difficulty, GameMap, Kind } from "./catalog.ts";

export const SORTS = {
  newest: { label: "Newest first", compare: (a, b) => b.number - a.number },
  name: { label: "Name", compare: (a, b) => a.title.localeCompare(b.title) },
  shortest: { label: "Shortest first", compare: (a, b) => a.checkpoints - b.checkpoints },
  longest: { label: "Longest first", compare: (a, b) => b.checkpoints - a.checkpoints },
} satisfies Record<string, { label: string; compare: (a: GameMap, b: GameMap) => number }>;

export type Sort = keyof typeof SORTS;

export interface Filters {
  kind: Kind | null;
  difficulty: Difficulty | null;
  search: string;
  /** Challenges a map must have, each at this many checkpoints or more. */
  needs: { what: string; least: number }[];
  sort: Sort;
}

export const NO_FILTERS: Filters = { kind: null, difficulty: null, search: "", needs: [], sort: "newest" };

export const numberOf = (map: GameMap) => String(map.number).padStart(3, "0");

export function fits(map: GameMap, { kind, difficulty, search, needs }: Filters): boolean {
  return (
    (kind === null || map.kind === kind) &&
    (difficulty === null || map.difficulty === difficulty) &&
    needs.every(({ what, least }) => (map.has[what] ?? 0) >= least) &&
    `${map.title} ${numberOf(map)}`.toLowerCase().includes(search.trim().toLowerCase())
  );
}

export const find = (maps: GameMap[], filters: Filters) => maps.filter((map) => fits(map, filters)).sort(SORTS[filters.sort].compare);
