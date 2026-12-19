//! Offscreen Bevy 0.20 material check. The caller supplies the same atlas and
//! WESL used by the Bevy export. No project code or client-supplied scripts run.
use bevy::{
    app::PluginsState,
    asset::AssetPlugin,
    camera::{RenderTarget, ScalingMode},
    core_pipeline::tonemapping::Tonemapping,
    prelude::*,
    reflect::TypePath,
    render::{
        RenderPlugin,
        pipelined_rendering::PipelinedRenderingPlugin,
        render_resource::{AsBindGroup, PollType, TextureFormat},
        renderer::RenderDevice,
        view::screenshot::{Screenshot, ScreenshotCaptured},
    },
    shader::ShaderRef,
    window::ExitCondition,
};
use std::{
    env, fs,
    time::{Duration, Instant},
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
        "effect.wesl".into()
    }
    fn alpha_mode(&self) -> AlphaMode {
        AlphaMode::Blend
    }
}

type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;

fn step(app: &mut App) -> Result<()> {
    app.update();
    app.world()
        .resource::<RenderDevice>()
        .wgpu_device()
        .poll(PollType::Wait {
            submission_index: None,
            timeout: Some(Duration::from_secs(12)),
        })?;
    Ok(())
}

fn render_app() -> Result<App> {
    let mut app = App::new();
    app.add_plugins(
        DefaultPlugins
            .set(WindowPlugin {
                primary_window: None,
                exit_condition: ExitCondition::DontExit,
                ..default()
            })
            .set(AssetPlugin {
                file_path: env::current_dir()?
                    .join("assets")
                    .to_string_lossy()
                    .to_string(),
                ..default()
            })
            .set(RenderPlugin {
                synchronous_pipeline_compilation: true,
                ..default()
            })
            .disable::<PipelinedRenderingPlugin>(),
    )
    .add_plugins(MaterialPlugin::<Flipbook>::default())
    .insert_resource(ClearColor(Color::BLACK));
    let start = Instant::now();
    while app.plugins_state() == PluginsState::Adding {
        if start.elapsed() > Duration::from_secs(30) {
            return Err("Bevy initialization timed out".into());
        }
        bevy::tasks::tick_global_task_pools_on_main_thread();
        std::thread::yield_now();
    }
    app.finish();
    app.cleanup();
    Ok(app)
}

fn main() -> Result<()> {
    let mut args = env::args().skip(1);
    let size: u32 = args.next().ok_or("missing frame size")?.parse()?;
    let span: f32 = args.next().ok_or("missing duration")?.parse()?;
    let looping = args.next().as_deref() == Some("1");
    let interpolate = args.next().as_deref() == Some("1");
    let times = args
        .map(|s| s.parse::<f32>())
        .collect::<std::result::Result<Vec<_>, _>>()?;
    if !(32..=1024).contains(&size)
        || !span.is_finite()
        || span <= 0.0
        || !(1..=16).contains(&times.len())
        || times.iter().any(|t| !t.is_finite() || *t < 0.0)
    {
        return Err("Invalid frame request".into());
    }
    let mut app = render_app()?;
    let world = app.world_mut();
    let assets = world.resource::<AssetServer>().clone();
    let sheet: Handle<Image> = assets.load("atlas.png");
    let shader: Handle<Shader> = assets.load("effect.wesl");
    let target = world
        .resource_mut::<Assets<Image>>()
        .add(Image::new_target_texture(
            size,
            size,
            TextureFormat::Rgba8UnormSrgb,
            None,
        ));
    let effect = world.resource_mut::<Assets<Flipbook>>().add(Flipbook {
        playback: Vec4::new(
            0.0,
            span,
            u8::from(looping) as f32,
            u8::from(interpolate) as f32,
        ),
        atlas: sheet.clone(),
    });
    let plane = world
        .resource_mut::<Assets<Mesh>>()
        .add(Rectangle::new(2.0, 2.0));
    world.spawn((
        Mesh3d(plane),
        MeshMaterial3d(effect.clone()),
        Transform::IDENTITY,
    ));
    world.spawn((
        Camera3d::default(),
        RenderTarget::Image(target.clone().into()),
        Projection::Orthographic(OrthographicProjection {
            scaling_mode: ScalingMode::Fixed {
                width: 2.0,
                height: 2.0,
            },
            ..OrthographicProjection::default_3d()
        }),
        Msaa::Off,
        Tonemapping::None,
        Transform::from_xyz(0.0, 0.0, 2.0),
    ));
    let start = Instant::now();
    while !assets.is_loaded_with_dependencies(&sheet)
        || !assets.is_loaded_with_dependencies(&shader)
    {
        if start.elapsed() > Duration::from_secs(20) {
            return Err("Failed to load atlas or WESL".into());
        }
        step(&mut app)?;
    }
    for _ in 0..6 {
        step(&mut app)?;
    }
    for (index, time) in times.iter().enumerate() {
        app.world_mut()
            .resource_mut::<Assets<Flipbook>>()
            .get_mut(&effect)
            .ok_or("Material unloaded")?
            .playback
            .x = *time;
        step(&mut app)?;
        step(&mut app)?;
        let (send, recv) = std::sync::mpsc::channel();
        app.world_mut()
            .spawn(Screenshot::image(target.clone()))
            .observe(move |event: On<ScreenshotCaptured>| {
                let _ = send.send(event.image.clone());
            });
        let start = Instant::now();
        let image = loop {
            step(&mut app)?;
            if let Ok(frame) = recv.try_recv() {
                break frame;
            }
            if start.elapsed() > Duration::from_secs(10) {
                return Err("GPU readback timed out".into());
            }
        };
        let pixels = image.try_into_dynamic()?.into_rgba8();
        if pixels.dimensions() != (size, size) {
            return Err("Unexpected screenshot dimensions".into());
        }
        fs::write(format!("frame-{index}.rgba"), pixels.as_raw())?;
    }
    Ok(())
}
