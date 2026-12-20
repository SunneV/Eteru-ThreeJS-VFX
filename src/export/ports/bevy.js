// The generated shader uses the same top-left PNG origin as UV0 on a
// Bevy Rectangle. A single uniform block controls instance playback.
export function bevy(spec,legacy=false){
  const {id,columns,rows,frames,atlas}=spec
  const version=legacy?'0.18':'0.20'
  const language=legacy?'WGSL':'WESL'
  const file=legacy?'effect.wgsl':'effect.wesl'
  // Bevy 0.20 passes .wgsl through as plain WGSL. Its imports and
  // material group constant are resolved only for .wesl assets.
  const imports=legacy?'#import bevy_pbr::forward_io::VertexOutput':'import bevy_pbr::render::forward_io::VertexOutput;'
  const group=legacy?'#{MATERIAL_BIND_GROUP}':'constants::MATERIAL_BIND_GROUP'
  const seconds=Number(Math.max(.000001,spec.duration).toPrecision(7))
  const duration=Number.isInteger(seconds)?seconds+'.0':String(seconds)
  const pin=spec.contact
  const shader=flipbookShader(spec,{version,imports,group,pin})
  const demo=exampleApp(spec,{version,file,duration})
  const readme=instructions({id,columns,rows,frames,atlas,version,language,file,duration})
  return [
    {name:'Bevy/'+file,data:shader},
    {name:'Bevy/main.rs',data:demo},
    {name:'Bevy/README.md',data:readme}
  ]
}

function flipbookShader({id,columns,rows,size,pad,frames},{version,imports,group,pin}){
  const playback=pin?`var cursor = select(edge, cycle, looping);
    // The impact tile was sampled at the exact contact, in source seconds.
    let impact = ${pin.cursor.toFixed(7)};
    let tile = ${pin.index}.0;
    if cursor > tile - 1.0 && cursor < tile + 1.0 {
        if cursor <= impact {
            cursor = tile - (impact - cursor) / (impact - tile + 1.0);
        } else {
            cursor = tile + (cursor - impact) / (tile + 1.0 - impact);
        }
    }`:'let cursor = select(edge, cycle, looping);'
  return `// SPDX-License-Identifier: Apache-2.0
// Eteru-ThreeJS-VFX #${id}, Bevy ${version} forward material
${imports}

// age seconds, seconds per take, repeat, interpolate
@group(${group}) @binding(0) var<uniform> playback: vec4<f32>;
@group(${group}) @binding(1) var sheet: texture_2d<f32>;
@group(${group}) @binding(2) var linear_clamp: sampler;

const FRAME_COUNT: u32 = ${frames}u;
const COLUMNS: u32 = ${columns}u;

fn sample_tile(i: u32, coords: vec2<f32>) -> vec4<f32> {
    let tile = vec2<f32>(vec2<u32>(i % COLUMNS, i / COLUMNS));
    // At 1:1 scale rasterized UVs already target the texel centers.
    // Clamp only the half-texel edges so resizing cannot bleed across tiles.
    let side = ${size-2*pad}.0;
    let local = clamp(coords * side, vec2<f32>(0.5), vec2<f32>(side - 0.5));
    let px = tile * ${size}.0 + vec2<f32>(${pad}.0) + local;
    let uv = px / vec2<f32>(${columns*size}.0, ${rows*size}.0);
    return textureSampleLevel(sheet, linear_clamp, uv, 0.0);
}

@fragment
fn fragment(mesh: VertexOutput) -> @location(0) vec4<f32> {
    let elapsed = max(playback.x, 0.0) / max(playback.y, 0.000001);
    let looping = playback.z > 0.5;
    let last = FRAME_COUNT - 1u;
    let edge = min(1.0, elapsed) * f32(last);
    let cycle = fract(elapsed) * f32(FRAME_COUNT);
    ${playback}
    let i = min(u32(floor(cursor)), last);
    let a = sample_tile(i, mesh.uv);
    if playback.w < 0.5 { return a; }
    let j = select(min(i + 1u, last), (i + 1u) % FRAME_COUNT, looping);
    let b = sample_tile(j, mesh.uv);
    let w = fract(cursor);
    let opacity = mix(a.a, b.a, w);
    let energy = mix(a.rgb * a.a, b.rgb * b.a, w);
    // AlphaMode::Blend expects straight color after temporal interpolation.
    return vec4<f32>(energy / max(0.000001, opacity), opacity);
}
`
}

