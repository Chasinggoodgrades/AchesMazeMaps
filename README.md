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
| `Tool` | The tool that adds, zips and uploads maps (C#) |
| `maps`, `zips` | The files players download. They go to GitHub releases, not into the repo |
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

## Releasing maps

New maps from the generator land in `maps` by themselves. Delete the ones you don't want.

1. Run `add-maps.cmd` to make the zips and the list, and look at the site with `npm run dev`.
2. Run `upload.cmd`. All maps that aren't out yet become the next batch, with zips of its own.
3. Commit and push, so the site shows them.

A batch is closed once it is uploaded, so its zips stay the same and new maps go into the next one. A map that is deleted from `maps` goes off the site too.

Maps from elsewhere can be dragged onto `add-maps.cmd`. They need a `.json` with what is in the map and a `.png` of it beside them, by the same name.

It needs the [.NET 10 SDK](https://dotnet.microsoft.com/download) and [Node.js](https://nodejs.org) 24, and the [GitHub CLI](https://cli.github.com) for uploading.
