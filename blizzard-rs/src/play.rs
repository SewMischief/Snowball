//! The rules: Snowball Fight in Backyards. Four teams of three, hits score,
//! two-minute rounds. Scoop snow, then throw: tap for a short toss, hold for
//! a stronger, longer throw. Smart aim picks the kid nearest the middle of
//! your view, without locking on.

use bevy::prelude::*;
use rand::rngs::SmallRng;
use rand::{Rng, SeedableRng};

use crate::kid::{spawn_kid, Kid, KidAssets, TUMBLE};
use crate::look::{Look, MainCam};
use crate::world::{Colliders, CORNERS};

pub struct PlayPlugin;

impl Plugin for PlayPlugin {
    fn build(&self, app: &mut App) {
        app.insert_resource(Game::default())
            .insert_resource(Rng32(SmallRng::seed_from_u64(7)))
            .add_systems(Startup, make_play_assets)
            .add_systems(
                Update,
                (
                    flow,
                    player_thumbs,
                    brains,
                    move_kids,
                    fly_balls,
                    fade_puffs,
                    aim_ring,
                    follow_camera,
                    publish_hud,
                )
                    .chain(),
            );
    }
}

pub const ROUND: f32 = 120.0;
const MAX_AMMO: u32 = 5;
const GRAVITY: f32 = 15.0;
const TEAM_SIZE: usize = 3;

#[derive(Resource)]
struct Rng32(SmallRng);

#[derive(PartialEq, Clone, Copy, Default)]
enum Phase {
    #[default]
    Menu,
    Playing,
    Over,
}

#[derive(Resource, Default)]
struct Game {
    phase: Phase,
    time_left: f32,
    scores: [u32; 4],
    cam_yaw: f32,
    cam_ready: bool,
    hold: f32,
    was_held: bool,
    streak: u32,
    msg: String,
    msg_t: f32,
    events: Vec<&'static str>,
    target: Option<Entity>,
    attract_t: f32,
    over_t: f32,
}

impl Game {
    fn say(&mut self, s: &str, t: f32) {
        self.msg = s.to_string();
        self.msg_t = t;
    }
}

#[derive(Component)]
struct Ball {
    vel: Vec3,
    team: usize,
    owner: Entity,
    player: bool,
    life: f32,
}

#[derive(Component)]
struct Puff {
    vel: Vec3,
    life: f32,
    size: f32,
}

#[derive(Component)]
struct AimRing;

#[derive(Component, Default)]
struct Brain {
    target: Option<Entity>,
    think: f32,
    strafe: f32,
    wander: Vec2,
    aim_err: f32,
    detour: f32,
}

#[derive(Resource)]
struct PlayAssets {
    ball: Handle<Mesh>,
    ball_mat: Handle<StandardMaterial>,
    puff_mat: Handle<StandardMaterial>,
}

fn make_play_assets(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut mats: ResMut<Assets<StandardMaterial>>,
) {
    let ball = meshes.add(Sphere::new(1.0).mesh().uv(14, 9));
    let ball_mat = mats.add(StandardMaterial {
        base_color: Color::srgb(0.97, 0.98, 1.0),
        perceptual_roughness: 0.7,
        ..default()
    });
    let puff_mat = mats.add(StandardMaterial {
        base_color: Color::srgb(1.0, 1.0, 1.0),
        emissive: LinearRgba::rgb(0.5, 0.45, 0.35),
        perceptual_roughness: 0.9,
        ..default()
    });
    let ring_mat = mats.add(StandardMaterial {
        base_color: Color::srgb(1.0, 0.82, 0.2),
        emissive: LinearRgba::rgb(2.0, 1.4, 0.2),
        unlit: true,
        ..default()
    });
    commands.spawn((
        AimRing,
        Mesh3d(meshes.add(Torus::new(0.7, 0.85).mesh().major_resolution(32).minor_resolution(6))),
        MeshMaterial3d(ring_mat),
        Transform::from_xyz(0.0, -5.0, 0.0),
        Visibility::Hidden,
    ));
    commands.insert_resource(PlayAssets { ball, ball_mat, puff_mat });
}

