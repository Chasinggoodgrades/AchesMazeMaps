# Aches Maze Maps

Maze and slide maps for Warcraft III. Pick one on the site, or download a whole category at once.

Put the `.w3x` files in `Documents\Warcraft III\Maps` and they show up when you create a game.

## What is where

| | |
|---|---|
| `site` | The site: TypeScript and React, built with Vite |
| `site/src/data/challenges.ts` | What each challenge is called on the site |
| `site/src/theme.css` | The colours |
| `site/public` | The list of maps and their pictures, written by the tool |
| `server` | Downloads and best times: a script and a database that run at Cloudflare |
| `Tool` | The tool that adds, zips and uploads maps (C#) |
| `maps`, `zips` | The files players download. They go to GitHub releases, and so do the large pictures, not into the repo |
| `info` | What is in each map and its picture, saved by the generator |
| `batches.json` | Which maps came out together |

## Working on the site

```
cd site
npm install
npm run dev
```

Downloads then come from `maps` and `zips` on your computer. `npm run build` checks the types and the list of maps, and builds the site.

Every push to `main` builds and publishes it. For that, choose **GitHub Actions** once under Settings > Pages.

## Downloads and best times

GitHub only hands out files, so what players send goes to a small script at Cloudflare (`server/src`) with a database (`server/schema.sql`). A free account is enough. While `VITE_TIMES` in `site/.env` is empty, the site leaves all of it out.

Once, in the `server` folder:

1. `npx wrangler login`
2. `npx wrangler d1 create aches-maze-times`, and put the `database_id` that it prints into `wrangler.jsonc`. Say no when it offers to add it itself.
3. `npx wrangler d1 execute aches-maze-times --remote --file=schema.sql`
4. `npx wrangler deploy`, and put the address that it prints into `site/.env`.
5. `npx wrangler secret put SAVE_KEY`, which is what the map signs its save files with.
6. `npx wrangler secret put ADMIN_PASSWORD`, any long password.

The last two are kept at Cloudflare and must never be in this repo. After a change in `server/src`, only step 4 is needed.

To delete a time, open the site with `#admin` at the end of its address and sign in. The times of each map then have a button for it. A deleted time can be put back, and stays off when its player uploads again.

A win as a team or in co-op saves the same file for everyone who was there, in the `runs` folder of each. Any one of them can upload it, and the whole team goes up.

Times only count on maps that carry their maze code, which are those built since 2026-12-31. `npm test` checks the script, and `npm run local` runs it on this computer.

## Releasing maps

New maps from the generator land in `maps` by themselves. Delete the ones you don't want.

The generator's page **Maps on the site** has a button that does all three of these steps, and one to delete all maps here and on GitHub and start over at batch 1. It commits only the list of maps and their pictures. Changes to the site itself have to be committed and pushed before.

1. Run `add-maps.cmd` to make the zips and the list, and look at the site with `npm run dev`.
2. Run `upload.cmd`. All maps that aren't out yet become the next batch, with zips of its own.
3. Commit and push, so the site shows them.

A batch is closed once it is uploaded, so its zips stay the same and new maps go into the next one. A map that is deleted from `maps` goes off the site too.

A maze that is built again with a newer core takes the place of the older build. Every map has a page of its own to link to, `map/<number>/`, that shows its picture when it is posted. All of this is made by the tool and the build.

Maps from elsewhere can be dragged onto `add-maps.cmd`. They need a `.json` with what is in the map and a `.png` of it beside them, by the same name.

It needs the [.NET 10 SDK](https://dotnet.microsoft.com/download) and [Node.js](https://nodejs.org) 24, and the [GitHub CLI](https://cli.github.com) for uploading.
