import type { Kind, Pack } from "./catalog.ts";

export const PLURAL: Record<Kind, string> = { Maze: "mazes", Mix: "mixes", Slide: "slides" };

const onGitHub = (release: string, file: string) =>
  `https://github.com/${import.meta.env.VITE_REPO}/releases/download/${release}/${encodeURIComponent(file)}`;
const onThisComputer = (folder: "maps" | "zips" | "info", file: string) => `/local/${folder}/${encodeURIComponent(file)}`;

export const mapLink = (release: string, file: string) => (import.meta.env.DEV ? onThisComputer("maps", file) : onGitHub(release, file));
export const zipLink = (release: string, file: string) => (import.meta.env.DEV ? onThisComputer("zips", file) : onGitHub(release, file));

/** A map's large picture. */
export const largeLink = ({ release, file }: { release: string; file: string }) =>
  import.meta.env.DEV ? onThisComputer("info", file) : onGitHub(release, file);

/** The page of one map, which shows its picture wherever the link is posted (made in vite.config.ts). While developing there is only the site itself. */
export const shareLink = (number: number) => new URL(import.meta.env.DEV ? `#map-${number}` : `map/${number}/`, location.href.split("#")[0]).href;

export const sizeOf = (pack: Pack) => pack.files.reduce((sum, { size }) => sum + size, 0);

export const formatSize = (bytes: number) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`);
/** From 2026-12-29 to Dec 29, 2026. */
export const formatDate = (date: string) => new Date(date).toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "UTC" });
export const formatCount = (maps: number) => `${maps} ${maps === 1 ? "map" : "maps"}`;

/** Where a picture is, by its name in maps.json. */
export const picture = (name: string) => `pics/${name.split("/").map(encodeURIComponent).join("/")}`;

/** The same for a style sheet. It needs the whole address, as a short one would be looked for beside the style sheet and not the page. */
export const pictureStyle = (name: string) => `url("${new URL(picture(name), document.baseURI).href}")`;
