import { createReadStream, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { parseCatalog } from "./src/data/catalog.ts";

/** Stops a build when public/maps.json isn't what the site expects. */
const checkMaps = (): Plugin => ({
  name: "check-maps",
  apply: "build",
  buildStart() {
    parseCatalog(JSON.parse(readFileSync(join(import.meta.dirname, "public/maps.json"), "utf8")));
  },
});

/** While developing, downloads come from the maps and zips folders of this project instead of GitHub. */
const localDownloads = (): Plugin => ({
  name: "local-downloads",
  configureServer(server) {
    server.middlewares.use("/local", (request, response) => {
      const [folder, file] = (request.url ?? "").split("/").slice(1).map(decodeURIComponent);
      try {
        if ((folder !== "maps" && folder !== "zips") || !file) throw new Error("not a download");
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
  plugins: [react(), checkMaps(), localDownloads()],
});
