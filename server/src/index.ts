import { isMaze, isPlayer, MODES, type Best, type Mode, read, type SaveFile } from "./saves.ts";

/** As much of Cloudflare's database as is used here. */
interface Statement {
  bind(...values: (string | number | null)[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

interface Env {
  DB: { prepare(sql: string): Statement };
  /** What the map signs save files with. */
  SAVE_KEY: string;
  ADMIN_PASSWORD: string;
}

const SUMMARY_FOR = 5 * 60 * 1000; // milliseconds
const MOST_FILES = 50;             // in one request, as there are only 10 milliseconds for each
const MOST_LINES = 200;
const MOST_BYTES = 500_000;
const MOST_DOWNLOADS = 300;        // a day that count for one person
const MOST_GUESSES = 10;           // at the password, a day
const SHOWN = 100;                 // times on a board

const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Max-Age": "86400",
};

class Refusal extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const reply = (value: unknown, status = 200) => Response.json(value, { status, headers: HEADERS });
const prepared = (body: string) => new Response(body, { headers: { ...HEADERS, "Content-Type": "application/json", "Cache-Control": "max-age=60" } });
const today = () => new Date().toISOString().slice(0, 10);

/** Without the number behind it, by which anyone could be added as a friend. */
const shortName = (player: string) => player.split("#")[0]!;
/** Of a team everyone's. */
const namesOf = (player: string, isWhole = false) => player.split(" ").map((one) => (isWhole ? one : shortName(one))).join(", ");

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: HEADERS });
      const { pathname, searchParams } = new URL(request.url);
      switch (`${request.method} ${pathname}`) {
        case "GET /summary":
          return prepared((await numbers(env)).summary);
        case "GET /leaders":
          return prepared((await numbers(env)).leaders);
        case "GET /times":
          return reply(await board(request, env, searchParams.get("map")));
        case "POST /downloads":
          return reply(await countDownload(request, env));
        case "POST /times":
          return reply(await addTimes(request, env));
        case "PATCH /times":
          return reply(await setRemoved(request, env));
        case "POST /admin":
          await mustBeAdmin(request, env);
          return reply({ ok: true });
        default:
          return reply({ error: "There is nothing here." }, 404);
      }
    } catch (error) {
      if (error instanceof Refusal) return reply({ error: error.message }, error.status);
      console.error(error);
      return reply({ error: "Something went wrong. Try again later." }, 500);
    }
  },
};

async function bodyOf(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > MOST_BYTES) throw new Refusal(413, "That is too much at once.");
  try {
    const body: unknown = JSON.parse(text);
    if (typeof body === "object" && body !== null) return body as Record<string, unknown>;
  } catch {
    // Told below.
  }
  throw new Refusal(400, "That can't be read.");
}

