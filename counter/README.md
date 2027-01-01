# Play counter

Counts how much the live game gets played. Free, anonymous, and the game never waits for it.

- **What it keeps:** daily totals, by Pacific day, and nothing else. `open` = devices that opened the game, `player` = devices that played, `game` = games started. The first two are split by iPhone, iPad, Android, and computer, and the last by mode.
- **What it never keeps:** names, addresses, cookies, IDs, or browser names. The device remembers only the last day it was counted (`sbDay`), so each one counts once a day. Two people on one iPad count as one.
- **What doesn't count:** games with no internet, tests, and any copy of the game that isn't on sewmischief.com. A game with friends counts once, from the host's device.
- **Where it runs:** `worker.js` is a Cloudflare Worker named `snowball-plays`, and the totals are in a D1 database named `snowball-usage` (`schema.sql`), bound as `DB`. Worker logs stay off. On the free plan, going past a limit stops the counting; it never costs money.
- **Game side:** `countPlay` in `index.html`. A new mode must also be added to `GAMES` in `worker.js`, or it is not counted.
- **Test:** `node tests/plays.mjs`

One day's totals: `SELECT kind,name,n FROM plays WHERE day='2027-01-01' ORDER BY kind,n DESC`
