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

#[derive(Component)]
pub struct Kid {
    pub team: usize,
    pub player: bool,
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
    sphere: Handle<Mesh>,
    capsule: Handle<Mesh>,
    limb: Handle<Mesh>,
    torus: Handle<Mesh>,
    jackets: Vec<Handle<StandardMaterial>>,
    hats: Vec<Handle<StandardMaterial>>,
    skins: Vec<Handle<StandardMaterial>>,
    hairs: Vec<Handle<StandardMaterial>>,
    scarves: Vec<Handle<StandardMaterial>>,
    pants: Handle<StandardMaterial>,
    boots: Handle<StandardMaterial>,
    eye_white: Handle<StandardMaterial>,
    pupil: Handle<StandardMaterial>,
    cheek: Handle<StandardMaterial>,
    pom: Handle<StandardMaterial>,
    mitten: Handle<StandardMaterial>,
}

fn make_kid_assets(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut mats: ResMut<Assets<StandardMaterial>>,
) {
    let fabric = |c: Color, mats: &mut Assets<StandardMaterial>| {
        // Puffer nylon: soft but with a little sheen.
        mats.add(StandardMaterial { base_color: c, perceptual_roughness: 0.42, reflectance: 0.45, ..default() })
    };
    let matte = |c: Color, mats: &mut Assets<StandardMaterial>| {
        mats.add(StandardMaterial { base_color: c, perceptual_roughness: 0.8, reflectance: 0.3, ..default() })
    };
    let jackets = (0..4).map(|t| fabric(team_color(t), &mut mats)).collect();
    let hats = (0..4)
        .map(|t| {
            let c = team_color(t).to_srgba();
            matte(Color::srgb(c.red * 0.78, c.green * 0.78, c.blue * 0.78), &mut mats)
        })
        .collect();
    let skins = [
        [0xf6, 0xd2, 0xb8], [0xe8, 0xb8, 0x92], [0xc6, 0x8e, 0x64], [0x9a, 0x64, 0x42], [0x6e, 0x44, 0x2c],
    ]
    .iter()
    .map(|c| {
        mats.add(StandardMaterial {
            base_color: Color::srgb_u8(c[0], c[1], c[2]),
            perceptual_roughness: 0.55,
            reflectance: 0.35,
            ..default()
        })
    })
    .collect();
    let hairs = [[0x2a, 0x1c, 0x14], [0x6a, 0x3a, 0x1e], [0xd8, 0xa8, 0x50], [0xa8, 0x40, 0x22], [0x14, 0x12, 0x14]]
        .iter()
        .map(|c| matte(Color::srgb_u8(c[0], c[1], c[2]), &mut mats))
        .collect();
    let scarves = [[0xff, 0xf2, 0xd8], [0x8a, 0x3a, 0x8c], [0x2f, 0x9e, 0x9a], [0xf2, 0x8a, 0x2a]]
        .iter()
        .map(|c| matte(Color::srgb_u8(c[0], c[1], c[2]), &mut mats))
        .collect();
    commands.insert_resource(KidAssets {
        sphere: meshes.add(Sphere::new(1.0).mesh().uv(20, 12)),
        capsule: meshes.add(Capsule3d::new(0.13, 0.42)),
        limb: meshes.add(Capsule3d::new(0.11, 0.38)),
        torus: meshes.add(Torus::new(0.18, 0.3)),
        jackets,
        hats,
        skins,
        hairs,
        scarves,
        pants: matte(Color::srgb_u8(0x2e, 0x35, 0x4a), &mut mats),
        boots: matte(Color::srgb_u8(0x5a, 0x3a, 0x28), &mut mats),
        eye_white: mats.add(StandardMaterial {
            base_color: Color::srgb(0.98, 0.98, 1.0),
            perceptual_roughness: 0.12,
            reflectance: 0.5,
            ..default()
        }),
        pupil: mats.add(StandardMaterial {
            base_color: Color::srgb(0.07, 0.05, 0.06),
            perceptual_roughness: 0.04,
            reflectance: 0.9,
            ..default()
        }),
        cheek: matte(Color::srgb_u8(0xf2, 0x8a, 0x8a), &mut mats),
        pom: matte(Color::srgb(0.98, 0.97, 0.95), &mut mats),
        mitten: matte(Color::srgb_u8(0xfa, 0xf0, 0xe0), &mut mats),
    });
}

fn part(
    c: &mut ChildSpawnerCommands,
    mesh: &Handle<Mesh>,
    mat: &Handle<StandardMaterial>,
    t: Transform,
) -> Entity {
    c.spawn((Mesh3d(mesh.clone()), MeshMaterial3d(mat.clone()), t)).id()
}

