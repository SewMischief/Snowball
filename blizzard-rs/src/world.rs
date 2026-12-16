//! The Backyards block: four snowy yards, forts, giant pines, picket fences,
//! and a ring of houses dressed with wreaths, icicles and string lights.
//!
//! Everything that never moves is merged into one mesh per material, which
//! keeps the number of draw calls low on phones.

use std::collections::HashMap;

use bevy::prelude::*;

pub struct WorldPlugin;

impl Plugin for WorldPlugin {
    fn build(&self, app: &mut App) {
        app.add_systems(Startup, build_world);
    }
}

/// Half-size of the play area (the hedge line).
pub const YARD: f32 = 36.0;

pub const TEAM_COLORS: [[u8; 3]; 4] = [
    [0xe0, 0x48, 0x3c], // red puffer
    [0x2f, 0x7f, 0xd8], // blue puffer
    [0xf2, 0xb6, 0x32], // yellow puffer
    [0x3f, 0xae, 0x5a], // green puffer
];

pub fn team_color(t: usize) -> Color {
    let c = TEAM_COLORS[t % 4];
    Color::srgb_u8(c[0], c[1], c[2])
}

/// Each team's fort corner, (x, z) sign.
/// Where each team's flag stands (behind the fort).
pub fn flag_home(team: usize) -> Vec2 {
    CORNERS[team] * 24.0
}

/// Each team's snowball stack.
pub fn stack_at(team: usize) -> Vec2 {
    CORNERS[team] * (22.0 - 1.6)
}

pub const CORNERS: [Vec2; 4] = [
    Vec2::new(-1.0, 1.0),
    Vec2::new(1.0, -1.0),
    Vec2::new(1.0, 1.0),
    Vec2::new(-1.0, -1.0),
];

/// A solid box on the ground that blocks players and snowballs.
#[derive(Clone, Copy)]
pub struct Block {
    pub min: Vec2,
    pub max: Vec2,
    pub h: f32,
}

/// A giant pine: trunk blocks low, the snowy cone blocks higher up.
#[derive(Clone, Copy)]
pub struct Pine {
    pub at: Vec2,
    pub radius: f32,
    pub height: f32,
}

#[derive(Resource, Default)]
pub struct Colliders {
    pub blocks: Vec<Block>,
    pub pines: Vec<Pine>,
    /// Center trampoline (x, z, radius).
    pub tramp: Vec3,
}

impl Colliders {
    /// Ground height under a point (forts have no decks in step 0).
    pub fn ground(&self, _p: Vec2) -> f32 {
        0.0
    }

    /// Does a snowball at `p` hit anything solid?
    pub fn solid_at(&self, p: Vec3) -> bool {
        let q = Vec2::new(p.x, p.z);
        for b in &self.blocks {
            if p.y < b.h && q.x > b.min.x && q.x < b.max.x && q.y > b.min.y && q.y < b.max.y {
                return true;
            }
        }
        for t in &self.pines {
            let d = q.distance(t.at);
            if p.y < 2.2 {
                if d < 0.75 {
                    return true;
                }
            } else if p.y < t.height {
                let r = t.radius * (1.0 - (p.y - 2.2) / (t.height - 2.2)) * 0.85;
                if d < r {
                    return true;
                }
            }
        }
        false
    }

    /// Push a player circle out of walls and trunks. Returns the new point.
    pub fn push_out(&self, mut q: Vec2, y: f32, r: f32) -> Vec2 {
        for b in &self.blocks {
            if y > b.h - 0.1 {
                continue;
            }
            let c = q.clamp(b.min, b.max);
            let d = q - c;
            let l = d.length();
            if l < r {
                if l > 1e-4 {
                    q = c + d / l * r;
                } else {
                    // Inside: leave by the nearest side.
                    let dx0 = q.x - b.min.x;
                    let dx1 = b.max.x - q.x;
                    let dz0 = q.y - b.min.y;
                    let dz1 = b.max.y - q.y;
                    let m = dx0.min(dx1).min(dz0).min(dz1);
                    if m == dx0 {
                        q.x = b.min.x - r;
                    } else if m == dx1 {
                        q.x = b.max.x + r;
                    } else if m == dz0 {
                        q.y = b.min.y - r;
                    } else {
                        q.y = b.max.y + r;
                    }
                }
            }
        }
        for t in &self.pines {
            let d = q - t.at;
            let l = d.length();
            let rr = 0.9 + r;
            if l < rr && l > 1e-4 {
                q = t.at + d / l * rr;
            }
        }
        q.clamp(Vec2::splat(-YARD + r), Vec2::splat(YARD - r))
    }