fn spawn_spot(team: usize, i: usize) -> (Vec2, f32) {
    let c = CORNERS[team];
    // In front of the fort, facing the middle of the block.
    let base = c * 15.0;
    let off = [Vec2::new(0.0, 0.0), Vec2::new(3.0, -1.0), Vec2::new(-1.0, 3.0)][i % 3] * -c;
    let p = base + off;
    let yaw = (-p.x).atan2(-p.y);
    (p, yaw)
}

/// Menu, start, clock, and the end of a round.
fn flow(
    mut commands: Commands,
    mut game: ResMut<Game>,
    mut look: ResMut<Look>,
    time: Res<Time>,
    assets: Option<Res<KidAssets>>,
    kids: Query<Entity, With<Kid>>,
    balls: Query<Entity, With<Ball>>,
) {
    let dt = time.delta_secs();
    game.msg_t = (game.msg_t - dt).max(0.0);
    let Some(assets) = assets else { return };

    // First frame: a crowd of computer kids for the menu backdrop.
    if kids.is_empty() && game.phase == Phase::Menu {
        spawn_round(&mut commands, &assets, false);
    }

    if let Some(mode) = crate::take_start() {
        for e in kids.iter().chain(balls.iter()) {
            commands.entity(e).despawn();
        }
        spawn_round(&mut commands, &assets, true);
        look.mode = mode.min(1);
        look.day_t = 0.0;
        look.dirty = true;
        game.phase = Phase::Playing;
        game.time_left = ROUND;
        game.scores = [0; 4];
        game.streak = 0;
        game.cam_ready = false;
        game.say(if mode == 1 { "Twilight Lights! Scoop, aim, throw!" } else { "Snow day! Scoop, aim, throw!" }, 3.0);
        game.events.push("start");
        return;
    }

    match game.phase {
        Phase::Menu => {
            game.attract_t += dt;
        }
        Phase::Playing => {
            game.time_left -= dt;
            look.day_t = 1.0 - game.time_left / ROUND;
            if game.time_left <= 0.0 {
                game.time_left = 0.0;
                game.phase = Phase::Over;
                game.over_t = 0.0;
                game.events.push("over");
            }
        }
        Phase::Over => {
            game.over_t += dt;
        }
    }
}

fn spawn_round(commands: &mut Commands, assets: &KidAssets, with_player: bool) {
    let mut look = 0;
    for team in 0..4 {
        for i in 0..TEAM_SIZE {
            let (p, yaw) = spawn_spot(team, i);
            let player = with_player && team == 0 && i == 0;
            let e = spawn_kid(commands, assets, team, player, p, yaw, look);
            look += 1;
            if !player {
                commands.entity(e).insert(Brain { think: i as f32 * 0.3, ..default() });
            }
        }
    }
}

