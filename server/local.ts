// The server on this computer, to try things without Cloudflare: "node local.ts". The site finds it with VITE_TIMES=http://localhost:8788.
// Everything is in memory and gone when it stops, unless DATA names a file. SAVE_KEY has to be the map's own for real save files.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import server from "./src/index.ts";

type Value = string | number | null;

/** Cloudflare's database is SQLite too. */
export function openDatabase(file = ":memory:") {
  const data = new DatabaseSync(file);
  data.exec(readFileSync(join(import.meta.dirname, "schema.sql"), "utf8"));
  const prepare = (sql: string, values: Value[] = []) => ({
    bind: (...bound: Value[]) => prepare(sql, bound),
    first: async <T>() => (data.prepare(sql).get(...values) ?? null) as T | null,
    all: async <T>() => ({ results: data.prepare(sql).all(...values) as T[] }),
    run: async () => data.prepare(sql).run(...values),
  });
  return { prepare };
}

if (import.meta.main) {
  const env = { DB: openDatabase(process.env.DATA), SAVE_KEY: process.env.SAVE_KEY ?? "test", ADMIN_PASSWORD: process.env.ADMIN_PASSWORD ?? "test" };
  createServer(async (incoming, outgoing) => {
    const parts: Buffer[] = [];
    for await (const part of incoming) parts.push(part as Buffer);
    const response = await server.fetch(
      new Request(`http://localhost${incoming.url}`, { method: incoming.method, headers: incoming.headers as Record<string, string>, body: parts.length > 0 ? Buffer.concat(parts) : undefined }),
      env,
    );
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  }).listen(8788, "127.0.0.1", () => console.log("http://localhost:8788"));
}
