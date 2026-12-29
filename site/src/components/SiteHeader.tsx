import { type Catalog, KINDS, type Pack } from "../data/catalog.ts";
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
        <div className={styles.categories}>
          {[null, ...KINDS].map((kind) => (
            <Category key={kind} title={kind ? `All ${PLURAL[kind]}` : "Everything"} packs={packs.filter((pack) => pack.kind === kind)} />
          ))}
        </div>
      </div>
    </header>
  );
}

/** A category with a button for each batch, or just one while there is a single batch. */
function Category({ title, packs }: { title: string; packs: Pack[] }) {
  if (packs.length === 0) return null;

  const maps = packs.reduce((sum, { count }) => sum + count, 0);
  const size = packs.reduce((sum, pack) => sum + sizeOf(pack), 0);
  function label(pack: Pack, part: number | null) {
    if (packs.length === 1) return part ? `Part ${part}` : "Download";
    return part ? `Batch ${pack.batch}, part ${part}` : `Batch ${pack.batch}`;
  }

  return (
    <section className={styles.category}>
      <h2>{title}</h2>
      <span className="soft">
        {formatCount(maps)}, {formatSize(size)}
      </span>
      <div className={styles.links}>
        {packs.map((pack) => (
          <PackLinks key={pack.batch} pack={pack} label={(part) => label(pack, part)} />
        ))}
      </div>
    </section>
  );
}
