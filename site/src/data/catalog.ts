export const KINDS = ["Maze", "Mix", "Slide"] as const;
export const DIFFICULTIES = ["Normal", "Hard", "Nightmare"] as const;

export type Kind = (typeof KINDS)[number];
export type Difficulty = (typeof DIFFICULTIES)[number];

export interface GameMap {
  file: string;
  /** Its picture, in pics. */
  pic: string;
  /** The same to look at closely, and the GitHub release that it is in. Null when there is none. */
  large: { file: string; release: string } | null;
  /** The GitHub release that the file is in. */
  release: string;
  size: number;
  /** Maps that came out together have the same one; it counts up from 1. */
  batch: number;
  title: string;
  kind: Kind;
  difficulty: Difficulty;
  number: number;
  /** The day it was built, as 2026-12-29. Null when it was not saved. */
  date: string | null;
  checkpoints: number;
  /** Average length from one checkpoint to the next, as -cplength says in the game. Null when it was not saved. */
  tiles: number | null;
  /** How many patrols it has in all. Null when it was not saved. */
  patrols: number | null;
  /** The version of the map code in it, such as 1.4. Null for maps from before versions were counted. */
  core: string | null;
  /** Its seed and a code, by which save files know it too. Another build of the same maze has the same. Null for maps from before that was saved. */
  maze: string | null;
  /** How many checkpoints have each challenge, by the generator's name for it. */
  has: Record<string, number>;
}

/** How many tiles of the way there are for each patrol, as the game's quest log says. Null when that is not known. */
export const tilesPerPatrol = ({ tiles, checkpoints, patrols }: GameMap) => (tiles && patrols ? (tiles * checkpoints) / patrols : null);

/** A category of one batch to download at once. Without a kind or difficulty it has those of every kind or difficulty. */
export interface Pack {
  batch: number;
  kind: Kind | null;
  difficulty: Difficulty | null;
  /** The GitHub release that its files are in. */
  release: string;
  count: number;
  /** More than one when it is too large for a single zip. */
  files: { file: string; size: number }[];
}

export interface Catalog {
  maps: GameMap[];
  packs: Pack[];
}

function fail(where: string, expected: string): never {
  throw new Error(`maps.json: ${where} should be ${expected}`);
}

const object = (value: unknown, where: string) =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : fail(where, "an object");
const text = (value: unknown, where: string) => (typeof value === "string" && value !== "" ? value : fail(where, "a text"));
const count = (value: unknown, where: string) => (typeof value === "number" && value >= 0 ? value : fail(where, "a number"));
const day = (value: unknown, where: string) =>
  typeof value === "string" && /^\d{4}-\d\d-\d\d$/.test(value) && !Number.isNaN(Date.parse(value)) ? value : fail(where, "a day like 2026-12-29");
const list = <T>(value: unknown, where: string, read: (item: unknown, where: string) => T) =>
  Array.isArray(value) ? value.map((item, i) => read(item, `${where}[${i}]`)) : fail(where, "a list");
const oneOf = <T extends string>(options: readonly T[], value: unknown, where: string) =>
  options.find((option) => option === value) ?? fail(where, `one of ${options.join(", ")}`);

function readPicture(value: unknown, where: string) {
  // A list from before these were on GitHub has only a path. Adding maps writes it anew.
  if (typeof value === "string") return null;
  const large = object(value, where);
  return { file: text(large.file, `${where}.file`), release: text(large.release, `${where}.release`) };
}

function readMap(value: unknown, where: string): GameMap {
  const map = object(value, where);
  return {
    file: text(map.file, `${where}.file`),
    pic: text(map.pic, `${where}.pic`),
    large: map.large == null ? null : readPicture(map.large, `${where}.large`),
    release: text(map.release, `${where}.release`),
    size: count(map.size, `${where}.size`),
    batch: count(map.batch, `${where}.batch`),
    title: text(map.title, `${where}.title`),
    kind: oneOf(KINDS, map.kind, `${where}.kind`),
    difficulty: oneOf(DIFFICULTIES, map.difficulty, `${where}.difficulty`),
    number: count(map.number, `${where}.number`),
    date: map.date == null ? null : day(map.date, `${where}.date`),
    checkpoints: count(map.checkpoints, `${where}.checkpoints`),
    tiles: map.tiles == null ? null : count(map.tiles, `${where}.tiles`),
    patrols: map.patrols == null ? null : count(map.patrols, `${where}.patrols`),
    core: map.core == null ? null : text(map.core, `${where}.core`),
    maze: map.maze == null ? null : text(map.maze, `${where}.maze`),
    has: Object.fromEntries(Object.entries(object(map.has, `${where}.has`)).map(([what, n]) => [what, count(n, `${where}.has.${what}`)])),
  };
}

function readPack(value: unknown, where: string): Pack {
  const pack = object(value, where);
  return {
    batch: count(pack.batch, `${where}.batch`),
    kind: pack.kind === null ? null : oneOf(KINDS, pack.kind, `${where}.kind`),
    difficulty: pack.difficulty === null ? null : oneOf(DIFFICULTIES, pack.difficulty, `${where}.difficulty`),
    release: text(pack.release, `${where}.release`),
    count: count(pack.count, `${where}.count`),
    files: list(pack.files, `${where}.files`, (item, at) => {
      const file = object(item, at);
      return { file: text(file.file, `${at}.file`), size: count(file.size, `${at}.size`) };
    }),
  };
}

/** Checks what the map tool wrote, so a mistake in it shows up while building and not on the site. */
export function parseCatalog(value: unknown): Catalog {
  const catalog = object(value, "it");
  return {
    maps: list(catalog.maps, "maps", readMap),
    packs: list(catalog.packs, "packs", readPack),
  };
}

/** The batches that there are, newest first. */
export const batchesIn = (maps: GameMap[]) => [...new Set(maps.map((map) => map.batch))].sort((a, b) => b - a);

export async function loadCatalog(): Promise<Catalog> {
  const response = await fetch("maps.json", { cache: "no-cache" });
  if (!response.ok) throw new Error(`maps.json: ${response.status}`);
  return parseCatalog(await response.json());
}
