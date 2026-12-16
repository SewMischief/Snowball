//! Snowball Showdown 2: Block Party Blizzard.
//!
//! Step 0 of the sequel: the Rust core. A Bevy game compiled to WebAssembly.
//! The web page around it (index.html) only draws the touch buttons and the
//! score bar, and passes thumb input in through the small functions below.

use std::sync::Mutex;

use bevy::prelude::*;
use bevy::window::WindowResolution;
use wasm_bindgen::prelude::*;

mod kid;
mod look;
mod play;
mod world;

// ---------------------------------------------------------------------------
// The bridge to the web page. JavaScript calls these; the game reads them once
// a frame. Kept tiny on purpose so linking phones can plug in the same way.
// ---------------------------------------------------------------------------

#[derive(Clone, Copy, Default)]
pub struct Thumbs {
    /// Move stick, -1..1 on each axis (x right, y forward).
    pub mx: f32,
    pub my: f32,
    /// Camera turn accumulated since the last frame, in radians.
    pub look: f32,
    pub throw_held: bool,
    pub scoop: bool,
    pub jump: bool,
}

struct Bridge {
    thumbs: Thumbs,
    start: Option<u32>,
    quality: Option<u32>,
    hud: String,
}

static BRIDGE: Mutex<Bridge> = Mutex::new(Bridge {
    thumbs: Thumbs { mx: 0.0, my: 0.0, look: 0.0, throw_held: false, scoop: false, jump: false },
    start: None,
    quality: None,
    hud: String::new(),
});

fn bridge() -> std::sync::MutexGuard<'static, Bridge> {
    BRIDGE.lock().unwrap_or_else(|e| e.into_inner())
}

/// Thumb input from the page. `look` adds up until the game reads it.
#[wasm_bindgen]
pub fn set_input(mx: f32, my: f32, look: f32, throw_held: bool, scoop: bool, jump: bool) {
    let mut b = bridge();
    b.thumbs.mx = mx.clamp(-1.0, 1.0);
    b.thumbs.my = my.clamp(-1.0, 1.0);
    b.thumbs.look += look;
    b.thumbs.throw_held = throw_held;
    b.thumbs.scoop |= scoop;
    b.thumbs.jump |= jump;
}

/// Start a match. 0 = Snow Day (Feature Film look), 1 = Twilight Lights.
#[wasm_bindgen]
pub fn start_match(mode: u32) {
    bridge().start = Some(mode);
}

/// 0 = light (older phones), 1 = full.
#[wasm_bindgen]
pub fn set_quality(level: u32) {
    bridge().quality = Some(level);
}

/// The score bar and sounds, as a small JSON string the page reads each frame.
#[wasm_bindgen]
pub fn hud() -> String {
    bridge().hud.clone()
}

pub(crate) fn take_thumbs() -> Thumbs {
    let mut b = bridge();
    let t = b.thumbs;
    b.thumbs.look = 0.0;
    b.thumbs.scoop = false;
    b.thumbs.jump = false;
    t
}

pub(crate) fn take_start() -> Option<u32> {
    bridge().start.take()
}

pub(crate) fn take_quality() -> Option<u32> {
    bridge().quality.take()
}

pub(crate) fn publish_hud(s: String) {
    bridge().hud = s;
}

// ---------------------------------------------------------------------------

#[wasm_bindgen(start)]
pub fn start() {
    run();
}

pub fn run() {
    App::new()
        .add_plugins(DefaultPlugins.set(WindowPlugin {
            primary_window: Some(Window {
                title: "Snowball Showdown 2: Block Party Blizzard".into(),
                canvas: Some("#bevy".into()),
                fit_canvas_to_parent: true,
                prevent_default_event_handling: false,
                resolution: WindowResolution::new(1280, 720),
                ..default()
            }),
            ..default()
        }))
        .add_plugins((look::LookPlugin, world::WorldPlugin, kid::KidPlugin, play::PlayPlugin))
        .run();
}
