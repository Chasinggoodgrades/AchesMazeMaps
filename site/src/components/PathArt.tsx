import { useEffect, useRef } from "react";
import styles from "./PathArt.module.css";
import { startPath } from "./drawPath.ts";

/** The picture behind the title: an ice path with wisps on patrol and somebody running it. */
export function PathArt() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => startPath(canvas.current!), []);
  return <canvas ref={canvas} className={styles.art} aria-hidden="true" />;
}
