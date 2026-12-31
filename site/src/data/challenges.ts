import type { GameMap } from "./catalog.ts";

interface Challenge {
  one: string;
  many: string;
  /** What it does and what to do about it, in a line. */
  about: string;
  /** Nearly every map has these, so they come last on a card. */
  basic?: boolean;
}

/** What each challenge is called on the site, by the generator's name for it. Any that isn't in here isn't shown. */
const CHALLENGES: Record<string, Challenge> = {
  Blocker: { one: "meteor ice section", many: "meteor ice sections", about: "A big mob blocks the ice. Fetch a meteor from a side lane and throw it at him." },
  Torchlit: { one: "torchlit path", many: "torchlit paths", about: "The torches on the path are the only light. Run from one to the next between the packs." },
  Night: { one: "dark path", many: "dark paths", about: "Packs cross in the dark, and you only see them near a light." },
  Shadows: { one: "dark crossing", many: "dark crossings", about: "Units step out of the dark in rows and cross the light. Slip between them." },
  FireWall: { one: "line of fire", many: "lines of fire", about: "A priest sends lines of fire across the field, one after another." },
  FrostNova: { one: "lich field", many: "lich fields", about: "A lich makes patches of ground burst with frost. A ring fills on each one first." },
  Dragon: { one: "sleeping dragon", many: "sleeping dragons", about: "When the dragon wakes, the whole lane burns. Hide in a side pocket." },
  Minefield: { one: "wisp minefield", many: "wisp minefields", about: "Mines everywhere but on one winding way. A wisp flies it for you, then you walk it from memory." },
  Butchers: { one: "butcher's alley", many: "butcher's alleys", about: "Butchers throw hooks over the lane and drag you back. A red line shows where." },
  Relay: { one: "teleport relay", many: "teleport relays", about: "A ring sends you from circle to circle by itself. Pick a moment when they are clear." },
  PortalIslands: { one: "portal islands", many: "portal islands", about: "Rings take you from island to island. Each leads to the flag of its own colour." },
  DriftingPortal: { one: "moving portal", many: "moving portals", about: "A ring takes you over the gap, but the place you come out keeps moving." },
  SwapRings: { one: "two-lane swap", many: "two-lane swaps", about: "Neither lane goes all the way. Use the rings to switch between them." },
  Hook: { one: "hook ride", many: "hook rides", about: "Step on a ring and a hook drags you over the gap, past whatever crosses it." },
  Mirror: { one: "mirror walk", many: "mirror walks", about: "A clone walks the next lane, mirrored. If it dies, so do you." },
  Boulder: { one: "rolling boulder", many: "rolling boulders", about: "Boulders roll down the lane faster than you run. Step into a gap as they pass." },
  Conveyor: { one: "conveyor", many: "conveyors", about: "The floor carries you forward or back, and turns around now and then." },
  Stampede: { one: "knight charge", many: "knight charges", about: "Ranks of knights charge at you. Weave through the lanes they leave open." },
  Chase: { one: "knight chase", many: "knight chases", about: "Knights ride down the lane from behind. Keep moving." },
  Siege: { one: "siege engine field", many: "siege engine fields", about: "Rows of siege engines roll over the field. Get out of their lines in time." },
  SafeRing: { one: "shrinking ring", many: "shrinking rings", about: "The whole field burns except for one ring. Stay inside as it moves and shrinks." },
  IceCharge: { one: "ice charge", many: "ice charges", about: "Mammoths or a crowd of murlocs charge at you down the ice." },
  Ambush: { one: "ambush", many: "ambushes", about: "Step on the strip and a pack jumps out. Find the gap, or run." },
  Door: { one: "key door", many: "key doors", about: "The path is shut until someone brings the key from a side path." },
  Bonfire: { one: "bonfire", many: "bonfires", about: "A fire sends units out in every direction, a few at a time." },
  Shockwave: { one: "shockwave tauren", many: "shockwave taurens", about: "A tauren slams the ground and throws out rings of wisps. Go through the gaps." },
  Mortar: { one: "mortar", many: "mortars", basic: true, about: "Shells land where you stand, after a warning. Don't stop for long." },
  Snake: { one: "wisp snake", many: "wisp snakes", basic: true, about: "A long tail of wisps goes round and round. Slip in behind it." },
  Gate: { one: "gate", many: "gates", basic: true, about: "Kills while it is shut. Some open with a ring, others open and shut by themselves." },
  HoldGate: { one: "charged gate", many: "charged gates", basic: true, about: "Stand on a ring to keep it open longer, then run. More players charge it faster." },
  SwitchBridge: { one: "switch bridge", many: "switch bridges", basic: true, about: "Step on every circle down the side paths to raise the bridge." },
  Ferry: { one: "moving platform", many: "moving platforms", basic: true, about: "A patch of ground carries you over the gap. Keep walking with it." },
  ArenaWall: { one: "wisp wall", many: "wisp walls", basic: true, about: "A wall of wisps crosses the field. Go through its gap." },
  RotatingWall: { one: "wisp wheel", many: "wisp wheels", basic: true, about: "An arm of wisps turns over the path like a windmill." },
  Whirl: { one: "wisp circle", many: "wisp circles", basic: true, about: "Wisps circle a spot on the path." },
  Flower: { one: "wisp flower", many: "wisp flowers", basic: true, about: "Petals of wisps grow out over the path, then wither. Go while it is bare." },
};

/** Nearly every map has several of these, so they are only explained and not on the cards. */
const COMMON: Record<string, Challenge> = {
  Blinker: { one: "blinker", many: "blinkers", about: "Leaps between spots. A ring shows where it lands next." },
  Charger: { one: "charger", many: "chargers", about: "Charges down the lane, rests at the end, then charges back." },
  Darter: { one: "darter", many: "darters", about: "Dashes straight across the path and back." },
  Hopper: { one: "hopper", many: "hoppers", about: "They cross and blink ahead in a wave, or two of them swap places. Rings show where they land." },
  FastPatrol: { one: "runner", many: "runners", about: "Runs a long line one way, then jumps back to the start." },
  March: { one: "marching lane", many: "marching lanes", about: "Units march up and down the lane, evenly spaced." },
  Escort: { one: "moving wisp ring", many: "moving wisp rings", about: "A small ring of wisps that turns as it crosses the path." },
  SweepingWall: { one: "sliding wisp wall", many: "sliding wisp walls", about: "A short row of wisps that slides to and fro over the path." },
};

const byName = (challenges: [string, Challenge][]) =>
  challenges.map(([what, { many, about }]) => ({ what, name: many, about })).sort((a, b) => a.name.localeCompare(b.name));

/** Every challenge that there can be, explained, by name. */
export const GUIDE = [
  { title: "Special challenges", challenges: byName(Object.entries(CHALLENGES).filter(([, { basic }]) => !basic)) },
  { title: "Basic challenges", challenges: byName([...Object.entries(CHALLENGES).filter(([, { basic }]) => basic), ...Object.entries(COMMON)]) },
];

/** How many of these maps have it, in percent. */
export const shareOf = (what: string, maps: GameMap[]) =>
  maps.length === 0 ? 0 : Math.round((100 * maps.filter((map) => (map.has[what] ?? 0) > 0).length) / maps.length);

export const aboutOf = (what: string) => CHALLENGES[what]?.about;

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
