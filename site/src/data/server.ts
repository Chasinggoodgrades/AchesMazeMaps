import type { GameMap } from "./catalog.ts";
import type { AllTimes } from "./leaders.ts";

/** The ways to play, as save files call them: one player, several who each get up by themselves, and several who revive one another. */
export type Mode = "solo" | "team" | "coop";

/** Both ways of playing with others are on one board. */
export const BOARDS = [
  { board: "solo", name: "Alone" },
  { board: "team", name: "Team" },
] as const;

export type Board = (typeof BOARDS)[number]["board"];
export const boardOf = (mode: Mode): Board => (mode === "solo" ? "solo" : "team");
export const nameOfBoard = (board: Board) => BOARDS.find((one) => one.board === board)?.name ?? "";

/** The server puts a comma between the names of a team. */
export const namesIn = (name: string) => name.split(", ");

/** Downloads and best times of all maps, by their maze codes. */
export interface Summary {
  downloads: Record<string, number>;
  records: Record<string, Partial<Record<Mode, Best>>>;
}

interface Best {
  name: string;
  tenths: number;
  core: string | null;
}

/** The fastest of a map on one board, and how it was played. */
export const bestOf = (records: Summary["records"][string] | undefined, board: Board) =>
  (Object.entries(records ?? {}) as [Mode, Best][])
    .filter(([mode]) => boardOf(mode) === board)
    .map(([mode, best]) => ({ ...best, mode }))
    .sort((a, b) => a.tenths - b.tenths)[0];

export interface Time {
  id: number;
  mode: Mode;
  /** Of a team everyone's. */
  name: string;
  tenths: number;
  core: string | null;
  day: string;
  /** Only the admin gets those. */
  removed: boolean;
}

/** A save file: whose folder it was in, the maze code that it is named after, and its lines. That of a team's win has no player. */
export interface SaveFile {
  player: string | null;
  map: string;
  lines: string[];
}

export interface Added {
  added: { map: string; mode: Mode; tenths: number }[];
  /** How many times were there already, or are no faster. */
  known: number;
  /** Files that are not as the map wrote them. */
  refused: number;
}

const SERVER = (import.meta.env.VITE_TIMES ?? "").replace(/\/+$/, "");
const PASSWORD = "admin-password";
const FILES_AT_ONCE = 50;

/** Without one the site shows no times or downloads. */
export const HAS_SERVER = SERVER !== "";
export const NO_SUMMARY: Summary = { downloads: {}, records: {} };

/** What a map goes by there. Older ones have no maze code. */
const keyOf = (map: GameMap) => map.maze ?? `#${map.number}`;
export const downloadsOf = (map: GameMap, summary: Summary) => summary.downloads[keyOf(map)] ?? 0;

/** From 7545 to 12:34.5. */
export function formatTime(tenths: number): string {
  const seconds = Math.floor(tenths / 10);
  const [hours, minutes] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60];
  const rest = `${String(seconds % 60).padStart(2, "0")}.${tenths % 10}`;
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}

async function ask<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(SERVER + path, options).catch(() => {
    throw new Error("The server can't be reached. Try again in a few minutes.");
  });
  const body: unknown = await response.json();
  if (!response.ok) throw new Error((body as { error?: string }).error ?? `Error ${response.status}`);
  return body as T;
}

export const loadLeaders = () => ask<AllTimes>("/leaders", { cache: "no-cache" });
export const loadSummary = () => ask<Summary>("/summary", { cache: "no-cache" });

/** Goes on in the background while the download starts. Those made while working on the site don't count. */
export function countDownload(map: GameMap): void {
  if (HAS_SERVER && import.meta.env.PROD) navigator.sendBeacon(`${SERVER}/downloads`, JSON.stringify({ map: keyOf(map) }));
}

export async function sendTimes(files: SaveFile[]): Promise<Added> {
  const all: Added = { added: [], known: 0, refused: 0 };
  for (let i = 0; i < files.length; i += FILES_AT_ONCE) {
    const part = await ask<Added>("/times", { method: "POST", body: JSON.stringify({ files: files.slice(i, i + FILES_AT_ONCE) }) });
    all.added.push(...part.added);
    all.known += part.known;
    all.refused += part.refused;
  }
  return all;
}

// ---- The admin. The server checks the password every time; that it is known here only makes the buttons show.

const authorized = (password: string) => ({ Authorization: `Bearer ${encodeURIComponent(password)}` });

/** Until the browser tab is closed. */
export const isSignedIn = () => sessionStorage.getItem(PASSWORD) !== null;
export const signOut = () => sessionStorage.removeItem(PASSWORD);

export async function signIn(password: string): Promise<void> {
  await ask("/admin", { method: "POST", headers: authorized(password) });
  sessionStorage.setItem(PASSWORD, password);
}

/** Those of each board, fastest first. */
export async function loadTimes(maze: string): Promise<Record<Board, Time[]>> {
  const password = sessionStorage.getItem(PASSWORD);
  const found = await ask<Record<Mode, Omit<Time, "mode">[]>>(`/times?map=${encodeURIComponent(maze)}`, password === null ? undefined : { headers: authorized(password) });
  const of = (mode: Mode) => found[mode].map((time) => ({ ...time, mode }));
  return { solo: of("solo"), team: [...of("team"), ...of("coop")].sort((a, b) => a.tenths - b.tenths || a.id - b.id) };
}

export const setRemoved = (id: number, removed: boolean) =>
  ask("/times", { method: "PATCH", headers: authorized(sessionStorage.getItem(PASSWORD) ?? ""), body: JSON.stringify({ id, removed }) });