    /// Clear line between two points at throwing height?
    pub fn clear_line(&self, a: Vec3, b: Vec3) -> bool {
        let steps = (a.distance(b) / 1.2).ceil().max(1.0) as i32;
        for i in 1..steps {
            let p = a.lerp(b, i as f32 / steps as f32);
            if self.solid_at(p) {
                return false;
            }
        }
        true
    }
}

/// The branches of pine number `0` in `Colliders::pines`.
#[derive(Component)]
pub struct PineTop(pub usize);

/// A lamp-post light, lit for Twilight Lights.
#[derive(Component)]
pub struct Lamp;

/// Materials the look system brightens at night.
#[derive(Resource)]
pub struct GlowMats {
    pub windows: Handle<StandardMaterial>,
    pub bulbs: Vec<Handle<StandardMaterial>>,
}

struct Batch {
    meshes: HashMap<&'static str, Mesh>,
}

impl Batch {
    fn add(&mut self, key: &'static str, mesh: impl Into<Mesh>, t: Transform) {
        let m = mesh.into().transformed_by(t);
        match self.meshes.get_mut(key) {
            Some(acc) => {
                let _ = acc.merge(&m);
            }
            None => {
                self.meshes.insert(key, m);
            }
        }
    }
}

fn mat(mats: &mut Assets<StandardMaterial>, c: Color, rough: f32) -> Handle<StandardMaterial> {
    mats.add(StandardMaterial { base_color: c, perceptual_roughness: rough, reflectance: 0.3, ..default() })
}

fn glow(mats: &mut Assets<StandardMaterial>, c: Color, e: LinearRgba) -> Handle<StandardMaterial> {
    mats.add(StandardMaterial { base_color: c, emissive: e, perceptual_roughness: 0.4, ..default() })
}

fn t(x: f32, y: f32, z: f32) -> Transform {
    Transform::from_xyz(x, y, z)
}

