# Snowball Showdown 2: Block Party Blizzard (Rust core)

Step 0 of the sequel: the game written in Rust with [Bevy](https://bevy.org) 0.20,
compiled to WebAssembly and served by GitHub Pages at `/Snowball/blizzard/`.
The original game at `/Snowball/` is untouched.

- `src/world.rs` Backyards: four snowy yards, forts, giant pines, snowmen, trampoline,
  houses with wreaths, icicles and string lights, lamp posts.
- `src/look.rs` the Feature Film look (low golden sun that sinks during the match, cool
  blue shade) and Twilight Lights (dusk sky, glowing windows, warm lamp light).
- `src/kid.rs` the kids: puffer jacket in team color, beanie, glossy eyes; walk, throw,
  scoop and squash-and-stretch tumble animation.
- `src/play.rs` the match: move, scoop, tap or hold to throw, smart aim, computer kids,
  hits, tumbles, streaks, 2 minute rounds, four teams.
- `src/lib.rs` the small bridge to the web page (`set_input`, `start_match`,
  `set_quality`, `hud`). The page (`../blizzard/index.html`) draws the touch controls,
  score bar and sounds. Linking phones will plug in through the same bridge.

Build: `./build-web.sh`. Everything used is free and open source (MIT/Apache).