/// Turn thumbs into the player's intent, and pick a smart-aim target.
fn player_thumbs(
    mut game: ResMut<Game>,
    mut kids: Query<(Entity, &mut Kid, &Transform)>,
    cols: Res<Colliders>,
    time: Res<Time>,
) {
    let th = crate::take_thumbs();
    let dt = time.delta_secs();
    if game.phase != Phase::Playing {
        game.target = None;
        return;
    }
    game.cam_yaw += th.look;

    // Snapshot others for targeting.
    let others: Vec<(Entity, usize, Vec3, bool)> = kids
        .iter()
        .map(|(e, k, t)| (e, k.team, t.translation, k.tumble > 0.0))
        .collect();

    for (_e, mut k, tr) in &mut kids {
        if !k.player {
            continue;
        }
        let pos = tr.translation;
        if !game.cam_ready {
            game.cam_yaw = k.yaw + std::f32::consts::PI;
            game.cam_ready = true;
        }
        // Camera sits behind the player looking along -cam_yaw direction.
        let fwd = Vec2::new(-game.cam_yaw.sin(), -game.cam_yaw.cos());
        let right = Vec2::new(-fwd.y, fwd.x);
        k.want_move = (right * th.mx + fwd * th.my).clamp_length_max(1.0);
        k.want_jump |= th.jump;
        k.want_scoop |= th.scoop;

        // Smart aim: the enemy nearest the middle of the view, within ~35 degrees.
        let mut best: Option<(Entity, f32)> = None;
        for (oe, team, op, down) in &others {
            if *team == k.team || *down {
                continue;
            }
            let d = Vec2::new(op.x - pos.x, op.z - pos.z);
            let dist = d.length();
            if dist < 1.0 || dist > 44.0 {
                continue;
            }
            let ang = fwd.angle_to(d / dist).abs();
            if ang > 0.62 {
                continue;
            }
            let score = ang * 2.2 + dist / 30.0;
            if best.map_or(true, |b| score < b.1) {
                best = Some((*oe, score));
            }
        }
        // Keep the last target a moment if it is still close to center (sticky, not locked).
        if let Some(prev) = game.target {
            if let Some((_, team, op, down)) = others.iter().find(|o| o.0 == prev) {
                let d = Vec2::new(op.x - pos.x, op.z - pos.z);
                if *team != k.team && !*down && fwd.angle_to(d.normalize_or_zero()).abs() < 0.5 && d.length() < 44.0 {
                    if let Some(b) = best {
                        if b.0 != prev && b.1 > 0.25 {
                            best = Some((prev, 0.0));
                        }
                    }
                }
            }
        }
        game.target = best.map(|b| b.0);

        // Throw: tap = short toss, hold = power up, release to throw.
        if th.throw_held {
            game.hold += dt;
        }
        if !th.throw_held && game.was_held {
            let power = ((game.hold - 0.12) / 0.8).clamp(0.0, 1.0);
            if k.ammo == 0 {
                game.say("Out of snow! Scoop!", 1.6);
                game.events.push("empty");
            } else {
                let reach = 9.0 + 33.0 * power;
                let aim = match game.target.and_then(|t| others.iter().find(|o| o.0 == t)) {
                    Some((_, _, op, _)) => {
                        let d = Vec2::new(op.x - pos.x, op.z - pos.z);
                        if d.length() <= reach + 3.0 {
                            *op + Vec3::Y * 0.9
                        } else {
                            let p = Vec2::new(pos.x, pos.z) + d.normalize() * reach;
                            Vec3::new(p.x, 0.6, p.y)
                        }
                    }
                    None => {
                        let p = Vec2::new(pos.x, pos.z) + fwd * reach;
                        Vec3::new(p.x, 0.6, p.y)
                    }
                };
                k.want_throw = Some((aim, power));
            }
            game.hold = 0.0;
        }
        game.was_held = th.throw_held;
        let _ = &cols;
    }
}

