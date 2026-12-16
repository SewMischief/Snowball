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
    pub duck: bool,
}

pub(crate) struct Bridge {
    thumbs: Thumbs,
    start: Option<u32>,
    quality: Option<u32>,
    rules: Option<Rules>,
    hud: String,
    pub(crate) net: NetBridge,
}

/// Linking phones. The host phone runs the whole match; guests send thumbs
/// and draw what the host sends back.
#[derive(Clone, Default)]
pub struct NetBridge {
    /// 0 = solo, 1 = host, 2 = guest.
    pub role: u32,
    /// Which team this phone plays (host is 0).
    pub my_slot: usize,
    /// How many phones are in the match (1..4).
    pub players: usize,
    /// Latest input from each guest: world move x, z, camera yaw, throw held, duck.
    pub remote: [[f32; 5]; 4],
    /// Scoop / jump taps from each guest, kept until the game reads them.
    pub remote_taps: [(bool, bool); 4],
    /// Host: the newest snapshot to send. Guest: the newest snapshot received.
    pub snap: Vec<f32>,
    pub snap_new: bool,
    /// Guest: this phone's input to send to the host.
    pub out: [f32; 7],
}

/// Match rules picked on the menu.
#[derive(Clone, Copy, Default, Resource)]
pub struct Rules {
    /// 0 Snowball Fight, 1 King of the Trampoline, 2 Capture the Flag.
    pub mode: u32,
    /// Computer kids: 0 Gentle, 1 Playful, 2 Wild.
    pub level: u32,
    /// Aim help: 0 All me, 1 A nudge, 2 Helper elf.
    pub aim: u32,
}

/// Match rules picked on the menu.
#[derive(Clone, Copy, Default, Resource)]
pub struct Rules {
    /// 0 Snowball Fight, 1 King of the Trampoline, 2 Capture the Flag.
    pub mode: u32,
    /// Computer kids: 0 Gentle, 1 Playful, 2 Wild.
    pub level: u32,
    /// Aim help: 0 All me, 1 A nudge, 2 Helper elf.
    pub aim: u32,
}

static BRIDGE: Mutex<Bridge> = Mutex::new(Bridge {
    thumbs: Thumbs { mx: 0.0, my: 0.0, look: 0.0, throw_held: false, scoop: false, jump: false, duck: false },
    rules: None,
    start: None,
    quality: None,
    hud: String::new(),
    net: NetBridge { role: 0, my_slot: 0, players: 1, remote: [[0.0; 5]; 4], remote_taps: [(false, false); 4], snap: Vec::new(), snap_new: false, out: [0.0; 7] },
});

fn bridge() -> std::sync::MutexGuard<'static, Bridge> {
    BRIDGE.lock().unwrap_or_else(|e| e.into_inner())
}

/// Thumb input from the page. `look` adds up until the game reads it.
#[wasm_bindgen]
pub fn set_input(mx: f32, my: f32, look: f32, throw_held: bool, scoop: bool, jump: bool, duck: bool) {
    let mut b = bridge();
    b.thumbs.mx = mx.clamp(-1.0, 1.0);
    b.thumbs.my = my.clamp(-1.0, 1.0);
    b.thumbs.look += look;
    b.thumbs.throw_held = throw_held;
    b.thumbs.scoop |= scoop;
    b.thumbs.jump |= jump;
    b.thumbs.duck = duck;
}

/// Rules for the next match (call before `start_match`).
#[wasm_bindgen]
pub fn set_rules(mode: u32, level: u32, aim: u32) {
    bridge().rules = Some(Rules { mode: mode.min(2), level: level.min(2), aim: aim.min(2) });
}

/// 0 solo, 1 host, 2 guest; `slot` = this phone's team; `players` = phones in the match.
#[wasm_bindgen]
pub fn set_role(role: u32, slot: u32, players: u32) {
    let mut b = bridge();
    b.net.role = role.min(2);
    b.net.my_slot = (slot as usize).min(3);
    b.net.players = (players as usize).clamp(1, 4);
}

/// Host: input that arrived from a guest phone (from `guest_input`).
#[wasm_bindgen]
pub fn set_remote_input(slot: u32, d: &[f32]) {
    let mut b = bridge();
    let s = (slot as usize).min(3);
    if d.len() >= 7 {
        b.net.remote[s] = [d[0], d[1], d[2], d[3], d[6]];
        let t = b.net.remote_taps[s];
        b.net.remote_taps[s] = (t.0 || d[4] > 0.5, t.1 || d[5] > 0.5);
    }
}

/// Host: the latest snapshot of the match, to send to guests (empty if none).
#[wasm_bindgen]
pub fn snapshot() -> Vec<f32> {
    let mut b = bridge();
    if !b.net.snap_new {
        return Vec::new();
    }
    b.net.snap_new = false;
    b.net.snap.clone()
}

/// Guest: a snapshot that arrived from the host.
#[wasm_bindgen]
pub fn apply_snapshot(d: &[f32]) {
    let mut b = bridge();
    b.net.snap = d.to_vec();
    b.net.snap_new = true;
}

/// Guest: this phone's input to send to the host.
#[wasm_bindgen]
pub fn guest_input() -> Vec<f32> {
    bridge().net.out.to_vec()
}

pub(crate) fn net() -> std::sync::MutexGuard<'static, Bridge> {
    bridge()
}

pub(crate) fn take_rules() -> Option<Rules> {
    bridge().rules.take()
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
