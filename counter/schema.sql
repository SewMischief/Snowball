-- One row per day, kind, and name. Nothing else is ever stored.
CREATE TABLE IF NOT EXISTS plays(
  day TEXT NOT NULL,      -- Pacific time, like 2027-01-01
  kind TEXT NOT NULL,     -- open = devices that opened the game, player = devices that played, game = games started
  name TEXT NOT NULL,     -- open and player: iphone, ipad, android, computer. game: run, mom, fight...
  n INTEGER NOT NULL,
  PRIMARY KEY(day,kind,name)) WITHOUT ROWID;
