import type { GameMap, Kind } from "./catalog.ts";
import { boardOf, type Mode } from "./server.ts";

/** All times as the server sends them, in no order: maps and players by their numbers. */
export interface AllTimes {
  maps: Record<number, string>;
  players: Record<number, string>;
  /** Map, way to play, tenths of a second, day, and everyone who was there. */
  times: [number, Mode, number, string, number[]][];
}

export interface Run {
  map: GameMap;
  mode: Mode;
  tenths: number;
  day: string;
  names: string[];
}

export interface Leader {
  name: string;
  records: number;
  finished: number;
  /** How many maps of each kind they finished. */
  kinds: Record<Kind, number>;
  nightmares: number;
}

export interface Leaders {
  /** Most records first. */
  players: Leader[];
  /** The fastest run of each map on each board, fastest first. */
  records: Run[];
  biggest: Run[];
}

/** Only maps that are on the site count. A record of a team is one for everybody in it. */
export function findLeaders({ maps, players, times }: AllTimes, catalog: GameMap[]): Leaders {
  const byMaze = new Map(catalog.map((map) => [map.maze, map]));
  const all = new Map<number, Leader>();
  for (const [number, name] of Object.entries(players)) all.set(Number(number), { name, records: 0, finished: 0, kinds: { Maze: 0, Mix: 0, Slide: 0 }, nightmares: 0 });
  const records: Run[] = [];
  const teams: Run[] = [];
  const taken = new Set<string>();
  const finished = new Set<string>();

  for (const [mapAt, mode, tenths, day, team] of [...times].sort((a, b) => a[2] - b[2])) {
    const map = byMaze.get(maps[mapAt] ?? "");
    if (!map) continue;

    const run = { map, mode, tenths, day, names: team.map((at) => players[at] ?? "?").sort((a, b) => a.localeCompare(b)) };
    if (team.length > 1) teams.push(run);
    const place = `${mapAt} ${boardOf(mode)}`;
    const isRecord = !taken.has(place);
    if (isRecord) {
      taken.add(place);
      records.push(run);
    }

    for (const at of team) {
      const leader = all.get(at);
      if (!leader) continue;
      if (isRecord) leader.records++;
      if (finished.has(`${mapAt} ${at}`)) continue;
      finished.add(`${mapAt} ${at}`);
      leader.finished++;
      leader.kinds[map.kind]++;
      if (map.kind === "Slide" && map.difficulty === "Nightmare") leader.nightmares++;
    }
  }

  return {
    players: [...all.values()].filter((one) => one.finished > 0).sort((a, b) => b.records - a.records || b.finished - a.finished || a.name.localeCompare(b.name)),
    records,
    biggest: teams.sort((a, b) => b.names.length - a.names.length || a.tenths - b.tenths),
  };
}
