import { useEffect, useState } from "react";
import { ChallengeGuide } from "./components/ChallengeGuide.tsx";
import { AdminSignIn } from "./components/AdminSignIn.tsx";
import { ErrorCard } from "./components/ErrorCard.tsx";
import { Leaderboards } from "./components/Leaderboards.tsx";
import { MapBrowser } from "./components/MapBrowser.tsx";
import { SiteHeader } from "./components/SiteHeader.tsx";
import { UploadTimes } from "./components/UploadTimes.tsx";
import { type Catalog, loadCatalog } from "./data/catalog.ts";
import { HAS_SERVER, loadSummary, NO_SUMMARY } from "./data/server.ts";

const TABS = [
  { hash: "#maps", name: "Maps" },
  { hash: "#challenges", name: "Challenges" },
  ...(HAS_SERVER
    ? [
        { hash: "#leaders", name: "Leaderboards" },
        { hash: "#times", name: "Upload times" },
      ]
    : []),
];

export function App() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [failed, setFailed] = useState(false);
  const [hash, setHash] = useState(location.hash);
  const [summary, setSummary] = useState(NO_SUMMARY);
  // Not among the tabs, as only one person has any use for it.
  const isAdmin = HAS_SERVER && hash === "#admin";
  const tab = TABS.find((tab) => tab.hash === hash)?.hash ?? "#maps";
  const isMaps = !isAdmin && tab === "#maps";

  const refresh = () => {
    // Without the server there still are the maps.
    if (HAS_SERVER) loadSummary().then(setSummary, console.error);
  };
  useEffect(refresh, []);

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
          {TABS.map(({ hash, name }) => (
            <a key={hash} href={hash} aria-current={!isAdmin && hash === tab ? "page" : undefined}>
              {name}
            </a>
          ))}
        </nav>
        {!isAdmin && tab === "#challenges" && <ChallengeGuide maps={catalog?.maps ?? []} />}
        {!isAdmin && tab === "#leaders" && catalog && <Leaderboards maps={catalog.maps} />}
        {!isAdmin && tab === "#times" && catalog && <UploadTimes maps={catalog.maps} onAdded={refresh} />}
        {isAdmin && <AdminSignIn />}
        {/* Stays there behind the other tabs, to keep its filters. */}
        <div hidden={!isMaps}>{catalog && <MapBrowser catalog={catalog} linked={Number(/^#map-(\d+)$/.exec(hash)?.[1] ?? 0)} summary={summary} />}</div>
        {failed && isMaps && <ErrorCard title="The maps didn't load">Try reloading the page.</ErrorCard>}
      </main>
      <footer className="wide">
        Put the maps in <b>Documents\Warcraft III\Maps</b> and they show up when you create a game. Zips need unpacking first.
      </footer>
    </>
  );
}
