import { useEffect, useState } from "react";
import { MapBrowser } from "./components/MapBrowser.tsx";
import { SiteHeader } from "./components/SiteHeader.tsx";
import { type Catalog, loadCatalog } from "./data/catalog.ts";

export function App() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [failed, setFailed] = useState(false);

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
        {catalog && <MapBrowser catalog={catalog} />}
        {failed && <p className="message">The list of maps didn't load. Try reloading the page.</p>}
      </main>
      <footer className="wide">
        Put the maps in <b>Documents\Warcraft III\Maps</b> and they show up when you create a game. Zips need unpacking first.
      </footer>
    </>
  );
}
