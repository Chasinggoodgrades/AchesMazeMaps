import type { Catalog } from "../data/catalog.ts";
import { formatCount, formatSize, PLURAL, sizeOf } from "../data/downloads.ts";
import { PackLinks } from "./PackLinks.tsx";
import { PathArt } from "./PathArt.tsx";
import styles from "./SiteHeader.module.css";

export function SiteHeader({ catalog }: { catalog: Catalog | null }) {
  const packs = catalog?.packs.filter((pack) => pack.difficulty === null) ?? [];
  return (
    <header className={styles.header}>
      <PathArt />
      <div className={`wide ${styles.content}`}>
        <h1>Aches Maze Maps</h1>
        <p>Maze and slide maps for Warcraft III. Take one, or take them all.</p>
        <div className={styles.packs}>
          {catalog &&
            packs.map((pack) => (
              <section key={pack.kind ?? "all"} className={styles.pack}>
                <h2>{pack.kind ? `All ${PLURAL[pack.kind]}` : "Everything"}</h2>
                <span className="soft">
                  {formatCount(pack.count)}, {formatSize(sizeOf(pack))}
                </span>
                <div className={styles.links}>
                  <PackLinks pack={pack} release={catalog.zipRelease} label={(part) => (part ? `Part ${part}` : "Download")} />
                </div>
              </section>
            ))}
        </div>
      </div>
    </header>
  );
}
