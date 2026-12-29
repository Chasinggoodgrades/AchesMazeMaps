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

## Working on the site

```
cd site
npm install
npm run dev
```

Downloads then come from `maps` and `zips` on your computer. `npm run build` checks the types and the list of maps, and builds the site.

Every push to `main` builds and publishes it. For that, choose **GitHub Actions** once under Settings > Pages.

## Adding maps

1. Drag maps, or folders with maps in them, onto `add-maps.cmd`. It copies them to `maps`, makes the zips and updates the list.
2. Run `upload.cmd` to send the maps and zips to GitHub.
3. Commit and push, so the site shows them.

To take a map off the site, delete it from `maps` and run `add-maps.cmd` by itself.

Each map needs a `.json` with what is in it and a `.png` of it, by the same name. They can be beside the map, or in a folder whose path is in `info-folder.txt`.

It needs the [.NET 10 SDK](https://dotnet.microsoft.com/download) and [Node.js](https://nodejs.org) 24, and the [GitHub CLI](https://cli.github.com) for uploading.
