import type { Pack } from "../data/catalog.ts";
import { OlderBatches } from "./OlderBatches.tsx";
import { PackLinks } from "./PackLinks.tsx";

interface Props {
  /** The same choice of maps from each batch. */
  packs: Pack[];
  /** What the button of the newest says. */
  label: (pack: Pack, part: number | null, hasOlder: boolean) => string;
}

/** A button for the newest batch, and a menu for those before it. */
export function BatchLinks({ packs, label }: Props) {
  const [newest, ...older] = [...packs].sort((a, b) => b.batch - a.batch);
  if (!newest) return null;

  return (
    <>
      <PackLinks pack={newest} label={(part) => label(newest, part, older.length > 0)} />
      {older.length > 0 && <OlderBatches packs={older} />}
    </>
  );
}