async function digest(text: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** The same for one connection all day, and no use to find out whose it is. */
const whoIs = async (request: Request, env: Env) =>
  (await digest(`${env.ADMIN_PASSWORD}/${today()}/${request.headers.get("CF-Connecting-IP") ?? ""}`)).slice(0, 24);

// ---- Downloads

async function countDownload(request: Request, env: Env) {
  const { map } = await bodyOf(request);
  if (!isMaze(map) && !(typeof map === "string" && /^#\d{1,7}$/.test(map))) throw new Refusal(400, "That is no map.");

  const who = await whoIs(request, env);
  // Only what is new gets a row, and only those that got one count.
  const isNew = await env.DB.prepare(
    `INSERT INTO visits (day, who, what) SELECT ?1, ?2, ?3 WHERE (SELECT COUNT(*) FROM visits WHERE day = ?1 AND who = ?2) < ${MOST_DOWNLOADS}
     ON CONFLICT DO NOTHING RETURNING 1 AS new`,
  ).bind(today(), who, map).first();
  if (!isNew) return { counted: false };
  await env.DB.prepare("INSERT INTO downloads (map, count) VALUES (?1, 1) ON CONFLICT DO UPDATE SET count = count + 1").bind(map).run();
  return { counted: true };
}

// ---- Times

function isSaveFile(value: unknown): value is SaveFile {
  const { player, map, lines } = (value ?? {}) as Partial<SaveFile>;
  return (player === null || isPlayer(player)) && isMaze(map) && Array.isArray(lines) && lines.length <= MOST_LINES && lines.every((line) => typeof line === "string");
}

async function addTimes(request: Request, env: Env) {
  if (!env.SAVE_KEY) throw new Refusal(503, "Times can't be uploaded yet.");
  const { files } = await bodyOf(request);
  if (!Array.isArray(files) || files.length > MOST_FILES) throw new Refusal(400, `Send up to ${MOST_FILES} files at once.`);

  let refused = 0;
  const times = new Map<string, Best>(); // a team has a file for each win, and only its fastest matters
  for (const file of files) {
    const found = isSaveFile(file) ? read(file, env.SAVE_KEY) : null;
    if (!found) refused++;
    for (const time of found ?? []) {
      const key = `${time.map} ${time.mode} ${time.player}`;
      if (time.tenths < (times.get(key)?.tenths ?? Infinity)) times.set(key, time);
    }
  }

  // All of them in one go. A time only takes the place of a slower one, and one that was removed stays so.
  const { results } = await env.DB.prepare(
    `INSERT INTO times (map, mode, player, tenths, core, day)
     SELECT value ->> 'map', value ->> 'mode', value ->> 'player', value ->> 'tenths', value ->> 'core', ?2 FROM json_each(?1) WHERE true
     ON CONFLICT (map, mode, player) DO UPDATE SET tenths = excluded.tenths, core = excluded.core, day = excluded.day
     WHERE excluded.tenths < times.tenths AND times.removed = 0
     RETURNING map, mode, tenths`,
  ).bind(JSON.stringify([...times.values()]), today()).all<{ map: string; mode: Mode; tenths: number }>();
  if (results.length > 0) await renewSummary(env);
  return { added: results, known: times.size - results.length, refused };
}

interface Row {
  id: number;
  mode: Mode;
  player: string;
  tenths: number;
  core: string | null;
  day: string;
  removed: number;
}

/** The fastest of each way to play. The admin also sees whole names and what was removed. */
async function board(request: Request, env: Env, map: string | null) {
  if (!isMaze(map)) throw new Refusal(400, "That is no map.");
  const isAdmin = request.headers.has("Authorization");
  if (isAdmin) await mustBeAdmin(request, env);

  const { results } = await env.DB.prepare(
    `SELECT id, mode, player, tenths, core, day, removed FROM
       (SELECT *, ROW_NUMBER() OVER (PARTITION BY mode ORDER BY tenths, id) AS place FROM times WHERE map = ?1 AND removed <= ?2)
     WHERE place <= ${SHOWN} ORDER BY tenths, id`,
  ).bind(map, isAdmin ? 1 : 0).all<Row>();
  return Object.fromEntries(
    MODES.map((mode) => [
      mode,
      results.filter((row) => row.mode === mode).map(({ id, player, tenths, core, day, removed }) => ({ id, name: namesOf(player, isAdmin), tenths, core, day, removed: removed === 1 })),
    ]),
  );
}

// ---- The numbers on the cards and the leaderboards

/** Both as the site gets them. Kept on lines of their own: the downloads change all the time, the rest only when a time does. */
async function numbers(env: Env): Promise<{ summary: string; leaders: string }> {
  const now = Date.now();
  const last = await env.DB.prepare("SELECT made, body FROM summary WHERE id = 1").first<{ made: number; body: string }>();
  let [downloads, records, leaders] = last?.body.split("\n") ?? [];
  if (!last || now - last.made >= SUMMARY_FOR || !leaders) {
    downloads = await jsonFrom(env, "SELECT json_group_object(map, count) AS json FROM downloads");
    if (!last?.made || !records || !leaders) {
      records = await findRecords(env);
      leaders = await jsonFrom(env, LEADERS);
    }

    await env.DB.prepare("INSERT INTO summary (id, made, body) VALUES (1, ?1, ?2) ON CONFLICT (id) DO UPDATE SET made = excluded.made, body = excluded.body").bind(now, [downloads, records, leaders].join("\n")).run();
    await env.DB.prepare("DELETE FROM visits WHERE day < ?1").bind(today()).run();
  }

  return { summary: `{"downloads":${downloads},"records":${records}}`, leaders };
}

const jsonFrom = async (env: Env, sql: string) => (await env.DB.prepare(sql).first<{ json: string }>())!.json;

async function findRecords(env: Env): Promise<string> {
  // Beside MIN, SQLite gives the other columns of the row that has it.
  const { results } = await env.DB.prepare("SELECT map, mode, player, core, MIN(tenths) AS tenths FROM times WHERE removed = 0 GROUP BY map, mode")
    .all<{ map: string; mode: Mode; player: string; core: string | null; tenths: number }>();
  const best: Record<string, Partial<Record<Mode, { name: string; tenths: number; core: string | null }>>> = {};
  for (const { map, mode, player, tenths, core } of results) (best[map] ??= {})[mode] = { name: namesOf(player), tenths, core };
  return JSON.stringify(best);
}

/**
 * All times, with maps and players by numbers, as each comes up many times. The site works the leaderboards out of them, as only
 * it knows the maps. Put together by the database, as the script has just 10 milliseconds.
 */
const LEADERS = `
  WITH one AS (SELECT times.id, map, mode, tenths, day, who.value AS player
      FROM times, json_each('["' || replace(player, ' ', '","') || '"]') AS who WHERE removed = 0),
    players AS (SELECT player, ROW_NUMBER() OVER (ORDER BY player) AS number FROM (SELECT DISTINCT player FROM one)),
    maps AS (SELECT map, ROW_NUMBER() OVER (ORDER BY map) AS number FROM (SELECT DISTINCT map FROM one)),
    runs AS (SELECT json_array(maps.number, mode, tenths, day, json_group_array(players.number)) AS run
      FROM one JOIN players USING (player) JOIN maps USING (map) GROUP BY one.id)
  SELECT json_object(
    'maps', (SELECT json_group_object(CAST(number AS TEXT), map) FROM maps),
    'players', (SELECT json_group_object(CAST(number AS TEXT), substr(player, 1, instr(player, '#') - 1)) FROM players),
    'times', (SELECT json_group_array(json(run)) FROM runs)) AS json`;

const renewSummary = (env: Env) => env.DB.prepare("UPDATE summary SET made = 0").run();

// ---- The admin

async function mustBeAdmin(request: Request, env: Env) {
  // Without a password set nobody is.
  const given = /^Bearer (.+)$/.exec(request.headers.get("Authorization") ?? "")?.[1];
  if (!given || !env.ADMIN_PASSWORD) throw new Refusal(401, "Wrong password.");

  const who = await whoIs(request, env);
  const wrong = await env.DB.prepare("SELECT count FROM visits WHERE day = ?1 AND who = ?2 AND what = 'password'").bind(today(), who).first<{ count: number }>();
  if ((wrong?.count ?? 0) >= MOST_GUESSES) throw new Refusal(429, "Too many wrong passwords. Try again tomorrow.");

  // Sent with letters outside of plain text encoded, as a header can't have them. Digests, so that how long it takes gives nothing away.
  if ((await digest(given)) === (await digest(encodeURIComponent(env.ADMIN_PASSWORD)))) return;
  await env.DB.prepare("INSERT INTO visits (day, who, what) VALUES (?1, ?2, 'password') ON CONFLICT DO UPDATE SET count = count + 1").bind(today(), who).run();
  throw new Refusal(401, "Wrong password.");
}

/** Takes a time off the boards, or puts it back. */
async function setRemoved(request: Request, env: Env) {
  await mustBeAdmin(request, env);
  const { id, removed } = await bodyOf(request);
  if (typeof id !== "number" || typeof removed !== "boolean") throw new Refusal(400, "That is no time.");
  await env.DB.prepare("UPDATE times SET removed = ?2 WHERE id = ?1").bind(id, removed ? 1 : 0).run();
  await renewSummary(env);
  return { ok: true };
}
