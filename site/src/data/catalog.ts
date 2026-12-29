export const KINDS = ["Maze", "Mix", "Slide"] as const;
export const DIFFICULTIES = ["Easy", "Normal", "Hard"] as const;

export type Kind = (typeof KINDS)[number];
export type Difficulty = (typeof DIFFICULTIES)[number];

export interface GameMap {
  file: string;
  /** Its picture, in pics. */
  pic: string;
  /** The GitHub release that the file is in. */
  release: string;
  size: number;
  title: string;
  kind: Kind;
  difficulty: Difficulty;
  number: number;
  checkpoints: number;
  /** How many checkpoints have each challenge, by the generator's name for it. */
  has: Record<string, number>;
}

/** A category to download at once. Without a kind or difficulty it has those of every kind or difficulty. */
export interface Pack {
  kind: Kind | null;
  difficulty: Difficulty | null;
  count: number;
  /** More than one when it is too large for a single zip. */
  files: { file: string; size: number }[];
}

export interface Catalog {
  zipRelease: string;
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
const list = <T>(value: unknown, where: string, read: (item: unknown, where: string) => T) =>
  Array.isArray(value) ? value.map((item, i) => read(item, `${where}[${i}]`)) : fail(where, "a list");
const oneOf = <T extends string>(options: readonly T[], value: unknown, where: string) =>
  options.find((option) => option === value) ?? fail(where, `one of ${options.join(", ")}`);

function readMap(value: unknown, where: string): GameMap {
  const map = object(value, where);
  return {
    file: text(map.file, `${where}.file`),
    pic: text(map.pic, `${where}.pic`),
    release: text(map.release, `${where}.release`),
    size: count(map.size, `${where}.size`),
    title: text(map.title, `${where}.title`),
    kind: oneOf(KINDS, map.kind, `${where}.kind`),
    difficulty: oneOf(DIFFICULTIES, map.difficulty, `${where}.difficulty`),
    number: count(map.number, `${where}.number`),
    checkpoints: count(map.checkpoints, `${where}.checkpoints`),
    has: Object.fromEntries(Object.entries(object(map.has, `${where}.has`)).map(([what, n]) => [what, count(n, `${where}.has.${what}`)])),
  };
}

function readPack(value: unknown, where: string): Pack {
  const pack = object(value, where);
  return {
    kind: pack.kind === null ? null : oneOf(KINDS, pack.kind, `${where}.kind`),
    difficulty: pack.difficulty === null ? null : oneOf(DIFFICULTIES, pack.difficulty, `${where}.difficulty`),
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
    zipRelease: text(catalog.zipRelease, "zipRelease"),
    maps: list(catalog.maps, "maps", readMap),
    packs: list(catalog.packs, "packs", readPack),
  };
}

export async function loadCatalog(): Promise<Catalog> {
  const response = await fetch("maps.json", { cache: "no-cache" });
  if (!response.ok) throw new Error(`maps.json: ${response.status}`);
  return parseCatalog(await response.json());
}