fn ts(x: f32, y: f32, z: f32, s: Vec3) -> Transform {
    Transform::from_xyz(x, y, z).with_scale(s)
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
    let jacket = &a.jackets[team];
    let hat = &a.hats[team];
    let skin = &a.skins[look % a.skins.len()];
    let hair = &a.hairs[(look * 3 + 1) % a.hairs.len()];
    let scarf = &a.scarves[(look + team) % a.scarves.len()];
    let sp = &a.sphere;

    let mut arm = Entity::PLACEHOLDER;
    let mut legs = [Entity::PLACEHOLDER; 2];
    let mut body = Entity::PLACEHOLDER;

    let root = commands
        .spawn((Transform::from_xyz(at.x, 0.0, at.y).with_rotation(Quat::from_rotation_y(yaw)), Visibility::default()))
        .with_children(|r| {
            // Legs and boots hang from the root so the body can tumble over them.
            for (i, s) in [-1.0f32, 1.0].iter().enumerate() {
                legs[i] = r
                    .spawn((Transform::from_xyz(0.17 * s, 0.62, 0.0), Visibility::default()))
                    .with_children(|l| {
                        part(l, &a.capsule, &a.pants, Transform::from_xyz(0.0, -0.3, 0.0));
                        part(l, sp, &a.boots, ts(0.0, -0.56, 0.07, Vec3::new(0.15, 0.11, 0.21)));
                    })
                    .id();
            }
            body = r
                .spawn((Transform::from_xyz(0.0, 0.55, 0.0), Visibility::default()))
                .with_children(|b| {
                    // Quilted puffer: three stacked puffy rings.
                    part(b, sp, jacket, ts(0.0, 0.18, 0.0, Vec3::new(0.43, 0.24, 0.36)));
                    part(b, sp, jacket, ts(0.0, 0.42, 0.0, Vec3::new(0.46, 0.25, 0.38)));
                    part(b, sp, jacket, ts(0.0, 0.64, 0.0, Vec3::new(0.40, 0.22, 0.33)));
                    // Scarf.
                    part(b, &a.torus, scarf, ts(0.0, 0.82, 0.0, Vec3::new(0.85, 1.0, 0.8)));
                    // Head, cheeks, big glossy eyes.
                    part(b, sp, skin, ts(0.0, 1.1, 0.0, Vec3::splat(0.34)));
                    part(b, sp, hair, ts(0.0, 1.14, -0.07, Vec3::new(0.35, 0.33, 0.32)));
                    for s in [-1.0f32, 1.0] {
                        part(b, sp, &a.eye_white, ts(0.12 * s, 1.14, 0.27, Vec3::new(0.095, 0.115, 0.06)));
                        part(b, sp, &a.pupil, ts(0.12 * s, 1.13, 0.32, Vec3::new(0.06, 0.075, 0.03)));
                        part(b, sp, &a.eye_white, ts(0.12 * s + 0.025, 1.17, 0.345, Vec3::splat(0.018)));
                        part(b, sp, &a.cheek, ts(0.2 * s, 1.03, 0.24, Vec3::new(0.06, 0.04, 0.03)));
                    }
                    // Beanie with a pom-pom.
                    part(b, sp, hat, ts(0.0, 1.26, -0.01, Vec3::new(0.36, 0.27, 0.36)));
                    part(b, &a.torus, hat, ts(0.0, 1.22, -0.01, Vec3::new(1.12, 0.9, 1.12)));
                    part(b, sp, &a.pom, ts(0.0, 1.56, -0.02, Vec3::splat(0.12)));
                    // Left arm, fixed; right arm is the throwing arm.
                    b.spawn((Transform::from_xyz(-0.44, 0.55, 0.0).with_rotation(Quat::from_rotation_z(-0.35)),
                        Visibility::default()))
                        .with_children(|arm| {
                            part(arm, &a.limb, jacket, Transform::from_xyz(0.0, -0.22, 0.0));
                            part(arm, sp, &a.mitten, ts(0.0, -0.5, 0.0, Vec3::splat(0.12)));
                        });
                    arm = b
                        .spawn((Transform::from_xyz(0.44, 0.55, 0.0).with_rotation(Quat::from_rotation_z(0.35)),
                            Visibility::default()))
                        .with_children(|arm| {
                            part(arm, &a.limb, jacket, Transform::from_xyz(0.0, -0.22, 0.0));
                            part(arm, sp, &a.mitten, ts(0.0, -0.5, 0.0, Vec3::splat(0.12)));
                        })
                        .id();
                })
                .id();
        })
        .id();

    commands.entity(root).insert(Kid {
        team,
        player,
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
            let crouch = if k.scoop_t > 0.0 { 0.25 } else { 0.0 };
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
            } else if k.squash > 0.0 {
                let s = k.squash;
                scale = Vec3::new(1.0 + s * 0.25, 1.0 - s * 0.25, 1.0 + s * 0.25);
            }
            b.translation = Vec3::new(0.0, 0.55 + bob - crouch + lift, 0.0);
            b.rotation = rot * Quat::from_rotation_x(crouch * 1.2);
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
            } else {
                Quat::from_rotation_z(0.35) * Quat::from_rotation_x(-swing * 0.6)
            };
            arm.rotation = r;
        }
        k.throw_anim = (k.throw_anim - dt).max(0.0);
    }
}
