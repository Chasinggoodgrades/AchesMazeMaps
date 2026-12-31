import type { SaveFile } from "./server.ts";

const LINE = /BlzSendSyncData\("mazeLine","(.*)"\)/g;

export interface Found {
  /** Those with a best time in them, of maps that are on the site. */
  files: SaveFile[];
  /** How many files of maps there were in all. */
  maps: number;
  /** Whether some are of a name that isn't from Battle.net. */
  hasOffline: boolean;
}

/** The save files in a folder that was picked: AchesMaze, one above it, or a player's own in it. */
export async function readFolder(picked: Iterable<File>, mazes: Set<string>): Promise<Found> {
  const found: Found = { files: [], maps: 0, hasOffline: false };
  for (const file of picked) {
    const [, player, map] = /([^/]+)\/maps\/(-?\d+-[0-9A-F]{8})\.txt$/.exec(file.webkitRelativePath) ?? [];
    if (!player || !map) continue;
    found.maps++;
    if (!player.includes("#")) {
      found.hasOffline = true;
      continue;
    }

    if (!mazes.has(map)) continue;
    const lines = Array.from((await file.text()).matchAll(LINE), ([, line]) => line ?? "");
    if (lines.some((line) => line.startsWith("best."))) found.files.push({ player, map, lines });
  }
  return found;
}
