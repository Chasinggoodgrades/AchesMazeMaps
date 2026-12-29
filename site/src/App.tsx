import { useEffect, useState } from "react";
import { ChallengeGuide } from "./components/ChallengeGuide.tsx";
import { MapBrowser } from "./components/MapBrowser.tsx";
import { SiteHeader } from "./components/SiteHeader.tsx";
import { type Catalog, loadCatalog } from "./data/catalog.ts";

const TABS = [
  { hash: "#maps", name: "Maps" },
  { hash: "#challenges", name: "Challenges" },
];

export function App() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [failed, setFailed] = useState(false);
  const [hash, setHash] = useState(location.hash);
  const isGuide = hash === "#challenges";

  // A tab is a link, so that it can be shared and the back button works.
  useEffect(() => {
    const follow = () => setHash(location.hash);
    addEventListener("hashchange", follow);
    return () => removeEventListener("hashchange", follow);
  }, []);

  useEffect(() => {
    loadCatalog().then(setCatalog, (error: unknown) => {
      console.error(error);
      setFailed(true);
    });
  }, []);

  return (
    <>
      <SiteHeader catalog={catalog} />
      <main className="wide">
        <nav className="tabs">
          {TABS.map((tab) => (
            <a key={tab.hash} href={tab.hash} aria-current={(tab.hash === "#challenges") === isGuide ? "page" : undefined}>
              {tab.name}
            </a>
          ))}
        </nav>
        {isGuide && <ChallengeGuide maps={catalog?.maps ?? []} />}
        {/* Stays there behind the other tab, to keep its filters. */}
        <div hidden={isGuide}>{catalog && <MapBrowser catalog={catalog} />}</div>
        {failed && !isGuide && <p className="message">The list of maps didn't load. Try reloading the page.</p>}
      </main>
      <footer className="wide">
        Put the maps in <b>Documents\Warcraft III\Maps</b> and they show up when you create a game. Zips need unpacking first.
      </footer>
    </>
  );
}
