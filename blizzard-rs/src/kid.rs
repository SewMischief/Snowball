//! The kids: big glossy eyes, a range of skin tones and hair, and a quilted
//! puffer jacket in their team color so teams read from across the street.
//! Hits give a squash-and-stretch tumble, then a bounce back up.

use bevy::prelude::*;

use crate::world::team_color;

pub struct KidPlugin;

impl Plugin for KidPlugin {
    fn build(&self, app: &mut App) {
        app.add_systems(Startup, make_kid_assets)
            .add_systems(PostUpdate, animate_kids.before(TransformSystems::Propagate));
    }
}

/// Seconds a tumble lasts.
pub const TUMBLE: f32 = 1.15;
/// Seconds standing still before a snow angel.
pub const ANGEL: f32 = 5.0;

#[derive(Component)]
pub struct Kid {
    pub team: usize,
    /// The kid this phone's camera follows.
    pub player: bool,
    /// Played by a person (the phone for team `slot`), not the computer.
    pub slot: Option<usize>,
    /// Spawn order, the same on every linked phone.
    pub idx: usize,
    /// On a guest phone: where the host says this kid is.
    pub net_pos: Option<Vec3>,
    pub yaw: f32,
    pub vy: f32,
    pub y: f32,
    pub vel: Vec2,
    pub ammo: u32,
    pub scoop_t: f32,
    pub cooldown: f32,
    pub tumble: f32,
    pub throw_anim: f32,
    pub walk: f32,
    pub squash: f32,
    pub home: Vec2,
    /// Seconds spent pushing into something (the computer kids steer around).
    pub stuck: f32,
    pub hits: u32,
    /// Ducking low (hard to hit, slow).
    pub duck: bool,
    /// Next throw is the golden snowball (worth 3).
    pub golden: bool,
    /// Seconds of hot-cocoa speed left.
    pub boost: f32,
    /// Seconds spent standing still; long enough and you make a snow angel.
    pub idle: f32,
    /// Holding this team's flag (Capture the Flag).
    pub carrying: Option<usize>,
    // Intent, set by the player's thumbs or the computer's brain.
    pub want_move: Vec2,
    pub want_jump: bool,
    pub want_scoop: bool,
    pub want_throw: Option<(Vec3, f32)>,
    pub face_to: Option<f32>,
    // Parts to animate.
    pub body: Entity,
    pub arm: Entity,
    pub legs: [Entity; 2],
}

#[derive(Resource)]
pub struct KidAssets {
    /// One merged, vertex-colored mesh per kid look: torso, scarf, head, hat (index team*3 + n).
    bodies: Vec<Handle<Mesh>>,
    /// Glossy eyes for each body.
    eyes: Vec<Handle<Mesh>>,
    /// Arm (sleeve + mitten) per team.
    arms: Vec<Handle<Mesh>>,
    leg: Handle<Mesh>,
    cloth: Handle<StandardMaterial>,
    gloss: Handle<StandardMaterial>,
}

const SKINS: [[u8; 3]; 5] = [[0xf6, 0xd2, 0xb8], [0xe8, 0xb8, 0x92], [0xc6, 0x8e, 0x64], [0x9a, 0x64, 0x42], [0x6e, 0x44, 0x2c]];
const HAIRS: [[u8; 3]; 5] = [[0x2a, 0x1c, 0x14], [0x6a, 0x3a, 0x1e], [0xd8, 0xa8, 0x50], [0xa8, 0x40, 0x22], [0x14, 0x12, 0x14]];
const SCARVES: [[u8; 3]; 4] = [[0xff, 0xf2, 0xd8], [0x8a, 0x3a, 0x8c], [0x2f, 0x9e, 0x9a], [0xf2, 0x8a, 0x2a]];

fn rgb(c: [u8; 3]) -> [f32; 4] {
    let l = Color::srgb_u8(c[0], c[1], c[2]).to_linear();
    [l.red, l.green, l.blue, 1.0]
}

fn lin(c: Color) -> [f32; 4] {
    let l = c.to_linear();
    [l.red, l.green, l.blue, 1.0]
}

