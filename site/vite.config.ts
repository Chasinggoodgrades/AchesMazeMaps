import { createReadStream, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { type GameMap, parseCatalog } from "./src/data/catalog.ts";

const readMaps = () => parseCatalog(JSON.parse(readFileSync(join(import.meta.dirname, "public/maps.json"), "utf8")));

/** Stops a build when public/maps.json isn't what the site expects. */
const checkMaps = (): Plugin => ({
  name: "check-maps",
  apply: "build",
  buildStart() {
    readMaps();
  },
});

/** Where the site is, for what has to have a whole address. GitHub sets the repo when it builds the site. */
const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? "").split("/");
const home = owner && repo ? `https://${owner.toLowerCase()}.github.io/${repo}/` : "/";

const escape = (words: string) => words.replace(/[&<>"]/g, (sign) => `&#${sign.charCodeAt(0)};`);

/** What Discord and others show of a page when its link is posted. */
const preview = (title: string, about: string, picture: string) =>
  `<meta property="og:site_name" content="Aches Maze Maps" /><meta property="og:title" content="${escape(title)}" />` +
  `<meta property="og:description" content="${escape(about)}" /><meta property="og:image" content="${home}${escape(picture)}" />` +
  `<meta name="twitter:card" content="summary_large_image" />`;

const aboutOf = (map: GameMap) =>
  [`${map.difficulty} ${map.kind.toLowerCase()}`, `${map.checkpoints} checkpoints`, map.tiles !== null && `${map.tiles} tiles apart`].filter(Boolean).join(", ");

/** A small page for each map, so that a link to it has its name and picture. It goes on to the map on the site. */
const mapPages = (): Plugin => ({
  name: "map-pages",
  apply: "build",
  generateBundle() {
    for (const map of readMaps().maps) {
      const site = `../../#map-${map.number}`;
      this.emitFile({
        type: "asset",
        fileName: `map/${map.number}/index.html`,
        source:
          `<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>${escape(map.title)} - Aches Maze Maps</title>` +
          `${preview(map.title, aboutOf(map), `pics/${encodeURIComponent(map.pic)}`)}<script>location.replace("${site}")</script></head>` +
          `<body><a href="${site}">${escape(map.title)}</a></body></html>\n`,
      });
    }
  },
});

/** While developing, downloads come from the maps and zips folders of this project instead of GitHub. */
const localDownloads = (): Plugin => ({
  name: "local-downloads",
  configureServer(server) {
    server.middlewares.use("/local", (request, response) => {
      const [folder, file] = (request.url ?? "").split("/").slice(1).map(decodeURIComponent);
      try {
        if ((folder !== "maps" && folder !== "zips" && folder !== "info") || !file) throw new Error("not a download");
        const root = join(import.meta.dirname, "..", folder);
        // Maps are in folders by kind and difficulty.
        const found = readdirSync(root, { recursive: true, encoding: "utf8" }).find((path) => basename(path) === file);
        if (!found) throw new Error("not there");
        const path = join(root, found);
        response.setHeader("Content-Length", statSync(path).size);
        response.setHeader("Content-Type", "application/octet-stream");
        createReadStream(path).pipe(response);
      } catch {
        response.statusCode = 404;
        response.end();
      }
    });
  },
});

export default defineConfig({
  // Relative, so the site works whatever the repo is called.
  base: "./",
  // "owner/name"; GitHub sets this when it builds the site.
  define: { "import.meta.env.VITE_REPO": JSON.stringify(process.env.GITHUB_REPOSITORY ?? "") },
  plugins: [react(), checkMaps(), mapPages(), localDownloads()],
});
