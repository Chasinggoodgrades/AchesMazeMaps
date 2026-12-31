import type { SaveFile } from "./server.ts";

const LINE = /BlzSendSyncData\("mazeLine","(.*)"\)/g;

export interface Found {
  /** Best times alone and wins as a team, of maps that are on the site. */
  files: SaveFile[];
  /** How many files of maps there were in all. */
  maps: number;
  /** Whether some are of a name that isn't from Battle.net. */
  hasOffline: boolean;
  /** Whether there are team times from before a win had a file that says who was there. */
  hasOldTeam: boolean;
}

/** The save files in a folder that was picked: AchesMaze, one above it, or a player's own in it. */
export async function readFolder(picked: Iterable<File>, mazes: Set<string>): Promise<Found> {
  const found: Found = { files: [], maps: 0, hasOffline: false, hasOldTeam: false };
  for (const file of picked) {
    const [, player, folder, map] = /([^/]+)\/(maps|runs)\/(-?\d+-[0-9A-F]{8})(?:-\d+)?\.txt$/.exec(file.webkitRelativePath) ?? [];
    if (!player || !map) continue;
    found.maps++;
    if (!player.includes("#")) {
      found.hasOffline = true;
      continue;
    }

    if (!mazes.has(map)) continue;
    const lines = Array.from((await file.text()).matchAll(LINE), ([, line]) => line ?? "");
    if (folder === "runs") found.files.push({ player: null, map, lines });
    else if (lines.some((line) => line.startsWith("best.solo="))) found.files.push({ player, map, lines });
    else if (lines.some((line) => line.startsWith("best."))) found.hasOldTeam = true;
  }
  return found;
}