function exampleApp({id,loop,interpolate,atlas},{version,file,duration}){
  return `// SPDX-License-Identifier: Apache-2.0
// Eteru-ThreeJS-VFX #${id} · copy this example to src/main.rs in a Bevy ${version} app.
use bevy::{
    prelude::*,
    reflect::TypePath,
    render::{RenderPlugin, render_resource::AsBindGroup},
    shader::ShaderRef,
};

#[derive(Asset, AsBindGroup, TypePath, Debug, Clone)]
struct Flipbook {
    #[uniform(0)]
    playback: Vec4,
    #[texture(1)]
    #[sampler(2)]
    atlas: Handle<Image>,
}

impl Material for Flipbook {
    fn fragment_shader() -> ShaderRef {
        "${file}".into()
    }
    fn alpha_mode(&self) -> AlphaMode {
        AlphaMode::Blend
    }
}

fn main() {
    App::new()
        // Compile the preview pipeline before playing short one-shots.
        .add_plugins(DefaultPlugins.set(RenderPlugin {
            synchronous_pipeline_compilation: true,
            ..default()
        }))
        .add_plugins(MaterialPlugin::<Flipbook>::default())
        .add_systems(Startup, setup)
        .add_systems(Update, play)
        .run();
}

fn setup(
    mut commands: Commands,
    assets: Res<AssetServer>,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<Flipbook>>,
) {
    let effect = materials.add(Flipbook {
        playback: Vec4::new(0.0, ${duration}, ${loop?'1.0':'0.0'}, ${interpolate?'1.0':'0.0'}),
        atlas: assets.load(${JSON.stringify(atlas)}),
    });
    commands.spawn((
        Mesh3d(meshes.add(Rectangle::new(2.0, 2.0))),
        MeshMaterial3d(effect),
        Transform::default(),
    ));
    commands.spawn((Camera3d::default(), Transform::from_xyz(0.0, 0.0, 3.0)));
}

fn play(
    time: Res<Time>,
    images: Res<Assets<Image>>,
    keys: Res<ButtonInput<KeyCode>>,
    mut materials: ResMut<Assets<Flipbook>>,
) {
    for (_, effect) in materials.iter_mut() {
        if images.get(&effect.atlas).is_none() {
            continue;
        }
        let p = &mut effect.playback;
        let age = p.x + time.delta_secs();
        p.x = if keys.just_pressed(KeyCode::Space) {
            0.0
        } else if p.z > 0.5 {
            age.rem_euclid(p.y)
        } else {
            age.min(p.y)
        };
    }
}
`
}

function instructions({id,columns,rows,frames,atlas,version,language,file,duration}){
  return `# Eteru-ThreeJS-VFX #${id} · Bevy ${version}

The example uses a textured plane with the forward Material pipeline and ${language}.
Its camera and the lighting of the effect were baked during export.

1. Run \`cargo new eteru_vfx_demo\`, then \`cd eteru_vfx_demo\`.
2. Run \`cargo add bevy@${version}\` with default features.
3. Copy \`Bevy/main.rs\` from the ZIP to \`src/main.rs\`. Create an \`assets\` directory.
4. Copy \`Bevy/${file}\` to \`assets/${file}\` and the root-level \`${atlas}\` to \`assets/${atlas}\`.
5. Run \`cargo run\` and press Space to restart. The timer waits for the PNG to load.

The standalone preview compiles pipelines synchronously to keep the first
frames visible. In a game you can warm up the material during loading instead.

## Timing

The texture holds ${frames} frames in ${columns} columns and ${rows} rows. Tiles begin
at the top left. One take lasts ${duration} s. For independent timing, allocate a
separate material for each playback clock. To drive it from a game timeline, omit
the play system and set playback.x to the current age in seconds.

- x is elapsed time, y is the take duration.
- z enables wrapping when greater than 0.5.
- w enables premultiplied temporal interpolation at 0.5 or greater.

Use a mesh with UV0 covering the unit square. Keep the sRGB image and straight
alpha at import. Use linear filtering and leave the padding in place. The shader
reads mip level zero to avoid color bleeding between tiles. For a sprite that
faces a moving camera, rotate the plane to match that camera in your game.
`
}
