//! The look: Feature Film by day (low golden sun that sinks through the match,
//! cool blue shade) and Twilight Lights for the evening round (dusk sky,
//! glowing windows and string lights).

use bevy::anti_alias::fxaa::Fxaa;
use bevy::camera::Exposure;
use bevy::core_pipeline::tonemapping::Tonemapping;
use bevy::light::{CascadeShadowConfigBuilder, DirectionalLightShadowMap, NotShadowCaster, NotShadowReceiver};
use bevy::mesh::VertexAttributeValues;
use bevy::pbr::{DistanceFog, FogFalloff};
use bevy::post_process::bloom::Bloom;
use bevy::prelude::*;
use bevy::camera::Hdr;

use crate::world::{GlowMats, Lamp};

pub struct LookPlugin;

impl Plugin for LookPlugin {
    fn build(&self, app: &mut App) {
        app.insert_resource(ClearColor(Color::srgb(0.55, 0.7, 0.95)))
            .insert_resource(DirectionalLightShadowMap { size: 2048 })
            .insert_resource(Look { mode: 0, quality: 1, day_t: 0.0, dirty: true })
            .add_systems(Startup, setup_look)
            .add_systems(Update, (quality_from_page, apply_look).chain());
    }
}

#[derive(Resource)]
pub struct Look {
    /// 0 = Snow Day (Feature Film), 1 = Twilight Lights.
    pub mode: u32,
    /// 0 = light, 1 = full.
    pub quality: u32,
    /// 0..1 progress through the match: the sun sinks as it rises.
    pub day_t: f32,
    pub dirty: bool,
}

#[derive(Component)]
pub struct MainCam;

#[derive(Component)]
struct Sun;

#[derive(Component)]
struct Sky(u32);

fn sky_mesh(horizon: [f32; 3], zenith: [f32; 3], ground: [f32; 3]) -> Mesh {
    let mut mesh = Sphere::new(320.0).mesh().uv(32, 18);
    let Some(VertexAttributeValues::Float32x3(pos)) = mesh.attribute(Mesh::ATTRIBUTE_POSITION) else {
        return mesh;
    };
    let cols: Vec<[f32; 4]> = pos
        .iter()
        .map(|p| {
            let y = p[1] / 320.0;
            let c = if y >= 0.0 {
                let f = y.powf(0.55);
                [0, 1, 2].map(|i| horizon[i] + (zenith[i] - horizon[i]) * f)
            } else {
                let f = (-y * 4.0).min(1.0);
                [0, 1, 2].map(|i| horizon[i] + (ground[i] - horizon[i]) * f)
            };
            [c[0], c[1], c[2], 1.0]
        })
        .collect();
    mesh.insert_attribute(Mesh::ATTRIBUTE_COLOR, cols);
    mesh
}

fn setup_look(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut mats: ResMut<Assets<StandardMaterial>>,
) {
    commands.spawn((
        MainCam,
        Camera3d::default(),
        Hdr,
        Tonemapping::AcesFitted,
        Exposure { ev100: 12.0 },
        Bloom { intensity: 0.08, ..Bloom::NATURAL },
        Fxaa::default(),
        Msaa::Off,
        DistanceFog {
            color: Color::srgb(0.95, 0.86, 0.78),
            falloff: FogFalloff::Linear { start: 70.0, end: 260.0 },
            ..default()
        },
        Projection::Perspective(PerspectiveProjection { fov: 0.75, far: 900.0, ..default() }),
        Transform::from_xyz(0.0, 22.0, 40.0).looking_at(Vec3::ZERO, Vec3::Y),
    ));

    commands.spawn((
        Sun,
        DirectionalLight {
            color: Color::srgb(1.0, 0.86, 0.66),
            illuminance: 12_000.0,
            shadow_maps_enabled: true,
            ..default()
        },
        CascadeShadowConfigBuilder {
            num_cascades: 1,
            minimum_distance: 0.1,
            maximum_distance: 95.0,
            first_cascade_far_bound: 95.0,
            overlap_proportion: 0.2,
        }
        .build(),
        Transform::default(),
    ));

    let sky_mat = mats.add(StandardMaterial {
        base_color: Color::WHITE,
        unlit: true,
        fog_enabled: false,
        cull_mode: None,
        ..default()
    });
    // Day: warm peach horizon into a clear blue.
    commands.spawn((
        Sky(0),
        Mesh3d(meshes.add(sky_mesh([1.0, 0.84, 0.66], [0.36, 0.58, 0.92], [0.9, 0.86, 0.84]))),
        MeshMaterial3d(sky_mat.clone()),
        Transform::IDENTITY,
        NotShadowCaster,
        NotShadowReceiver,
    ));
    // Twilight: pink-orange glow fading to deep navy.
    commands.spawn((
        Sky(1),
        Mesh3d(meshes.add(sky_mesh([0.98, 0.52, 0.38], [0.05, 0.08, 0.24], [0.2, 0.18, 0.3]))),
        MeshMaterial3d(sky_mat),
        Transform::IDENTITY,
        Visibility::Hidden,
        NotShadowCaster,
        NotShadowReceiver,
    ));
}