/// Builds one mesh out of many colored parts, so a kid is a handful of draw calls.
struct Kit(Option<Mesh>);

impl Kit {
    fn add(&mut self, m: Mesh, t: Transform, col: [f32; 4]) {
        let mut m = m.transformed_by(t);
        let n = m.count_vertices();
        m.insert_attribute(Mesh::ATTRIBUTE_COLOR, vec![col; n]);
        match &mut self.0 {
            None => self.0 = Some(m),
            Some(acc) => {
                let _ = acc.merge(&m);
            }
        }
    }
}

fn sph() -> Mesh {
    Sphere::new(1.0).mesh().uv(14, 9)
}

fn ts(x: f32, y: f32, z: f32, s: Vec3) -> Transform {
    Transform::from_xyz(x, y, z).with_scale(s)
}

fn make_kid_assets(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut mats: ResMut<Assets<StandardMaterial>>,
) {
    let mut bodies = Vec::new();
    let mut eyes = Vec::new();
    for team in 0..4 {
        let jc = team_color(team).to_srgba();
        let jacket = lin(team_color(team));
        let hat = lin(Color::srgb(jc.red * 0.78, jc.green * 0.78, jc.blue * 0.78));
        for n in 0..3 {
            let look = team * 3 + n;
            let skin = rgb(SKINS[look % 5]);
            let hair = rgb(HAIRS[(look * 3 + 1) % 5]);
            let scarf = rgb(SCARVES[(look + team) % 4]);
            let mut k = Kit(None);
            // Quilted puffer: three stacked puffy rings.
            k.add(sph(), ts(0.0, 0.18, 0.0, Vec3::new(0.43, 0.24, 0.36)), jacket);
            k.add(sph(), ts(0.0, 0.42, 0.0, Vec3::new(0.46, 0.25, 0.38)), jacket);
            k.add(sph(), ts(0.0, 0.64, 0.0, Vec3::new(0.40, 0.22, 0.33)), jacket);
            k.add(Torus::new(0.18, 0.3).mesh().minor_resolution(8).major_resolution(16).build(),
                ts(0.0, 0.82, 0.0, Vec3::new(0.85, 1.0, 0.8)), scarf);
            k.add(sph(), ts(0.0, 1.1, 0.0, Vec3::splat(0.34)), skin);
            k.add(sph(), ts(0.0, 1.14, -0.07, Vec3::new(0.35, 0.33, 0.32)), hair);
            for s in [-1.0f32, 1.0] {
                k.add(sph(), ts(0.2 * s, 1.03, 0.24, Vec3::new(0.06, 0.04, 0.03)), rgb([0xf2, 0x8a, 0x8a]));
            }
            k.add(sph(), ts(0.0, 1.26, -0.01, Vec3::new(0.36, 0.27, 0.36)), hat);
            k.add(Torus::new(0.18, 0.3).mesh().minor_resolution(8).major_resolution(16).build(),
                ts(0.0, 1.22, -0.01, Vec3::new(1.12, 0.9, 1.12)), hat);
            k.add(sph(), ts(0.0, 1.56, -0.02, Vec3::splat(0.12)), lin(Color::srgb(0.98, 0.97, 0.95)));
            bodies.push(meshes.add(k.0.unwrap()));

            let mut e = Kit(None);
            for s in [-1.0f32, 1.0] {
                e.add(sph(), ts(0.12 * s, 1.14, 0.27, Vec3::new(0.095, 0.115, 0.06)), lin(Color::srgb(0.98, 0.98, 1.0)));
                e.add(sph(), ts(0.12 * s, 1.13, 0.32, Vec3::new(0.06, 0.075, 0.03)), lin(Color::srgb(0.07, 0.05, 0.06)));
                e.add(sph(), ts(0.12 * s + 0.025, 1.17, 0.345, Vec3::splat(0.018)), [1.0, 1.0, 1.0, 1.0]);
            }
            eyes.push(meshes.add(e.0.unwrap()));
        }
    }
    let arms = (0..4)
        .map(|t| {
            let mut k = Kit(None);
            k.add(Capsule3d::new(0.11, 0.38).mesh().build(), Transform::from_xyz(0.0, -0.22, 0.0), lin(team_color(t)));
            k.add(sph(), ts(0.0, -0.5, 0.0, Vec3::splat(0.12)), rgb([0xfa, 0xf0, 0xe0]));
            meshes.add(k.0.unwrap())
        })
        .collect();
    let mut l = Kit(None);
    l.add(Capsule3d::new(0.13, 0.42).mesh().build(), Transform::from_xyz(0.0, -0.3, 0.0), rgb([0x2e, 0x35, 0x4a]));
    l.add(sph(), ts(0.0, -0.56, 0.07, Vec3::new(0.15, 0.11, 0.21)), rgb([0x5a, 0x3a, 0x28]));
    commands.insert_resource(KidAssets {
        bodies,
        eyes,
        arms,
        leg: meshes.add(l.0.unwrap()),
        // Puffer nylon: soft with a little sheen. Colors come from the mesh.
        cloth: mats.add(StandardMaterial { base_color: Color::WHITE, perceptual_roughness: 0.5, reflectance: 0.42, ..default() }),
        gloss: mats.add(StandardMaterial { base_color: Color::WHITE, perceptual_roughness: 0.08, reflectance: 0.7, ..default() }),
    });
}