fn build_world(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut mats: ResMut<Assets<StandardMaterial>>,
) {
    let mut m: HashMap<&'static str, Handle<StandardMaterial>> = HashMap::new();
    m.insert("snow", mat(&mut mats, Color::srgb(0.95, 0.97, 1.0), 0.85));
    m.insert("snowwall", mat(&mut mats, Color::srgb(0.90, 0.94, 1.0), 0.7));
    m.insert("hedge", mat(&mut mats, Color::srgb_u8(0x2c, 0x5e, 0x3c), 0.9));
    m.insert("pine", mat(&mut mats, Color::srgb_u8(0x2f, 0x7a, 0x4e), 0.85));
    m.insert("bark", mat(&mut mats, Color::srgb_u8(0x6b, 0x47, 0x30), 0.9));
    m.insert("picket", mat(&mut mats, Color::srgb_u8(0xf6, 0xee, 0xe2), 0.6));
    m.insert("ice", mats.add(StandardMaterial {
        base_color: Color::srgb(0.78, 0.9, 1.0),
        perceptual_roughness: 0.08,
        reflectance: 0.6,
        ..default()
    }));
    m.insert("lamppost", mat(&mut mats, Color::srgb_u8(0x2a, 0x2c, 0x34), 0.4));
    m.insert("door", mat(&mut mats, Color::srgb_u8(0x7a, 0x34, 0x2a), 0.5));
    m.insert("wreath", mat(&mut mats, Color::srgb_u8(0x2a, 0x6a, 0x3a), 0.8));
    m.insert("bow", mat(&mut mats, Color::srgb_u8(0xd8, 0x2a, 0x2a), 0.4));
    m.insert("carrot", mat(&mut mats, Color::srgb_u8(0xf0, 0x7a, 0x20), 0.6));
    m.insert("coal", mat(&mut mats, Color::srgb_u8(0x22, 0x22, 0x26), 0.3));
    m.insert("tramp", mat(&mut mats, Color::srgb_u8(0x3a, 0x9f, 0xd6), 0.5));
    m.insert("trampframe", mat(&mut mats, Color::srgb_u8(0x55, 0x5a, 0x66), 0.4));
    for (i, k) in ["house0", "house1", "house2", "house3", "house4"].iter().enumerate() {
        let c = [
            Color::srgb_u8(0x3f, 0x6f, 0x8f), // slate
            Color::srgb_u8(0xc9, 0x6a, 0x4a), // brick
            Color::srgb_u8(0xe8, 0xd5, 0xa8), // cream
            Color::srgb_u8(0x7c, 0x9a, 0x6e), // sage
            Color::srgb_u8(0xb4, 0x7a, 0x9e), // plum
        ][i];
        m.insert(k, mat(&mut mats, c, 0.75));
    }
    m.insert("roof", mat(&mut mats, Color::srgb_u8(0x5a, 0x3c, 0x34), 0.8));
    for i in 0..4 {
        let k = ["flag0", "flag1", "flag2", "flag3"][i];
        m.insert(k, mat(&mut mats, crate::world::team_color(i), 0.6));
    }

    // Window and bulb glow, brightened by the Twilight look.
    let windows = glow(&mut mats, Color::srgb(1.0, 0.85, 0.55), LinearRgba::rgb(1.6, 1.0, 0.45));
    m.insert("window", windows.clone());
    let bulb_cols = [
        LinearRgba::rgb(4.0, 0.6, 0.4),
        LinearRgba::rgb(0.6, 3.0, 0.8),
        LinearRgba::rgb(4.0, 3.0, 0.6),
        LinearRgba::rgb(0.6, 1.4, 4.0),
    ];
    let mut bulbs = vec![];
    for (i, e) in bulb_cols.iter().enumerate() {
        let h = glow(&mut mats, Color::srgb(e.red.min(1.0), e.green.min(1.0), e.blue.min(1.0)), *e);
        m.insert(["bulb0", "bulb1", "bulb2", "bulb3"][i], h.clone());
        bulbs.push(h);
    }
    commands.insert_resource(GlowMats { windows, bulbs });

    let mut b = Batch { meshes: HashMap::new() };
    let mut col = Colliders::default();

    // Ground: one big snowfield, plus soft drifts.
    b.add("snow", Plane3d::default().mesh().size(420.0, 420.0).subdivisions(4), t(0.0, 0.0, 0.0));
    let drifts = [
        (-30.0, -8.0, 3.0), (8.0, 31.0, 2.5), (29.0, 12.0, 2.8), (-12.0, -30.0, 2.2),
        (14.0, -14.0, 1.6), (-16.0, 12.0, 1.8), (31.0, -31.0, 2.4), (-31.0, 30.0, 2.0),
        (4.0, -24.0, 1.4), (-24.0, 4.0, 1.5),
    ];
    for (x, z, r) in drifts {
        b.add("snow", Sphere::new(1.0).mesh().uv(18, 10),
            t(x, -0.15 * r, z).with_scale(Vec3::new(r * 1.6, r * 0.45, r * 1.2)));
    }

    // Hedge line around the block, with snow on top.
    for s in [-1.0f32, 1.0] {
        let len = YARD * 2.0 + 2.0;
        for (sx, sz, x, z) in [(len, 1.4, 0.0, s * (YARD + 0.7)), (1.4, len, s * (YARD + 0.7), 0.0)] {
            b.add("hedge", Cuboid::new(sx, 1.5, sz), t(x, 0.75, z));
            b.add("snow", Cuboid::new(sx + 0.2, 0.25, sz + 0.2), t(x, 1.55, z));
        }
    }

    // Picket fences on x=0 and z=0 with gaps at the middle and near each end.
    let gaps = |v: f32| v.abs() < 3.0 || (v.abs() > 15.0 && v.abs() < 19.0);
    let mut seg_start: Option<f32> = None;
    let mut v = -YARD;
    let mut runs = vec![];
    while v <= YARD {
        if !gaps(v) {
            if seg_start.is_none() {
                seg_start = Some(v);
            }
        } else if let Some(s0) = seg_start.take() {
            runs.push((s0, v - 0.5));
        }
        v += 0.5;
    }
    if let Some(s0) = seg_start {
        runs.push((s0, YARD));
    }
    for &(a, c) in &runs {
        let mid = (a + c) * 0.5;
        let len = c - a;
        for axis in 0..2 {
            let (rx, rz, rsx, rsz) = if axis == 0 { (0.0, mid, 0.12, len) } else { (mid, 0.0, len, 0.12) };
            b.add("picket", Cuboid::new(rsx, 0.1, rsz), t(rx, 0.45, rz));
            b.add("picket", Cuboid::new(rsx, 0.1, rsz), t(rx, 0.85, rz));
            let mut p = a;
            while p <= c {
                let (px, pz) = if axis == 0 { (0.0, p) } else { (p, 0.0) };
                b.add("picket", Cuboid::new(0.14, 1.15, 0.14), t(px, 0.58, pz));
                b.add("snow", Sphere::new(0.1).mesh().uv(6, 4), t(px, 1.18, pz));
                p += 0.55;
            }
            let half = Vec2::new(rsx, rsz) * 0.5 + Vec2::splat(0.05);
            col.blocks.push(Block { min: Vec2::new(rx, rz) - half, max: Vec2::new(rx, rz) + half, h: 1.2 });
        }
    }

    // Forts: an L of snow walls with merlons in each team's corner, flag behind.
    for (i, c) in CORNERS.iter().enumerate() {
        let base = *c * 22.0;
        let inward = -*c; // toward the center
        // Wall facing the center along x, and along z.
        let w1 = Vec2::new(base.x + inward.x * 3.0, base.y);
        let w2 = Vec2::new(base.x, base.y + inward.y * 3.0);
        for (wc, sx, sz) in [(w1, 0.9, 7.0), (w2, 7.0, 0.9)] {
            b.add("snowwall", Cuboid::new(sx, 1.5, sz), t(wc.x, 0.75, wc.y));
            let n = 5;
            for k in 0..n {
                let f = (k as f32 + 0.5) / n as f32 - 0.5;
                let (mx, mz) = if sx < 1.0 { (wc.x, wc.y + f * sz) } else { (wc.x + f * sx, wc.y) };
                b.add("snowwall", Cuboid::new(0.8, 0.45, 0.8), t(mx, 1.72, mz));
            }
            let half = Vec2::new(sx, sz) * 0.5;
            col.blocks.push(Block { min: wc - half, max: wc + half, h: 1.6 });
        }
        // Snowball stack (walk up to it to refill). The flag is spawned by the game.
        let _ = i;
        for k in 0..6 {
            let a = k as f32 * 1.047;
            b.add("snow", Sphere::new(0.22).mesh().uv(10, 6),
                t(base.x + inward.x * 1.6 + a.cos() * 0.4, 0.2, base.y + inward.y * 1.6 + a.sin() * 0.4));
        }
    }

    // Giant pines, the big cover pieces in each yard.
    let pines = [
        (-12.0, 26.0, 3.6, 13.0), (-28.0, 12.0, 3.2, 11.5), (12.0, -26.0, 3.6, 13.0), (28.0, -12.0, 3.2, 11.5),
        (26.0, 28.0, 3.4, 12.5), (11.0, 10.5, 2.6, 9.5), (-26.0, -28.0, 3.4, 12.5), (-10.5, -11.0, 2.6, 9.5),
        (-7.0, 8.0, 2.4, 9.0), (7.5, -7.0, 2.4, 9.0), (30.0, 6.0, 2.6, 10.0), (-30.0, -5.0, 2.6, 10.0),
    ];
    let mut tops: Vec<Batch> = Vec::new();
    for (x, z, r, h) in pines {
        b.add("bark", Cylinder::new(0.55, 2.6), t(x, 1.3, z));
        let mut pb = Batch { meshes: HashMap::new() };
        let tiers = 4;
        for k in 0..tiers {
            let f = k as f32 / tiers as f32;
            let tr = r * (1.0 - f * 0.72);
            let th = (h - 2.0) / tiers as f32 * 1.7;
            let y = 2.0 + (h - 2.0) * f + th * 0.5;
            pb.add("pine", Cone { radius: tr, height: th }.mesh().resolution(18), t(x, y, z));
            // A snow cap on each tier.
            pb.add("snow", Cone { radius: tr * 0.62, height: th * 0.5 }.mesh().resolution(18),
                t(x, y + th * 0.26, z));
        }
        col.pines.push(Pine { at: Vec2::new(x, z), radius: r, height: h });
        tops.push(pb);
    }

    // Snowmen.
    for (x, z, ry) in [(-20.0f32, 6.0f32, 0.4f32), (19.0, -5.0, 2.6), (5.0, 22.0, 3.6), (-4.0, -21.0, 1.0)] {
        b.add("snow", Sphere::new(0.75).mesh().uv(16, 10), t(x, 0.65, z));
        b.add("snow", Sphere::new(0.55).mesh().uv(16, 10), t(x, 1.6, z));
        b.add("snow", Sphere::new(0.4).mesh().uv(16, 10), t(x, 2.35, z));
        let fwd = Vec3::new(ry.sin(), 0.0, ry.cos());
        let side = Vec3::new(fwd.z, 0.0, -fwd.x);
        let head = Vec3::new(x, 2.38, z);
        b.add("carrot", Cone { radius: 0.07, height: 0.4 }.mesh().resolution(8),
            Transform::from_translation(head + fwd * 0.5).with_rotation(Quat::from_rotation_arc(Vec3::Y, fwd)));
        for s in [-1.0f32, 1.0] {
            b.add("coal", Sphere::new(0.05).mesh().uv(6, 4),
                Transform::from_translation(head + fwd * 0.36 + side * 0.13 * s + Vec3::Y * 0.1));
        }
        col.blocks.push(Block { min: Vec2::new(x - 0.6, z - 0.6), max: Vec2::new(x + 0.6, z + 0.6), h: 2.6 });
    }

    // Center trampoline.
    b.add("tramp", Cylinder::new(2.4, 0.08).mesh().resolution(28), t(0.0, 0.55, 0.0));
    b.add("trampframe", Torus::new(2.35, 2.6).mesh().minor_resolution(8).major_resolution(32), t(0.0, 0.55, 0.0));
    for k in 0..6 {
        let a = k as f32 * std::f32::consts::TAU / 6.0;
        b.add("trampframe", Cylinder::new(0.06, 0.55), t(a.cos() * 2.45, 0.27, a.sin() * 2.45));
    }
    col.tramp = Vec3::new(0.0, 0.0, 2.3);

    // Houses ring the block, facing in, with wreaths, icicles and string lights.
    let mut hi = 0usize;
    for side in 0..4 {
        for k in 0..4 {
            let along = -33.0 + k as f32 * 22.0;
            let (x, z, face) = match side {
                0 => (along, -50.0, 0.0f32),
                1 => (along, 50.0, std::f32::consts::PI),
                2 => (-50.0, along, std::f32::consts::FRAC_PI_2),
                _ => (50.0, along, -std::f32::consts::FRAC_PI_2),
            };
            house(&mut b, Transform::from_xyz(x, 0.0, z).with_rotation(Quat::from_rotation_y(face)), hi);
            hi += 1;
        }
    }

    // Lamp posts: one inside each fort, four along the fences. Their warm
    // pools of light switch on for Twilight Lights.
    let mut lamps: Vec<Vec2> = CORNERS.iter().map(|c| *c * 20.5).collect();
    lamps.extend([Vec2::new(0.0, 26.0), Vec2::new(0.0, -26.0), Vec2::new(26.0, 0.0), Vec2::new(-26.0, 0.0)]);
    for l in &lamps {
        b.add("lamppost", Cylinder::new(0.09, 3.4).mesh().resolution(10), t(l.x, 1.7, l.y));
        b.add("lamppost", Cuboid::new(0.55, 0.08, 0.55), t(l.x, 3.42, l.y));
        b.add("window", Cuboid::new(0.42, 0.5, 0.42), t(l.x, 3.7, l.y));
        b.add("lamppost", Cone { radius: 0.4, height: 0.3 }.mesh().resolution(4), t(l.x, 4.1, l.y));
        b.add("snow", Cone { radius: 0.34, height: 0.16 }.mesh().resolution(12), t(l.x, 4.28, l.y));
        commands.spawn((
            Lamp,
            PointLight {
                color: Color::srgb(1.0, 0.72, 0.42),
                intensity: 0.0,
                range: 16.0,
                radius: 0.2,
                shadow_maps_enabled: false,
                ..default()
            },
            Transform::from_xyz(l.x, 3.4, l.y),
        ));
        col.blocks.push(Block { min: *l - Vec2::splat(0.15), max: *l + Vec2::splat(0.15), h: 4.0 });
    }

    // Each pine's branches are their own entity, so the camera can see through
    // a tree that stands between it and the player.
    for (i, pb) in tops.into_iter().enumerate() {
        commands
            .spawn((PineTop(i), Transform::IDENTITY, Visibility::default()))
            .with_children(|c| {
                for (key, mesh) in pb.meshes {
                    c.spawn((Mesh3d(meshes.add(mesh)), MeshMaterial3d(m[key].clone()), Transform::IDENTITY));
                }
            });
    }

    // Spawn one entity per material.
    for (key, mesh) in b.meshes {
        let Some(h) = m.get(key) else { continue };
        commands.spawn((Mesh3d(meshes.add(mesh)), MeshMaterial3d(h.clone()), Transform::IDENTITY));
    }
    commands.insert_resource(col);
}