/// Light quality (default on phones and tablets): draw at 1 pixel per screen
/// point, no HDR glow, smaller shadows. Full: sharp Retina pixels and bloom.
fn quality_from_page(
    mut commands: Commands,
    mut look: ResMut<Look>,
    cam: Single<Entity, With<MainCam>>,
    mut window: Single<&mut Window>,
) {
    if let Some(q) = crate::take_quality() {
        look.quality = q.min(1);
        look.dirty = true;
        if look.quality == 0 {
            window.resolution.set_scale_factor_override(Some(1.0));
            commands.entity(*cam).remove::<(Hdr, Bloom)>();
        } else {
            window.resolution.set_scale_factor_override(None);
            commands.entity(*cam).insert((Hdr, Bloom { intensity: 0.08, ..Bloom::NATURAL }));
        }
    }
}

fn apply_look(
    mut look: ResMut<Look>,
    mut sun: Single<(&mut DirectionalLight, &mut Transform), With<Sun>>,
    mut cam: Single<(&mut DistanceFog, Option<&mut Bloom>, &mut Exposure), With<MainCam>>,
    mut skies: Query<(&Sky, &mut Visibility)>,
    mut ambient: ResMut<GlobalAmbientLight>,
    mut shadow_map: ResMut<DirectionalLightShadowMap>,
    glow: Option<Res<GlowMats>>,
    mut lamps: Query<&mut PointLight, With<Lamp>>,
    mut mats: ResMut<Assets<StandardMaterial>>,
) {
    let night = look.mode == 1;
    let t = look.day_t.clamp(0.0, 1.0);

    // The sun's path: azimuth from the south-west, sinking through the round.
    let (elev, azim, color, lux) = if night {
        (
            6.0f32.to_radians(),
            -2.3f32,
            Color::srgb(1.0, 0.55, 0.45),
            3_200.0,
        )
    } else {
        let e = 34.0 + (9.0 - 34.0) * t;
        let warm = t;
        (
            e.to_radians(),
            -2.1 - 0.5 * t,
            Color::srgb(1.0, 0.86 - 0.18 * warm, 0.66 - 0.26 * warm),
            13_000.0 - 4_000.0 * t,
        )
    };
    let dir = Vec3::new(azim.cos() * elev.cos(), elev.sin(), azim.sin() * elev.cos());
    sun.1.translation = dir * 60.0;
    sun.1.look_at(Vec3::ZERO, Vec3::Y);
    sun.0.color = color;
    sun.0.illuminance = lux;
    sun.0.shadow_maps_enabled = true;

    if !look.dirty {
        return;
    }
    look.dirty = false;

    shadow_map.size = if look.quality > 0 { 2048 } else { 1024 };
    let (fog, bloom, exposure) = &mut *cam;
    if night {
        ambient.color = Color::srgb(0.6, 0.6, 1.0);
        ambient.brightness = 1_300.0;
        fog.color = Color::srgb(0.5, 0.38, 0.55);
        fog.falloff = FogFalloff::Linear { start: 50.0, end: 230.0 };
        if let Some(b) = bloom.as_mut() { b.intensity = 0.22; }
        exposure.ev100 = 9.2;
    } else {
        ambient.color = Color::srgb(0.48, 0.64, 1.0);
        ambient.brightness = 3_400.0;
        fog.color = Color::srgb(0.98, 0.86, 0.74);
        fog.falloff = FogFalloff::Linear { start: 70.0, end: 260.0 };
        if let Some(b) = bloom.as_mut() { b.intensity = 0.06; }
        exposure.ev100 = 11.4;
    }
    for mut l in &mut lamps {
        l.intensity = if night { 700_000.0 } else { 0.0 };
    }
    for (sky, mut vis) in &mut skies {
        *vis = if sky.0 == look.mode { Visibility::Inherited } else { Visibility::Hidden };
    }
    if let Some(glow) = glow {
        let k = if night { 6.0 } else { 1.0 };
        if let Some(mut m) = mats.get_mut(&glow.windows) {
            m.emissive = LinearRgba::rgb(1.6, 1.0, 0.45) * k;
        }
        let base = [
            LinearRgba::rgb(4.0, 0.6, 0.4),
            LinearRgba::rgb(0.6, 3.0, 0.8),
            LinearRgba::rgb(4.0, 3.0, 0.6),
            LinearRgba::rgb(0.6, 1.4, 4.0),
        ];
        for (h, e) in glow.bulbs.iter().zip(base) {
            if let Some(mut m) = mats.get_mut(h) {
                m.emissive = e * if night { 5.0 } else { 0.8 };
            }
        }
    }
}
