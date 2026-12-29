import type { Pack } from "../data/catalog.ts";
import { zipLink } from "../data/downloads.ts";

interface Props {
  pack: Pack;
  release: string;
  /** What a button says; it gets the number of the part if there are several. */
  label: (part: number | null) => string;
}

export function PackLinks({ pack, release, label }: Props) {
  return pack.files.map(({ file }, i) => (
    <a key={file} className="download" href={zipLink(release, file)} download>
      {label(pack.files.length > 1 ? i + 1 : null)}
    </a>
  ));
}