/// Spawn one kid. `look` picks skin, hair and scarf so the crowd varies.
pub fn spawn_kid(
    commands: &mut Commands,
    a: &KidAssets,
    team: usize,
    player: bool,
    at: Vec2,
    yaw: f32,
    look: usize,
) -> Entity {
    let idx = team * 3 + look % 3;
    let mut arm = Entity::PLACEHOLDER;
    let mut legs = [Entity::PLACEHOLDER; 2];
    let mut body = Entity::PLACEHOLDER;
    let cloth = MeshMaterial3d(a.cloth.clone());

    let root = commands
        .spawn((Transform::from_xyz(at.x, 0.0, at.y).with_rotation(Quat::from_rotation_y(yaw)), Visibility::default()))
        .with_children(|r| {
            // Legs hang from the root so the body can tumble over them.
            for (i, s) in [-1.0f32, 1.0].iter().enumerate() {
                legs[i] = r
                    .spawn((Mesh3d(a.leg.clone()), cloth.clone(), Transform::from_xyz(0.17 * s, 0.62, 0.0)))
                    .id();
            }
            body = r
                .spawn((Mesh3d(a.bodies[idx].clone()), cloth.clone(), Transform::from_xyz(0.0, 0.55, 0.0)))
                .with_children(|b| {
                    b.spawn((Mesh3d(a.eyes[idx].clone()), MeshMaterial3d(a.gloss.clone()), Transform::IDENTITY));
                    // Left arm, fixed; right arm is the throwing arm.
                    b.spawn((Mesh3d(a.arms[team].clone()), cloth.clone(),
                        Transform::from_xyz(-0.44, 0.55, 0.0).with_rotation(Quat::from_rotation_z(-0.35))));
                    arm = b
                        .spawn((Mesh3d(a.arms[team].clone()), cloth.clone(),
                            Transform::from_xyz(0.44, 0.55, 0.0).with_rotation(Quat::from_rotation_z(0.35))))
                        .id();
                })
                .id();
        })
        .id();

    commands.entity(root).insert(Kid {
        team,
        player,
        slot: None,
        idx: look,
        net_pos: None,
        yaw,
        vy: 0.0,
        y: 0.0,
        vel: Vec2::ZERO,
        ammo: 3,
        scoop_t: 0.0,
        cooldown: 0.0,
        tumble: 0.0,
        throw_anim: 0.0,
        walk: 0.0,
        squash: 0.0,
        home: at,
        stuck: 0.0,
        hits: 0,
        duck: false,
        golden: false,
        boost: 0.0,
        idle: 0.0,
        carrying: None,
        want_move: Vec2::ZERO,
        want_jump: false,
        want_scoop: false,
        want_throw: None,
        face_to: None,
        body,
        arm,
        legs,
    });
    root
}

