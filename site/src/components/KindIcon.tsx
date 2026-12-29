import { IconArrowsShuffle, IconIceSkating, IconRoute } from "@tabler/icons-react";
import type { GameMap } from "../data/catalog.ts";

const ICONS = { Maze: IconRoute, Mix: IconArrowsShuffle, Slide: IconIceSkating };

export function KindIcon({ kind }: { kind: GameMap["kind"] }) {
  const Icon = ICONS[kind];
  return <Icon size={18} aria-hidden />;
}
