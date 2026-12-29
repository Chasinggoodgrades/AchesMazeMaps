import type { GameMap } from "./catalog.ts";

interface Challenge {
  one: string;
  many: string;
  /** Nearly every map has these, so they come last on a card. */
  basic?: boolean;
}

/** What each challenge is called on the site, by the generator's name for it. Any that isn't in here isn't shown. */
const CHALLENGES: Record<string, Challenge> = {
  Blocker: { one: "meteor ice section", many: "meteor ice sections" },
  Torchlit: { one: "torchlit path", many: "torchlit paths" },
  Night: { one: "dark path", many: "dark paths" },
  Shadows: { one: "dark crossing", many: "dark crossings" },
  FireWall: { one: "line of fire", many: "lines of fire" },
  FrostNova: { one: "lich field", many: "lich fields" },
  Dragon: { one: "sleeping dragon", many: "sleeping dragons" },
  Butchers: { one: "butcher's alley", many: "butcher's alleys" },
  Relay: { one: "teleport relay", many: "teleport relays" },
  PortalIslands: { one: "portal islands", many: "portal islands" },
  PortalShuffle: { one: "shuffling portals", many: "shuffling portals" },
  DriftingPortal: { one: "moving portal", many: "moving portals" },
  SwapRings: { one: "two-lane swap", many: "two-lane swaps" },
  Hook: { one: "hook ride", many: "hook rides" },
  Mirror: { one: "mirror walk", many: "mirror walks" },
  Boulder: { one: "rolling boulder", many: "rolling boulders" },
  Conveyor: { one: "conveyor", many: "conveyors" },
  Stampede: { one: "knight charge", many: "knight charges" },
  Chase: { one: "knight chase", many: "knight chases" },
  Siege: { one: "siege engine field", many: "siege engine fields" },
  SafeRing: { one: "shrinking ring", many: "shrinking rings" },
  IceCharge: { one: "ice charge", many: "ice charges" },
  Ambush: { one: "ambush", many: "ambushes" },
  Door: { one: "key door", many: "key doors" },
  Bonfire: { one: "bonfire", many: "bonfires" },
  Shockwave: { one: "shockwave tauren", many: "shockwave taurens" },
  Mortar: { one: "mortar", many: "mortars", basic: true },
  Snake: { one: "wisp snake", many: "wisp snakes", basic: true },
  Gate: { one: "gate", many: "gates", basic: true },
  HoldGate: { one: "held gate", many: "held gates", basic: true },
  SwitchBridge: { one: "switch bridge", many: "switch bridges", basic: true },
  Ferry: { one: "moving platform", many: "moving platforms", basic: true },
  ArenaWall: { one: "wisp wall", many: "wisp walls", basic: true },
  RotatingWall: { one: "wisp wheel", many: "wisp wheels", basic: true },
  Whirl: { one: "wisp circle", many: "wisp circles", basic: true },
  Flower: { one: "wisp flower", many: "wisp flowers", basic: true },
};

export const isNamed = (what: string) => what in CHALLENGES;

export function nameOf(what: string, count: number): string {
  const challenge = CHALLENGES[what];
  if (!challenge) return what;
  return count === 1 ? challenge.one : challenge.many;
}

/** The challenges of a map, with the special ones before the basic ones and the most of each first. */
export function challengesOf(map: GameMap): [what: string, count: number][] {
  const isBasic = (what: string) => Number(CHALLENGES[what]?.basic ?? false);
  return Object.entries(map.has)
    .filter(([what]) => isNamed(what))
    .sort(([a, countA], [b, countB]) => isBasic(a) - isBasic(b) || countB - countA || nameOf(a, 2).localeCompare(nameOf(b, 2)));
}

/** Every challenge that some map has, by name. */
export const challengesIn = (maps: GameMap[]) =>
  [...new Set(maps.flatMap((map) => Object.keys(map.has)))].filter(isNamed).sort((a, b) => nameOf(a, 2).localeCompare(nameOf(b, 2)));