/// Pose every kid: walk swing, throw wind-up, scoop crouch, tumble.
fn animate_kids(
    time: Res<Time>,
    mut kids: Query<(&mut Kid, &mut Transform)>,
    mut parts: Query<&mut Transform, Without<Kid>>,
) {
    let dt = time.delta_secs();
    for (mut k, mut tr) in &mut kids {
        let speed = k.vel.length();
        if k.y <= 0.01 && k.tumble <= 0.0 {
            k.walk += dt * speed * 2.4;
        }
        k.squash = (k.squash - dt * 3.5).max(0.0);
        tr.translation.y = k.y;
        tr.rotation = Quat::from_rotation_y(k.yaw);

        let swing = if speed > 0.3 && k.y <= 0.01 { k.walk.sin() * 0.7 } else { 0.0 };
        for (i, leg) in k.legs.iter().enumerate() {
            if let Ok(mut l) = parts.get_mut(*leg) {
                let s = if i == 0 { swing } else { -swing };
                l.rotation = Quat::from_rotation_x(if k.tumble > 0.0 { -0.4 } else { s });
            }
        }

        if let Ok(mut b) = parts.get_mut(k.body) {
            let bob = if speed > 0.3 && k.y <= 0.01 { (k.walk * 2.0).sin().abs() * 0.06 } else { 0.0 };
            let crouch = if k.scoop_t > 0.0 { 0.25 } else if k.duck { 0.3 } else { 0.0 };
            let angel = k.idle > ANGEL && k.tumble <= 0.0;
            let mut rot = Quat::IDENTITY;
            let mut scale = Vec3::ONE;
            let mut lift = 0.0;
            if k.tumble > 0.0 {
                // Fall back fast, lie a beat, then bounce up with a stretch.
                let p = 1.0 - k.tumble / TUMBLE;
                let fall = if p < 0.25 { p / 0.25 } else if p < 0.7 { 1.0 } else { 1.0 - (p - 0.7) / 0.3 };
                let ease = fall * fall * (3.0 - 2.0 * fall);
                rot = Quat::from_rotation_x(-1.35 * ease);
                lift = -0.32 * ease;
                if p > 0.7 {
                    let s = ((p - 0.7) / 0.3 * std::f32::consts::PI).sin() * 0.18;
                    scale = Vec3::new(1.0 - s * 0.5, 1.0 + s, 1.0 - s * 0.5);
                }
            } else if angel {
                // Snow angel: lie back in the snow.
                let e = ((k.idle - ANGEL) * 3.0).min(1.0);
                rot = Quat::from_rotation_x(-1.45 * e);
                lift = -0.34 * e;
            } else if k.squash > 0.0 {
                let s = k.squash;
                scale = Vec3::new(1.0 + s * 0.25, 1.0 - s * 0.25, 1.0 + s * 0.25);
            }
            b.translation = Vec3::new(0.0, 0.55 + bob - crouch + lift, 0.0);
            let lean = if k.duck { 0.15 } else { crouch * 1.2 };
            b.rotation = rot * Quat::from_rotation_x(lean);
            b.scale = scale;
        }

        if let Ok(mut arm) = parts.get_mut(k.arm) {
            let r = if k.throw_anim > 0.0 {
                // Wind back then whip forward.
                let p = 1.0 - k.throw_anim / 0.35;
                let a = if p < 0.4 { 2.4 * (p / 0.4) } else { 2.4 - 3.6 * ((p - 0.4) / 0.6) };
                Quat::from_rotation_x(a)
            } else if k.scoop_t > 0.0 {
                Quat::from_rotation_x(-1.2)
            } else if k.idle > ANGEL && k.tumble <= 0.0 {
                // Flap!
                Quat::from_rotation_z(0.6 + (k.idle * 7.0).sin() * 0.9)
            } else {
                Quat::from_rotation_z(0.35) * Quat::from_rotation_x(-swing * 0.6)
            };
            arm.rotation = r;
        }
        k.throw_anim = (k.throw_anim - dt).max(0.0);
    }
}
