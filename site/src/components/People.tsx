import styles from "./People.module.css";

const COLORS = ["#ff8072", "#86c8ff", "#7be0d6", "#c9a2ff", "#f5b36b", "#f07fc4", "#b9c3d9", "#6f9dff", "#ff9db0", "#9fd4e8"];

/** The same for a name wherever it is, also where the admin sees the number behind it. */
function colorOf(name: string) {
  let sum = 0;
  for (const letter of name.split("#")[0]!) sum = (sum * 31 + letter.codePointAt(0)!) % 9973;
  return COLORS[sum % COLORS.length];
}

/** A circle with the first letter of a name. */
export function Badge({ name, size = 28 }: { name: string; size?: number }) {
  return (
    <span className={styles.badge} style={{ width: size, height: size, fontSize: size * 0.54, background: colorOf(name) }} aria-hidden>
      {[...name][0]?.toUpperCase()}
    </span>
  );
}

/** Everyone, each with their name. */
export function People({ names, size }: { names: string[]; size?: number }) {
  return (
    <span className={styles.people}>
      {names.map((name, i) => (
        <span key={i}>
          <Badge name={name} size={size} />
          {name}
        </span>
      ))}
    </span>
  );
}

/** Everyone where there is little room. Whoever is alone still has their name there. */
export function Circles({ names, size }: { names: string[]; size?: number }) {
  if (names.length === 1) return <People names={names} size={size} />;
  return (
    <span className={styles.circles} title={names.join(", ")} role="img" aria-label={names.join(", ")}>
      {names.map((name, i) => (
        <Badge key={i} name={name} size={size} />
      ))}
    </span>
  );
}