/// The computer kids: pick a target, keep a throwing distance, use cover,
/// scoop when empty, and sometimes hop over a snowball.
fn brains(
    mut kids: Query<(Entity, &mut Kid, &Transform, Option<&mut Brain>)>,
    balls: Query<(&Ball, &Transform)>,
    cols: Res<Colliders>,
    time: Res<Time>,
    game: Res<Game>,
    mut rng: ResMut<Rng32>,
) {
    let dt = time.delta_secs();
    let rng = &mut rng.0;
    let snap: Vec<(Entity, usize, Vec3, Vec2, bool, bool)> = kids
        .iter()
        .map(|(e, k, t, _)| (e, k.team, t.translation, k.vel, k.tumble > 0.0, k.player))
        .collect();
    let incoming: Vec<(Vec3, Vec3, usize)> = balls.iter().map(|(b, t)| (t.translation, b.vel, b.team)).collect();
    let menu = game.phase != Phase::Playing;

    for (me, mut k, tr, brain) in &mut kids {
        let Some(mut br) = brain else { continue };
        if k.tumble > 0.0 {
            k.want_move = Vec2::ZERO;
            continue;
        }
        let pos = tr.translation;
        let p2 = Vec2::new(pos.x, pos.z);
        br.think -= dt;
        if br.think <= 0.0 {
            br.think = 0.5 + rng.random::<f32>() * 0.6;
            // Nearest enemy, with a pull toward the player so the action finds you.
            let mut best: Option<(Entity, f32)> = None;
            for (oe, team, op, _, down, player) in &snap {
                if *team == k.team || *down || *oe == me {
                    continue;
                }
                let mut d = Vec2::new(op.x, op.z).distance(p2);
                if *player {
                    d *= 0.8;
                }
                if best.map_or(true, |b| d < b.1) {
                    best = Some((*oe, d));
                }
            }
            br.target = best.map(|b| b.0);
            if rng.random::<f32>() < 0.25 {
                br.strafe = if rng.random::<bool>() { 1.0 } else { -1.0 };
            }
            br.wander = Vec2::new(rng.random::<f32>() - 0.5, rng.random::<f32>() - 0.5) * 2.0;
            br.aim_err = 0.6 + rng.random::<f32>() * 1.4;
        }

        let target = br.target.and_then(|t| snap.iter().find(|s| s.0 == t)).copied();
        let mut mv = Vec2::ZERO;
        if k.ammo == 0 {
            // Find a clear spot and scoop.
            if k.scoop_t <= 0.0 {
                k.want_scoop = true;
            }
        } else if let Some((_, _, tp, tvel, _, _)) = target {
            let t2 = Vec2::new(tp.x, tp.z);
            let d = t2 - p2;
            let dist = d.length();
            let dir = d / dist.max(0.01);
            let side = Vec2::new(-dir.y, dir.x) * br.strafe;
            let want = 15.0;
            if dist > want + 4.0 {
                mv = dir + side * 0.3;
            } else if dist < want - 5.0 {
                mv = -dir + side * 0.5;
            } else {
                mv = side * 0.8 + br.wander * 0.2;
            }
            k.face_to = Some(dir.x.atan2(dir.y));
            if k.cooldown <= 0.0 && dist < 34.0 && !menu || (menu && k.cooldown <= 0.0 && dist < 30.0) {
                let eye = pos + Vec3::Y * 1.4;
                if cols.clear_line(eye, tp + Vec3::Y * 1.0) {
                    let flight = 0.35 + dist / 24.0;
                    let lead = Vec3::new(tvel.x, 0.0, tvel.y) * flight * 0.55;
                    let err = Vec3::new(rng.random::<f32>() - 0.5, 0.0, rng.random::<f32>() - 0.5)
                        * br.aim_err * (0.6 + dist / 20.0);
                    let power = ((dist - 9.0) / 33.0).clamp(0.0, 1.0);
                    k.want_throw = Some((tp + Vec3::Y * 0.9 + lead + err, power));
                    k.cooldown = 1.3 + rng.random::<f32>() * 1.6;
                } else {
                    mv = mv * 0.4 + side;
                }
            }
        } else {
            mv = (k.home - p2).clamp_length_max(1.0);
        }
        // Bumping into a wall or tree: slide the other way around it.
        if k.stuck > 0.35 {
            br.strafe = -br.strafe;
            k.stuck = 0.0;
            br.detour = 0.8;
        }
        if br.detour > 0.0 {
            br.detour -= dt;
            if let Some((_, _, tp, _, _, _)) = target {
                let d = (Vec2::new(tp.x, tp.z) - p2).normalize_or_zero();
                mv = Vec2::new(-d.y, d.x) * br.strafe + d * 0.2;
            } else {
                mv = Vec2::new(-mv.y, mv.x) * br.strafe;
            }
        }
        k.want_move = mv.clamp_length_max(1.0) * 0.82;

        // Hop over a snowball that's about to hit.
        for (bp, bv, bt) in &incoming {
            if *bt == k.team {
                continue;
            }
            let rel = pos + Vec3::Y * 0.9 - *bp;
            if rel.length() < 4.0 && rel.normalize_or_zero().dot(bv.normalize_or_zero()) > 0.85 {
                if rng.random::<f32>() < 0.04 {
                    k.want_jump = true;
                }
            }
        }
    }
}

