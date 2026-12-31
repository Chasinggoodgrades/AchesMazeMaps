import { IconX } from "@tabler/icons-react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import type { GameMap } from "../data/catalog.ts";
import { largeLink, picture } from "../data/downloads.ts";
import styles from "./PictureViewer.module.css";

/** A map's minimap as large as fits. A click anywhere closes it, and so does Esc. */
export function PictureViewer({ map, onClose }: { map: GameMap; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [shape, setShape] = useState(1);
  const [hasLarge, setHasLarge] = useState(map.large !== null);

  useEffect(() => {
    const { overflow } = document.documentElement.style;
    dialog.current?.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = overflow;
    };
  }, []);

  return (
    <dialog ref={dialog} className={styles.viewer} aria-label={`Minimap of ${map.title}`} onClose={onClose} onClick={() => dialog.current?.close()}>
      <div className={styles.head}>
        <h2>{map.title}</h2>
        <button type="button" aria-label="Close">
          <IconX size={22} aria-hidden />
        </button>
      </div>
      <div className={styles.frame} style={{ "--shape": shape } as CSSProperties}>
        {/* The small one is there at once, and stays until the other has loaded over it. */}
        <img src={picture(map.pic)} alt="" onLoad={(e) => setShape(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} />
        {map.large && hasLarge && <img src={largeLink(map.large)} alt={`Minimap of ${map.title}`} onError={() => setHasLarge(false)} />}
      </div>
    </dialog>
  );
}
