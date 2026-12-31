/** The best times in one save file, once its signature is found to be right. */
export interface Best {
  map: string;
  mode: Mode;
  /** Of a team everyone, in order of name with a space between. */
  player: string;
  tenths: number;
  core: string | null;
}

export const MODES = ["solo", "team", "coop"] as const;
export type Mode = (typeof MODES)[number];

/**
 * A file as the site sends it: whose folder it was in, the maze code that it is named after, and its lines. That of a team's
 * win says itself who they are, and has no player here.
 */
export interface SaveFile {
  player: string | null;
  map: string;
  lines: string[];
}

const PRIMES = [65521, 65519, 65497, 65479];
const FACTORS = [31337, 27011, 29723, 25771];

/** Boils texts down to 16 digits exactly as the map does (Saves/Mixer.cs there). */
export function sign(texts: string[]): string {
  const lanes = [1, 2, 3, 4];
  const step = (value: number) => {
    for (let i = 0; i < 4; i++) lanes[i] = (lanes[i]! * FACTORS[i]! + value + 1) % PRIMES[i]!;
  };
  for (const text of texts) {
    // The game counts bytes, not letters.
    const bytes = new TextEncoder().encode(text);
    step(bytes.length % PRIMES[0]!);
    step(Math.floor(bytes.length / PRIMES[0]!));
    for (const byte of bytes) step(byte);
  }
  return lanes.map((lane) => lane.toString(16).toUpperCase().padStart(4, "0")).join("");
}

export const isMaze = (code: unknown): code is string => typeof code === "string" && /^-?\d{1,10}-[0-9A-F]{8}$/.test(code);

/** Only names that Battle.net gave out. Anyone can call themself anything offline. */
export const isPlayer = (name: unknown): name is string => typeof name === "string" && /^[^\s\p{C}#/\\<>"]{2,24}#\d{3,8}$/u.test(name);

function tenthsOf(seconds: string | undefined): number {
  const parts = /^(\d{1,6})\.(\d)$/.exec(seconds ?? "");
  return parts ? Number(parts[1]) * 10 + Number(parts[2]) : 0;
}

/**
 * Null when it is not as the map wrote it. An edited map has times of its own, which the site has no place for. A player's own
 * file also has their best times in teams, but not who else was there, so those only count from the file of the win.
 */
export function read({ player, map, lines }: SaveFile, key: string): Best[] | null {
  const signed = lines.slice(0, -1);
  if (lines.at(-1) !== `sign=${sign([key, player === null ? `runs/${map}` : `${player}/maps/${map}`, ...signed, key])}`) return null;

  const values = new Map(signed.map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]));
  if (values.get("edited") === "1") return [];
  if (player !== null) {
    const tenths = tenthsOf(values.get("best.solo"));
    return tenths > 0 ? [{ map, mode: "solo", player, tenths, core: values.get("core.solo") ?? null }] : [];
  }

  const mode = MODES.find((one) => one !== "solo" && one === values.get("mode"));
  const team = [...new Set([...values].filter(([name]) => name.startsWith("player.")).map(([, name]) => name))].sort();
  const tenths = tenthsOf(values.get("time"));
  if (!mode || tenths === 0 || team.length === 0 || !team.every(isPlayer)) return null;
  return [{ map, mode, player: team.join(" "), tenths, core: values.get("core") ?? null }];
}