/// Apply intent: walk, jump, bounce on the trampoline, scoop, throw.
fn move_kids(
    mut commands: Commands,
    mut kids: Query<(Entity, &mut Kid, &mut Transform)>,
    cols: Res<Colliders>,
    time: Res<Time>,
    pa: Res<PlayAssets>,
    mut game: ResMut<Game>,
    mut rng: ResMut<Rng32>,
) {
    let dt = time.delta_secs().min(0.05);
    let playing = game.phase == Phase::Playing;
    for (e, mut k, mut tr) in &mut kids {
        k.cooldown = (k.cooldown - dt).max(0.0);
        if k.tumble > 0.0 {
            k.tumble -= dt;
            k.vel *= 0.9;
            k.want_throw = None;
        }
        let mut speed = if k.player { 7.5 } else { 6.0 };
        if k.scoop_t > 0.0 {
            k.scoop_t -= dt;
            speed = 0.0;
            if k.scoop_t <= 0.0 {
                k.ammo = (k.ammo + 2).min(MAX_AMMO);
                if k.player {
                    game.events.push("scoop");
                }
            }
        } else if k.want_scoop && k.tumble <= 0.0 && k.y <= 0.01 {
            if k.ammo < MAX_AMMO {
                k.scoop_t = 0.45;
            }
        }
        k.want_scoop = false;
        if k.tumble > 0.0 {
            speed = 0.0;
        }

        let target_vel = k.want_move * speed;
        let blend = if k.y > 0.01 { 3.0 } else { 12.0 };
        let v = k.vel.lerp(target_vel, (blend * dt).min(1.0));
        k.vel = v;
        if v.length() > 0.4 && k.face_to.is_none() {
            let want = v.x.atan2(v.y);
            k.yaw = lerp_angle(k.yaw, want, (10.0 * dt).min(1.0));
        }
        if let Some(f) = k.face_to.take() {
            k.yaw = lerp_angle(k.yaw, f, (8.0 * dt).min(1.0));
        }

        // Jump and trampoline.
        let on_ground = k.y <= 0.01;
        let p2 = Vec2::new(tr.translation.x, tr.translation.z);
        if on_ground && k.want_jump && k.tumble <= 0.0 {
            k.vy = 7.5;
            if k.player {
                game.events.push("jump");
            }
        }
        k.want_jump = false;
        if on_ground && p2.distance(cols.tramp.truncate()) < cols.tramp.z && k.tumble <= 0.0 {
            k.vy = 11.0;
            if k.player {
                game.events.push("boing");
            }
        }
        k.vy -= 22.0 * dt;
        k.y = (k.y + k.vy * dt).max(cols.ground(p2));
        if k.y <= 0.0 && k.vy < 0.0 {
            if k.vy < -6.0 {
                k.squash = 0.6;
            }
            k.vy = 0.0;
        }

        let next = cols.push_out(p2 + k.vel * dt, k.y, 0.45);
        let wanted = k.vel.length() * dt;
        if wanted > 0.02 && next.distance(p2) < wanted * 0.35 {
            k.stuck += dt;
        } else {
            k.stuck = (k.stuck - dt * 2.0).max(0.0);
        }
        tr.translation.x = next.x;
        tr.translation.z = next.y;

        // Throw.
        if let Some((aim, power)) = k.want_throw.take() {
            if k.ammo > 0 && k.tumble <= 0.0 && k.scoop_t <= 0.0 && (playing || !k.player) {
                k.ammo -= 1;
                let fwd = Vec3::new(k.yaw.sin(), 0.0, k.yaw.cos());
                let to = aim - tr.translation;
                k.yaw = to.x.atan2(to.z);
                let start = tr.translation + Vec3::Y * (1.55 + k.y * 0.0) + fwd * 0.4 + Vec3::new(fwd.z, 0.0, -fwd.x) * 0.3;
                let d = Vec2::new(aim.x - start.x, aim.z - start.z).length();
                // Long throws take longer and arc more; there is always a little wobble.
                let flight = 0.32 + d / 26.0 + d * d / 3600.0;
                let wob = 0.25 + (1.0 - power) * 0.25;
                let jitter = Vec3::new(rng.0.random::<f32>() - 0.5, 0.0, rng.0.random::<f32>() - 0.5) * wob;
                let tgt = aim + jitter;
                let vel = (tgt - start) / flight + Vec3::Y * 0.5 * GRAVITY * flight;
                k.throw_anim = 0.35;
                commands.spawn((
                    Ball { vel, team: k.team, owner: e, player: k.player, life: 4.0 },
                    Mesh3d(pa.ball.clone()),
                    MeshMaterial3d(pa.ball_mat.clone()),
                    Transform::from_translation(start).with_scale(Vec3::splat(0.17)),
                ));
                if k.player {
                    game.events.push("throw");
                }
                if !k.player && !playing {
                    // Menu backdrop: endless snow.
                    k.ammo = k.ammo.max(1);
                }
            }
        }
        if !playing && !k.player && k.ammo == 0 {
            k.ammo = 2;
        }
    }
}

