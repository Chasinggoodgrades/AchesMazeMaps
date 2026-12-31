// "node --test" in this folder.
import assert from "node:assert/strict";
import { test } from "node:test";
import { openDatabase } from "./local.ts";
import server from "./src/index.ts";
import { sign } from "./src/saves.ts";

const KEY = "test", PASSWORD = "pass wörd", MAP = "7-A628759B";

function start() {
  const env = { DB: openDatabase(), SAVE_KEY: KEY, ADMIN_PASSWORD: PASSWORD };
  return async (method: string, path: string, body?: unknown, { password, from = "1.1.1.1" }: { password?: string; from?: string } = {}) => {
    const headers: Record<string, string> = { "CF-Connecting-IP": from };
    if (password !== undefined) headers.Authorization = `Bearer ${encodeURIComponent(password)}`;
    const response = await server.fetch(new Request(`http://x${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), env);
    return { status: response.status, body: response.status === 204 ? null : await response.json() } as { status: number; body: any };
  };
}

function save(player: string, values: Record<string, string>, map = MAP) {
  const lines = Object.entries({ version: "1", ...values }).map(([name, value]) => `${name}=${value}`);
  return { player, map, lines: [...lines, `sign=${sign([KEY, `${player}/maps/${map}`, ...lines, KEY])}`] };
}

function win(team: string[], time: string, values: Record<string, string> = {}, map = MAP) {
  const lines = ["version=1", "core=1.1", ...Object.entries({ mode: "team", time, ...values }).map(([name, value]) => `${name}=${value}`), ...team.map((one, i) => `player.${i + 1}=${one}`)];
  return { player: null, map, lines: [...lines, `sign=${sign([KEY, `runs/${map}`, ...lines, KEY])}`] };
}

test("one file of a win puts the whole team up, once", async () => {
  const ask = start();
  const add = async (...files: unknown[]) => (await ask("POST", "/times", { files })).body;
  const team = ["Bob#5678", "Ann#1234", "Cid#1111"];
  assert.deepEqual(await add(win(team, "90.0"), win(team, "80.5"), win(team, "85.0")), { added: [{ map: MAP, mode: "team", tenths: 805 }], known: 0, refused: 0 });
  assert.equal((await add(win([...team].reverse(), "80.5"))).known, 1);
  assert.equal((await add(win(["Ann#1234", "Bob#5678"], "100.0"), win(team, "70.0", { mode: "coop" }))).added.length, 2);
  await add(save("Bob#5678", { "best.solo": "61.5" }));
  const { body } = await ask("GET", `/times?map=${MAP}`);
  assert.deepEqual(body.team.map((t: any) => [t.name, t.tenths, t.core]), [["Ann, Bob, Cid", 805, "1.1"], ["Ann, Bob", 1000, "1.1"]]);
  assert.equal((await ask("GET", "/summary")).body.records[MAP].team.name, "Ann, Bob, Cid");
  const leaders = (await ask("GET", "/leaders")).body;
  assert.deepEqual([leaders.maps, leaders.players], [{ 1: MAP }, { 1: "Ann", 2: "Bob", 3: "Cid" }]);
  assert.deepEqual(leaders.times.map(([map, mode, tenths, , team]: any) => [map, mode, tenths, ...team.sort()]), [[1, "team", 805, 1, 2, 3], [1, "team", 1000, 1, 2], [1, "coop", 700, 1, 2, 3], [1, "solo", 615, 2]]);
  const good = win(team, "50.0");
  const bad = [{ ...good, player: "Ann#1234" }, { ...good, lines: good.lines.map((l) => l.replace("Cid", "Dan")) }, win(["Ann#1234", "Bob"], "50.0"), win([], "50.0"), win(team, "50.0", { mode: "solo" }), win(team, "x")];
  assert.deepEqual(await add(...bad), { added: [], known: 0, refused: bad.length });
});

test("times go up, and only faster ones take their place", async () => {
  const ask = start();
  const add = async (...files: unknown[]) => (await ask("POST", "/times", { files })).body;
  assert.deepEqual(await add(save("Ann#1234", { "best.solo": "61.5", "core.solo": "1.0", "best.coop": "50.0" })), {
    added: [{ map: MAP, mode: "solo", tenths: 615 }], known: 0, refused: 0,
  });
  assert.equal((await add(save("Ann#1234", { "best.solo": "61.5", "best.coop": "50.0" }))).known, 1);
  assert.equal((await add(save("Ann#1234", { "best.solo": "70.0" }))).known, 1);
  assert.equal((await add(save("Ann#1234", { "best.solo": "60.0", "core.solo": "1.1" }), save("Bob#5678", { "best.solo": "59.9" }))).added.length, 2);
  const { body } = await ask("GET", `/times?map=${MAP}`);
  assert.deepEqual(body.solo.map((t: any) => [t.name, t.tenths, t.core]), [["Bob", 599, null], ["Ann", 600, "1.1"]]);
  assert.deepEqual((await ask("GET", "/summary")).body.records[MAP], { solo: { name: "Bob", tenths: 599, core: null } });
});

test("no time gets in that the map did not write", async () => {
  const ask = start();
  const good = save("Ann#1234", { "best.solo": "61.5" });
  const bad = [
    { ...good, lines: good.lines.map((line) => line.replace("61.5", "11.5")) },
    { ...good, player: "Bob#5678" },
    { ...good, map: "8-A628759B" },
    { ...good, lines: good.lines.slice(0, -1) },
    { ...good, lines: [] },
    save("Ann", { "best.solo": "61.5" }), // offline
    save("Ann#1234", { "best.solo": "61.5" }, "nothing"),
    null, 5, {},
  ];
  assert.deepEqual((await ask("POST", "/times", { files: bad })).body, { added: [], known: 0, refused: bad.length });
  assert.deepEqual((await ask("POST", "/times", { files: [save("Ann#1234", { edited: "1", "best.solo": "61.5" }), save("Ann#1234", { "best.solo": "0.0" })] })).body, { added: [], known: 0, refused: 0 });
  for (const body of [null, {}, { files: 3 }, { files: Array(51).fill(good) }]) assert.equal((await ask("POST", "/times", body)).status, 400);
});

test("only the admin can remove a time, and it stays away", async () => {
  const ask = start();
  await ask("POST", "/times", { files: [save("Ann#1234", { "best.solo": "10.0" }), save("Bob#5678", { "best.solo": "60.0" })] });
  const { body } = await ask("GET", `/times?map=${MAP}`);
  const id = body.solo[0].id;
  for (const password of [undefined, "", "wrong", "pass word"]) assert.equal((await ask("PATCH", "/times", { id, removed: true }, { password, from: "2.2.2.2" })).status, 401);
  assert.equal((await ask("GET", "/summary")).body.records[MAP].solo.name, "Ann");
  assert.equal((await ask("PATCH", "/times", { id, removed: true }, { password: PASSWORD })).status, 200);
  assert.equal((await ask("GET", "/summary")).body.records[MAP].solo.name, "Bob");
  assert.equal((await ask("POST", "/times", { files: [save("Ann#1234", { "best.solo": "9.0" })] })).body.added.length, 0);
  assert.equal((await ask("GET", `/times?map=${MAP}`)).body.solo.length, 1);
  const seen = (await ask("GET", `/times?map=${MAP}`, undefined, { password: PASSWORD })).body.solo;
  assert.deepEqual(seen.map((t: any) => [t.name, t.removed]), [["Ann#1234", true], ["Bob#5678", false]]);
  await ask("PATCH", "/times", { id, removed: false }, { password: PASSWORD });
  assert.equal((await ask("GET", `/times?map=${MAP}`)).body.solo.length, 2);
});

test("the leaderboards are there without any times, and follow what is removed", async () => {
  const ask = start();
  assert.deepEqual((await ask("GET", "/leaders")).body, { maps: {}, players: {}, times: [] });
  await ask("POST", "/times", { files: [save("Ann#1234", { "best.solo": "10.0" })] });
  assert.equal((await ask("GET", "/leaders")).body.times.length, 1);
  await ask("PATCH", "/times", { id: 1, removed: true }, { password: PASSWORD });
  assert.deepEqual((await ask("GET", "/leaders")).body.times, []);
});

test("nobody can go on guessing the password", async () => {
  const ask = start();
  for (let i = 0; i < 10; i++) assert.equal((await ask("POST", "/admin", {}, { password: `${i}` })).status, 401);
  assert.equal((await ask("POST", "/admin", {}, { password: PASSWORD })).status, 429);
  assert.equal((await ask("POST", "/admin", {}, { password: PASSWORD, from: "3.3.3.3" })).status, 200);
});

test("a download counts once a day for each person", async () => {
  const ask = start();
  const load = async (map: unknown, from?: string) => (await ask("POST", "/downloads", { map }, { from })).body.counted;
  assert.deepEqual([await load(MAP), await load(MAP), await load(MAP, "2.2.2.2"), await load("#404")], [true, false, true, true]);
  assert.deepEqual((await ask("GET", "/summary")).body.downloads, { [MAP]: 2, "#404": 1 });
  for (const map of [null, "", "x", "#", { a: 1 }, "' OR 1=1"]) assert.equal((await ask("POST", "/downloads", { map })).status, 400);
  for (let i = 0; i < 310; i++) await load(`#${i}`, "4.4.4.4");
  assert.equal(await load("#9999", "4.4.4.4"), false);
});

test("no times get in while the key isn't set", async () => {
  const env = { DB: openDatabase(), ADMIN_PASSWORD: PASSWORD } as Parameters<typeof server.fetch>[1];
  assert.equal((await server.fetch(new Request("http://x/times", { method: "POST", body: JSON.stringify({ files: [] }) }), env)).status, 503);
});

test("anything else is turned away", async () => {
  const ask = start();
  assert.equal((await ask("GET", "/nothing")).status, 404);
  assert.equal((await ask("GET", "/times?map=x")).status, 400);
  assert.equal((await ask("OPTIONS", "/times")).status, 204);
});
