import type { Difficulty, GameMap, Kind } from "./catalog.ts";
import { downloadsOf, type Summary } from "./server.ts";

type Compare = (a: GameMap, b: GameMap, summary: Summary) => number;

export const SORTS = {
  newest: { label: "Newest first", compare: (a, b) => b.number - a.number },
  name: { label: "Name", compare: (a, b) => a.title.localeCompare(b.title) },
  shortest: { label: "Fewest checkpoints", compare: (a, b) => a.checkpoints - b.checkpoints },
  longest: { label: "Most checkpoints", compare: (a, b) => b.checkpoints - a.checkpoints },
  near: { label: "Shortest checkpoints", compare: (a, b) => (a.tiles ?? Infinity) - (b.tiles ?? Infinity) || a.number - b.number },
  loved: { label: "Most downloaded", compare: (a, b, summary) => downloadsOf(b, summary) - downloadsOf(a, summary) || b.number - a.number },
  far: { label: "Longest checkpoints", compare: (a, b) => (b.tiles ?? 0) - (a.tiles ?? 0) || a.number - b.number },
} satisfies Record<string, { label: string; compare: Compare }>;

export type Sort = keyof typeof SORTS;

/** How far apart checkpoints are on average, in tiles. About a third of the maps are in each. */
export const LENGTHS = {
  short: { label: "Short checkpoints, under 160 tiles", from: 0, below: 160 },
  medium: { label: "Medium checkpoints, 160 to 240 tiles", from: 160, below: 241 },
  long: { label: "Long checkpoints, over 240 tiles", from: 241, below: Infinity },
} satisfies Record<string, { label: string; from: number; below: number }>;

export type Length = keyof typeof LENGTHS;

export interface Filters {
  kind: Kind | null;
  difficulty: Difficulty | null;
  batch: number | null;
  length: Length | null;
  search: string;
  /** Challenges a map must have, each at this many checkpoints or more. */
  needs: { what: string; least: number }[];
  sort: Sort;
}

export const NO_FILTERS: Filters = { kind: null, difficulty: null, batch: null, length: null, search: "", needs: [], sort: "newest" };

export const numberOf = (map: GameMap) => String(map.number).padStart(3, "0");

export function fits(map: GameMap, { kind, difficulty, batch, length, search, needs }: Filters): boolean {
  return (
    (kind === null || map.kind === kind) &&
    (difficulty === null || map.difficulty === difficulty) &&
    (batch === null || map.batch === batch) &&
    (length === null || (map.tiles !== null && map.tiles >= LENGTHS[length].from && map.tiles < LENGTHS[length].below)) &&
    needs.every(({ what, least }) => (map.has[what] ?? 0) >= least) &&
    `${map.title} ${numberOf(map)}`.toLowerCase().includes(search.trim().toLowerCase())
  );
}

export function find(maps: GameMap[], filters: Filters, summary: Summary): GameMap[] {
  const compare: Compare = SORTS[filters.sort].compare;
  return maps.filter((map) => fits(map, filters)).sort((a, b) => compare(a, b, summary));
}