fn lerp_angle(a: f32, b: f32, t: f32) -> f32 {
    let mut d = (b - a) % std::f32::consts::TAU;
    if d > std::f32::consts::PI {
        d -= std::f32::consts::TAU;
    }
    if d < -std::f32::consts::PI {
        d += std::f32::consts::TAU;
    }
    a + d * t
}

/// Fly snowballs; splat on walls, trees and ground; tumble whoever gets hit.
fn fly_balls(
    mut commands: Commands,
    mut balls: Query<(Entity, &mut Ball, &mut Transform), Without<Kid>>,
    mut kids: Query<(Entity, &mut Kid, &Transform), Without<Ball>>,
    cols: Res<Colliders>,
    time: Res<Time>,
    pa: Res<PlayAssets>,
    mut game: ResMut<Game>,
    mut rng: ResMut<Rng32>,
) {
    let dt = time.delta_secs().min(0.05);
    let playing = game.phase == Phase::Playing;
    for (be, mut b, mut bt) in &mut balls {
        b.life -= dt;
        b.vel.y -= GRAVITY * dt;
        let p = bt.translation + b.vel * dt;
        bt.translation = p;

        let mut splat = p.y < 0.08 || b.life <= 0.0 || cols.solid_at(p);
        let mut hit: Option<Entity> = None;
        if !splat {
            let pad = if b.player { 0.62 } else { 0.52 };
            for (ke, k, kt) in &kids {
                if ke == b.owner || k.team == b.team || k.tumble > 0.0 {
                    continue;
                }
                let c = kt.translation + Vec3::Y * (k.y.max(0.0) * 0.0 + 1.0);
                let d = p - c;
                // A tall capsule: wider through the body, a bit of head on top.
                let flat = Vec2::new(d.x, d.z).length();
                if flat < pad && d.y > -1.05 && d.y < 0.95 {
                    hit = Some(ke);
                    splat = true;
                    break;
                }
            }
        }
        if splat {
            commands.entity(be).despawn();
            spawn_puff(&mut commands, &pa, p, if hit.is_some() { 12 } else { 6 }, &mut rng.0);
            if let Some(victim) = hit {
                if let Ok((_, mut k, _)) = kids.get_mut(victim) {
                    k.tumble = TUMBLE;
                    k.squash = 1.0;
                    k.hits += 1;
                    let push = Vec2::new(b.vel.x, b.vel.z).normalize_or_zero() * 2.5;
                    k.vel = push;
                    if k.player {
                        game.streak = 0;
                        game.events.push("gotme");
                        game.say("Bonk! Shake it off!", 1.2);
                    }
                }
                if playing {
                    game.scores[b.team] += 1;
                    if b.player {
                        game.streak += 1;
                        game.events.push("hit");
                        let s = game.streak;
                        if s >= 3 {
                            game.scores[b.team] += 1;
                            game.say(&format!("{s} in a row! Snow-tastic!"), 1.4);
                        } else {
                            game.say("Nice hit!", 0.9);
                        }
                    }
                }
            } else if b.player {
                game.streak = 0;
                game.events.push("splat");
            }
        }
    }
}

fn spawn_puff(commands: &mut Commands, pa: &PlayAssets, at: Vec3, n: usize, rng: &mut SmallRng) {
    for _ in 0..n {
        let dir = Vec3::new(rng.random::<f32>() - 0.5, rng.random::<f32>() * 0.9 + 0.2, rng.random::<f32>() - 0.5);
        let size = 0.08 + rng.random::<f32>() * 0.12;
        commands.spawn((
            Puff { vel: dir * 5.0, life: 0.55, size },
            Mesh3d(pa.ball.clone()),
            MeshMaterial3d(pa.puff_mat.clone()),
            Transform::from_translation(at.max(Vec3::new(f32::MIN, 0.1, f32::MIN))).with_scale(Vec3::splat(size)),
        ));
    }
}

