# Snowball Showdown

A cozy 3D snowball fight for kids. Free, runs in the browser, works offline.

**Play:** https://sewmischief.com/snowball/

[Download Snowball](https://sewmischief.com/snowball/download.html) (`download.html`) shows how to put the game on an Android, an iPhone, or an iPad. Icons made from it open the game (`tests/download.mjs`).

The game used to live at `/Snowball/`. Old links and Home Screen icons still work: the sewmischief.com site forwards them, and `tests/moved.mjs` checks that they do.

On iPad or iPhone, open the link in Safari, tap Share, then "Add to Home Screen" to play it like an app.

When a newer version is out, the gear on the main menu and the pause screen turns red and says **Update**. Tap it, then tap **Update Snowball**. You can also check any time: tap the gear, **Game**, then **Refresh/update**. Settings and Story progress stay.

## What's new (free winter update)

- Fluffier snow everywhere: big soft flakes, glittering ground and snowdrifts.
- Golden snowballs (your next hit counts triple) and hot cocoa (a few speedy seconds) pop up during matches.
- Every fort has a snowball stack: walk up to it to refill. Fort snow slowly piles back up too.
- Stand still for a few seconds and your dwarf flops into a snow angel.
- Picture emotes (the 😊 button, or keys 1 to 6).
- A sticker book with stickers to collect (📒 on the home screen).
- Evening rounds with twinkly string lights, and Christmas lights on every house (🌙 on the Pick a game card).

## Your team color

Tap **My gnome**, then pick red, blue, yellow, orange, pink, purple, or green. Hats, flags, forts, and the words on the screen follow your pick, and the other teams wear colors that are easy to tell apart from yours. In Play together, if two teams pick the same color, the host's pick counts first.

## Boy or girl

Tap **My gnome**, then Boy or Girl under the picture. Girls pick a hairdo (braids, puffs, long, or curly) and a hair color where boys pick a beard. Friends in Play together see it too.

## Play together

Up to 4 people on iPads, iPhones, and computers. One person taps **Play together**, then **Start a game**, and the others tap the same 4 pictures (or open the link). The host lets each person in. It needs the internet to connect; playing alone still works offline.

Type a nickname at the top of the Play together card if you like (up to 12 letters). Friends see it over your gnome, in the list of players, and next to your hits at the end. Without one, you are just your animal.

On a computer: W A S D to run, mouse to aim, hold click to throw, right-click or E to scoop, Space to jump, C to duck, B to build in Castle siege, 1 to 6 for emotes, and P or Esc to pause.

On a touch screen, flick the stick up to jump and down to duck. The Jump button is hidden until you turn it on in Cozy Controls, Buttons, Jump and duck. Scooping ducks you too, and no snowball can hit you until your hands are full (`tests/reload.mjs`).

Leaving the app pauses a game you play on your own. When a game ends, the winners cheer for a moment before the score card shows (`tests/polish.mjs`).

Throw works when a press starts near the edge of the button, and even if a phone never says that the thumb lifted (`tests/throw.mjs`).

Every bug found by playing whole games with real fingers has its own test in `tests/thumbs.mjs`. `tests/bench.mjs` holds the helpers for new ones: fingers by number, quick starts for every game, and time that only moves when the test says so.

The look is all made in code: no picture or model files. To keep phones fast, the ground is drawn last, houses far away use a plain shape, and gnome parts nobody can see are skipped. `tests/graphics.mjs` checks that, and how much every layout draws. A gnome who comes right up to the camera is not drawn, so nobody can cover the whole screen (`tests/close.mjs`). One who stands between you and the camera turns see-through until you show again, flag and all (`SHEER` says how much, `tests/seethru.mjs`).

The host's device runs the match. Devices find each other through free public relays with [Trystero](https://github.com/dmotz/trystero), then talk directly over an encrypted connection. If a Wi-Fi or router blocks direct links, `backup.js` passes the match, encrypted, through free public MQTT brokers (EMQX and HiveMQ, no account): a little slower, up to 10 updates a second.

## Games to play on your own

- **Cocoa Run** (the game opens on this one): two long streets side by side, with side streets and open yards between them. Go house to house, send the Blue gnomes home, and walk up to the porch, where Mom holds out a cocoa. Each cocoa is an extra life: out of hearts, you get up right where you are. With none left, you start again from your last house. A fluffy sheep dozes by the doghouse near the start: walk up and tap Pet (`tests/sheep.mjs`).
- **Levels:** a row of 10 snowballs on the Pick a game card, on the pause card to change it in the middle of a game, and on the end card for the next game. At level 1 nothing can hurt you. Every higher level brings more bad guys (`POP`), and they aim better. At level 10 even a strong computer player wins only about 1 game in 7. One pick for all normal games, kept on your device; Reset in Cozy Controls clears it. In Play together, the host's level counts. There, a team with a person on it stays the normal size and is as good as the host's team, and only the other teams get the extra bad guys (`ownTeam`, `NET.tm`, `tests/fair.mjs`). Practice has none. The code reads its numbers from `by(level 2, 4, 6, 8, 10)` and, for levels 8 to 10, from `HARD`. `tests/levels.mjs` checks them.
- **Best results:** every game keeps your best result at every level, on your device (`sbBest`). The end card shows it beside the level, and a tap on another level shows the best one there. If you change the level in the middle of a game, it counts for the lowest one. Mom mode and games with friends don't count. `tests/best.mjs` checks it, and that every end card fits every screen.
- **Levels in the family modes:** Mom and Dad mode have levels 1 to 5, Sister and Brother mode have all 10. Each one keeps its own (`FAM`), on the pause card and on the end card. Until a level is picked, Mom mode plays exactly like before there were levels.
- **From level 5 or 7 on, some games ask for more:** in Cocoa Run you can run out of cocoa and lose, and you can only carry 3, 2, 2, and 1 (levels 7, 8, 9, and 10). In Snowman, Mom comes after 44, 27, 24, and 21 seconds. In Bowling you need more points to win, and the top line says how many. The slingshot has fewer flings, only 1 for each castle at level 10.
- **Bad guys all around:** in Cocoa Run, Story, Castle siege, and Zombies they are all out from the first second (Cocoa Run keeps as many out as the level says, 20 to 40). The ones on the loose run around and throw, but leave the goal alone until it is their turn, and with that many around, everybody misses a lot, so you are hit about as often as before. `tests/crowd.mjs` checks it. Mom mode stays calm.
- **Easy start:** until you pick a level, every game opens at level 2 and climbs to level 4 in small steps as you do well (hits, houses, and wins). Each game remembers how far you are, on your device.
- **Mom mode:** Cocoa Run made easy, from its own button on the first screen. Same joystick and buttons, but it aims by itself (close throws always hit, middle ones miss 1 in 5, and far ones 2 in 5), snow refills by itself, and the view turns with you. Blue gnomes and friends are spread out, and have snowball fights in their own area, scooping, throwing, and running from cover to cover, and nearly always miss, so you walk at your own pace and meet them one at a time. The arrow shows the way to the next gnome (blue), and then to the cocoa (orange).
- **Dad mode:** Cocoa Run with massive snowballs, from its own button on the first screen. You carry one at a time over your head. It knocks down everybody in its way, lands, rolls on, and bursts. Bigger crowds wait at the houses.
- **Sister mode:** a trampoline park that climbs into the sky, from its own button on the first screen. More than 150 trampolines on five floors, each one higher up and in its own color. You bounce by yourself, and an orange ring shows the next trampoline.
  - At level 1 a short push takes you all the way over to it. A push that comes too late counts for the next bounce, and nothing can hurt you.
  - From level 2 on you steer the whole hop: push toward the next trampoline, and let go when its ring turns yellow. Let go too early, or hold on too long, and you miss it. Blue gnomes are above and below you, too: some ride on clouds, and some run along on the snow, where red trampolines shoot them up to you. They throw a lot and miss a lot, but a hit knocks you off.
  - Every level makes the trampolines smaller, and brings more gnomes who hit you more often. From level 8 on the orange ring only shows the next cocoa, not the next trampoline. The yellow one is still there.
  - Miss a trampoline or get knocked off, and you drop into the soft snow, where a red trampoline shoots you back up. Up to level 7, run or slide toward a red one, and it pulls you in. From level 8 on, nothing pulls you, and the ones further up than you have been are gray and do nothing yet, so nobody runs around the climb. You can't lose. Your snowballs freeze gnomes solid, or you land on them.
  - Each floor has three cocoas: one on each side, and one on its gold trampoline. They are extra: run past one, and the ring still leads ahead, never back. The gold one at the very top ends the game, and the game keeps your best climb. High up, some trampolines ride on clouds that drift.
  - The numbers are in `HP`, and `tests/hop.mjs` plays it.
- **Brother mode:** Cocoa Run with copycats, from its own button on the first screen. Four gnomes who look just like you copy everything you do: throw, jump, duck, scoop, wave, and fall over. Every throw is a whole row of snowballs.
- **Test levels:** six wild ones to try, behind their own tile in Pick a game. The Yeti stole the cocoa, a fight inside a snow globe, a marshmallow fight on the kitchen table, a gnome slingshot, rolling up the town with one snowball, and snowballs on the moon. Solo only. The computer plays them all in `tests/lab.mjs`.
- **Bowling:** roll a snowball down Sled Hill, steer it through the blue fluff so it grows, and bowl over the snowmen.
- **Zombies:** silly zombie snowmen want your cookies. Stack snow to steer them between the houses and cars, and splat them. With no way around, they burst through. If you close yourself in, push against a stack for a moment to hop over it.
- **Snowman:** roll three snowballs until they are big enough, stack them, and dress the snowman up. Mom has a wish, and she picks the winner.
- **Castle siege (in Story):** a snow castle on each side of a valley, and only 2 lives each. You start with 5 friends, and more join until your team is 20, too. Fill the gaps in your wall, cross the valley, build a stairway at their wall, and hold the ring at their flag. When your gnome is hit, you can switch to another one.

Block Party Blizzard (the old `/blizzard/` page) is retired; its best features live here now.

The live game adds 1 to anonymous daily totals: devices that opened it, devices that played, and which modes. No names, no IDs, no cookies. See `counter/README.md` (`tests/plays.mjs`).

Uses [three.js](https://threejs.org) (MIT), [camera-controls](https://github.com/yomotsu/camera-controls) (MIT, see `camera-controls-LICENSE`), and [Trystero](https://github.com/dmotz/trystero) (MIT, bundled as `link.js`, see `trystero-LICENSE`).
