import { IconChevronDown } from "@tabler/icons-react";
import { useEffect, useRef } from "react";
import type { Pack } from "../data/catalog.ts";
import { formatCount, formatSize, zipLink } from "../data/downloads.ts";
import styles from "./OlderBatches.module.css";

/** A menu with a download for each of these, newest first. */
export function OlderBatches({ packs }: { packs: Pack[] }) {
  const menu = useRef<HTMLDetailsElement>(null);

  // A click elsewhere and Esc close it, as with any menu.
  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (menu.current?.open && !menu.current.contains(e.target as Node)) menu.current.open = false;
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !menu.current?.open) return;
      menu.current.open = false;
      menu.current.querySelector("summary")?.focus();
    };
    addEventListener("click", click);
    addEventListener("keydown", key);
    return () => {
      removeEventListener("click", click);
      removeEventListener("keydown", key);
    };
  }, []);

  return (
    <details ref={menu} className={styles.older}>
      <summary>
        Older <IconChevronDown size={18} aria-hidden />
      </summary>
      <div className={styles.menu}>
        {packs.flatMap((pack) =>
          pack.files.map(({ file, size }, i) => (
            <a key={file} href={zipLink(pack.release, file)} download>
              <b>
                Batch {pack.batch}
                {pack.files.length > 1 && `, part ${i + 1}`}
              </b>
              <span className="soft">
                {pack.files.length === 1 && `${formatCount(pack.count)}, `}
                {formatSize(size)}
              </span>
            </a>
          )),
        )}
      </div>
    </details>
  );
}