fn fade_puffs(mut commands: Commands, mut puffs: Query<(Entity, &mut Puff, &mut Transform)>, time: Res<Time>) {
    let dt = time.delta_secs();
    for (e, mut p, mut t) in &mut puffs {
        p.life -= dt;
        if p.life <= 0.0 {
            commands.entity(e).despawn();
            continue;
        }
        p.vel.y -= 9.0 * dt;
        p.vel *= 0.94;
        t.translation += p.vel * dt;
        t.translation.y = t.translation.y.max(0.05);
        t.scale = Vec3::splat(p.size * (0.4 + p.life / 0.55));
    }
}

fn aim_ring(
    game: Res<Game>,
    kids: Query<&Transform, (With<Kid>, Without<AimRing>)>,
    mut ring: Single<(&mut Transform, &mut Visibility), With<AimRing>>,
    time: Res<Time>,
) {
    let (rt, vis) = &mut *ring;
    match game.target.and_then(|t| kids.get(t).ok()) {
        Some(kt) => {
            **vis = Visibility::Inherited;
            let s = 1.0 + (time.elapsed_secs() * 6.0).sin() * 0.08;
            rt.translation = kt.translation * Vec3::new(1.0, 0.0, 1.0) + Vec3::Y * 0.06;
            rt.scale = Vec3::new(s, 0.4, s);
        }
        None => **vis = Visibility::Hidden,
    }
}

/// Third-person camera, high and pulled back so you see the yard around you.
fn follow_camera(
    mut game: ResMut<Game>,
    kids: Query<(&Kid, &Transform), Without<MainCam>>,
    mut cam: Single<&mut Transform, With<MainCam>>,
    time: Res<Time>,
) {
    let dt = time.delta_secs().min(0.05);
    let player = kids.iter().find(|(k, _)| k.player);
    let (want_pos, look_at) = match (game.phase, player) {
        (Phase::Playing, Some((_, t))) | (Phase::Over, Some((_, t))) => {
            let yaw = game.cam_yaw + if game.phase == Phase::Over { game.over_t * 0.3 } else { 0.0 };
            let back = Vec3::new(yaw.sin(), 0.0, yaw.cos());
            let focus = t.translation * Vec3::new(1.0, 0.0, 1.0) + Vec3::Y * 1.2;
            (focus + back * 15.0 + Vec3::Y * 9.5, focus + Vec3::Y * 0.3 - back * 4.0)
        }
        _ => {
            game.attract_t += 0.0;
            let a = game.attract_t * 0.06 + 0.6;
            (Vec3::new(a.sin() * 34.0, 15.0, a.cos() * 34.0), Vec3::new(0.0, 1.5, 0.0))
        }
    };
    let k = (6.0 * dt).min(1.0);
    cam.translation = cam.translation.lerp(want_pos, k);
    let target = cam.looking_at(look_at, Vec3::Y).rotation;
    cam.rotation = cam.rotation.slerp(target, (8.0 * dt).min(1.0));
}

fn publish_hud(mut game: ResMut<Game>, kids: Query<&Kid>) {
    let me = kids.iter().find(|k| k.player);
    let phase = match game.phase {
        Phase::Menu => "menu",
        Phase::Playing => "play",
        Phase::Over => "over",
    };
    let events: Vec<String> = game.events.drain(..).map(|e| format!("\"{e}\"")).collect();
    let msg = if game.msg_t > 0.0 { game.msg.replace('"', "'") } else { String::new() };
    let s = format!(
        "{{\"phase\":\"{}\",\"time\":{:.1},\"scores\":[{},{},{},{}],\"ammo\":{},\"max\":{},\"power\":{:.2},\"scooping\":{},\"down\":{},\"target\":{},\"msg\":\"{}\",\"events\":[{}]}}",
        phase,
        game.time_left.max(0.0),
        game.scores[0],
        game.scores[1],
        game.scores[2],
        game.scores[3],
        me.map_or(0, |k| k.ammo),
        MAX_AMMO,
        ((game.hold - 0.12) / 0.8).clamp(0.0, 1.0),
        me.map_or(false, |k| k.scoop_t > 0.0),
        me.map_or(false, |k| k.tumble > 0.0),
        game.target.is_some(),
        msg,
        events.join(",")
    );
    crate::publish_hud(s);
}
