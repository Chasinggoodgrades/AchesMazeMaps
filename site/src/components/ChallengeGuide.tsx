import type { GameMap } from "../data/catalog.ts";
import { GUIDE, shareOf } from "../data/challenges.ts";
import styles from "./ChallengeGuide.module.css";
import { ChallengeIcon } from "./ChallengeIcon.tsx";

/** From which share of the maps on, in percent, and its colour. */
const THRESHOLDS = [
  { from: 75, colour: "var(--ember)" },
  { from: 50, colour: "var(--violet)" },
  { from: 1, colour: "var(--ice)" },
  { from: 0, colour: "var(--soft)" },
];

function Share({ percent }: { percent: number }) {
  const colour = THRESHOLDS.find(({ from }) => percent >= from)?.colour;
  return (
    <div className={styles.share} style={{ color: colour }}>
      <div className={styles.bar}>
        <div style={{ width: `${percent}%` }} />
      </div>
      <b>{percent}%</b> of maps
    </div>
  );
}

/** Those that the most maps have first. The ones that are level stay in order of name. */
const byShare = <T extends { what: string }>(challenges: T[], maps: GameMap[]) =>
  challenges.map((challenge) => ({ ...challenge, percent: shareOf(challenge.what, maps) })).sort((a, b) => b.percent - a.percent);

/** What every symbol means, what each challenge does and how many maps have it. */
export function ChallengeGuide({ maps }: { maps: GameMap[] }) {
  return GUIDE.map(({ title, challenges }) => (
    <section key={title} className={styles.group}>
      <h2>{title}</h2>
      <ul>
        {byShare(challenges, maps).map(({ what, name, about, percent }) => (
          <li key={what}>
            <ChallengeIcon what={what} size={46} />
            <div>
              <b className={styles.name}>{name}</b>
              <span className="soft">{about}</span>
              {maps.length > 0 && <Share percent={percent} />}
            </div>
          </li>
        ))}
      </ul>
    </section>
  ));
}