/// One cottage, built facing +z in local space.
fn house(b: &mut Batch, at: Transform, idx: usize) {
    let w = 11.0 + (idx % 3) as f32;
    let h = 6.5 + (idx % 2) as f32 * 1.5;
    let d = 8.0;
    let wall = ["house0", "house1", "house2", "house3", "house4"][idx % 5];
    let put = |b: &mut Batch, key: &'static str, mesh: Mesh, local: Transform| {
        b.add(key, mesh, at * local);
    };
    put(b, wall, Cuboid::new(w, h, d).into(), t(0.0, h * 0.5, 0.0));
    // Gable roof as an extruded triangle along x, then a snow layer on top.
    let roof_h = 3.2;
    let tri = Triangle2d::new(Vec2::new(-d * 0.5 - 0.6, 0.0), Vec2::new(d * 0.5 + 0.6, 0.0), Vec2::new(0.0, roof_h));
    let roof: Mesh = Extrusion::new(tri, w + 1.0).into();
    put(b, "roof", roof, Transform::from_xyz(0.0, h, 0.0).with_rotation(Quat::from_rotation_y(std::f32::consts::FRAC_PI_2)));
    let tri2 = Triangle2d::new(Vec2::new(-d * 0.5 - 0.7, 0.18), Vec2::new(d * 0.5 + 0.7, 0.18), Vec2::new(0.0, roof_h + 0.3));
    let snow: Mesh = Extrusion::new(tri2, w + 1.2).into();
    put(b, "snow", snow, Transform::from_xyz(0.0, h + 0.05, 0.0)
        .with_rotation(Quat::from_rotation_y(std::f32::consts::FRAC_PI_2))
        .with_scale(Vec3::new(1.0, 1.0, 1.0)));
    // Chimney.
    put(b, "roof", Cuboid::new(0.9, 2.2, 0.9).into(), t(w * 0.3, h + 2.6, -1.0));
    put(b, "snow", Cuboid::new(1.05, 0.2, 1.05).into(), t(w * 0.3, h + 3.75, -1.0));
    // Door, wreath with a red bow.
    let fz = d * 0.5 + 0.02;
    put(b, "door", Cuboid::new(1.5, 2.6, 0.12).into(), t(0.0, 1.3, fz));
    put(b, "wreath", Torus::new(0.22, 0.42).mesh().minor_resolution(8).major_resolution(18).into(),
        Transform::from_xyz(0.0, 2.05, fz + 0.12).with_rotation(Quat::from_rotation_x(std::f32::consts::FRAC_PI_2)));
    put(b, "bow", Sphere::new(0.12).mesh().uv(8, 6), t(0.0, 1.72, fz + 0.16));
    // Warm windows.
    for wx in [-w * 0.3, w * 0.3] {
        put(b, "window", Cuboid::new(1.6, 1.4, 0.1).into(), t(wx, h * 0.5 + 0.2, fz));
        put(b, "picket", Cuboid::new(1.8, 0.14, 0.2).into(), t(wx, h * 0.5 - 0.55, fz + 0.05));
        put(b, "snow", Cuboid::new(1.8, 0.1, 0.3).into(), t(wx, h * 0.5 - 0.45, fz + 0.08));
    }
    // String lights and icicles along the front eave.
    let n = (w / 0.7) as i32;
    for k in 0..=n {
        let x = -w * 0.5 + k as f32 * w / n as f32;
        let sag = ((k as f32 * 0.9).sin()).abs() * 0.12;
        let bulb = ["bulb0", "bulb1", "bulb2", "bulb3"][k as usize % 4];
        put(b, bulb, Sphere::new(0.09).mesh().uv(8, 6), t(x, h - 0.2 - sag, d * 0.5 + 0.55));
        if k % 2 == 0 {
            let len = 0.35 + ((k * 7) % 5) as f32 * 0.12;
            put(b, "ice", Cone { radius: 0.07, height: len }.mesh().resolution(6).build()
                .rotated_by(Quat::from_rotation_x(std::f32::consts::PI)),
                t(x + 0.2, h - 0.05 - len * 0.5, d * 0.5 + 0.62));
        }
    }
}
