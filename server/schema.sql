-- The database behind the site. Running this again changes nothing that is there already.

-- How often each map was downloaded. A map goes by its maze code, or by #number if it has none.
CREATE TABLE IF NOT EXISTS downloads (
  map TEXT PRIMARY KEY,
  count INTEGER NOT NULL
) WITHOUT ROWID;

-- Who has downloaded what today, so that each counts once, and who typed a wrong password. Nobody can be told from "who". Older days are deleted.
CREATE TABLE IF NOT EXISTS visits (
  day TEXT NOT NULL,
  who TEXT NOT NULL,
  what TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (day, who, what)
) WITHOUT ROWID;

-- Each player's best time for a whole map: alone (solo), in a team (team) and in co-op (coop).
CREATE TABLE IF NOT EXISTS times (
  id INTEGER PRIMARY KEY,
  map TEXT NOT NULL,
  mode TEXT NOT NULL,
  player TEXT NOT NULL,
  tenths INTEGER NOT NULL, -- of a second
  core TEXT,               -- version of the map code that it was done with, if that is known
  day TEXT NOT NULL,       -- when it was uploaded
  removed INTEGER NOT NULL DEFAULT 0, -- taken off by the admin; stays, or the next upload would bring it back
  UNIQUE (map, mode, player)
);
CREATE INDEX IF NOT EXISTS times_by_map ON times (map, mode, removed, tenths);

-- The numbers on all cards at once, put together every few minutes and not for every visitor.
CREATE TABLE IF NOT EXISTS summary (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  made INTEGER NOT NULL, -- in milliseconds since 1970; 0 when it has to be made anew
  body TEXT NOT NULL
);
