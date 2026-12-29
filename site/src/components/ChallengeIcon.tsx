import {
  IconArrowBounce, IconArrowsHorizontal, IconBolt, IconChevronsRight, IconGridDots, IconRotate, IconShoe, IconUsers,
  IconArrowsExchange, IconArrowsMove, IconArrowsRight, IconArrowsShuffle, IconBeach, IconBomb, IconBuildingCastle, IconCampfire, IconCandle, IconCircle,
  IconCircleDashed, IconCircles, IconEye, IconFence, IconFishHook, IconFlame, IconFlipHorizontal, IconFlower, IconHorseToy, IconHourglass, IconIceSkating,
  IconKey, IconMeat, IconMeteor, IconMoon, IconRipple, IconRoute, IconRun, IconShip, IconSnowflake, IconSwords, IconToggleLeft, IconWall, IconWaveSine,
  IconWindmill, IconZzz, type TablerIcon,
} from "@tabler/icons-react";

/** Fire and force, ice and moving along, magic and the dark. */
type Tone = "ember" | "ice" | "violet";

/** By the generator's name for the challenge. */
const ICONS: Record<string, [TablerIcon, Tone]> = {
  Blocker: [IconMeteor, "ember"],
  Torchlit: [IconCandle, "ember"],
  Night: [IconMoon, "violet"],
  Shadows: [IconEye, "violet"],
  FireWall: [IconFlame, "ember"],
  FrostNova: [IconSnowflake, "ice"],
  Dragon: [IconZzz, "ember"],
  Butchers: [IconMeat, "ember"],
  Relay: [IconRoute, "violet"],
  PortalIslands: [IconBeach, "violet"],
  PortalShuffle: [IconArrowsShuffle, "violet"],
  DriftingPortal: [IconArrowsMove, "violet"],
  SwapRings: [IconArrowsExchange, "violet"],
  Hook: [IconFishHook, "ice"],
  Mirror: [IconFlipHorizontal, "violet"],
  Boulder: [IconCircle, "ember"],
  Conveyor: [IconArrowsRight, "ice"],
  Stampede: [IconHorseToy, "ember"],
  Chase: [IconRun, "ember"],
  Siege: [IconBuildingCastle, "ember"],
  SafeRing: [IconCircleDashed, "violet"],
  IceCharge: [IconIceSkating, "ice"],
  Ambush: [IconSwords, "ember"],
  Door: [IconKey, "ice"],
  Bonfire: [IconCampfire, "ember"],
  Shockwave: [IconRipple, "ember"],
  Mortar: [IconBomb, "ember"],
  Snake: [IconWaveSine, "violet"],
  Gate: [IconFence, "ice"],
  HoldGate: [IconHourglass, "ice"],
  SwitchBridge: [IconToggleLeft, "ice"],
  Ferry: [IconShip, "ice"],
  ArenaWall: [IconWall, "violet"],
  RotatingWall: [IconWindmill, "violet"],
  Whirl: [IconCircles, "violet"],
  Flower: [IconFlower, "violet"],
  Blinker: [IconBolt, "ember"],
  Charger: [IconChevronsRight, "ember"],
  Darter: [IconArrowsHorizontal, "ember"],
  Hopper: [IconArrowBounce, "ember"],
  FastPatrol: [IconShoe, "ember"],
  March: [IconUsers, "ember"],
  Escort: [IconRotate, "violet"],
  SweepingWall: [IconGridDots, "violet"],
};

export function ChallengeIcon({ what, size = 21 }: { what: string; size?: number }) {
  const [Icon, tone] = ICONS[what] ?? [IconSwords, "ember"];
  return <Icon size={size} style={{ color: `var(--${tone})` }} aria-hidden />;
}
