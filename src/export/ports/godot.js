// Explicit per-instance age gives scrubbing, pause and restart without
// depending on the engine-wide TIME clock or its rollover.
export function godot(spec){
  const {id,columns,rows,size,pad,frames,loop,interpolate,atlas}=spec
  const duration=Math.max(.000001,Number(spec.duration)).toFixed(8)
  const shader=`// SPDX-License-Identifier: Apache-2.0
// Eteru-ThreeJS-VFX #${id} · Godot 4.x
shader_type spatial;
render_mode unshaded, cull_disabled, blend_mix, depth_draw_never, shadows_disabled;

uniform sampler2D atlas : source_color, filter_linear, repeat_disable;
uniform float age_seconds = 0.0;
uniform float duration_seconds = ${duration};
uniform bool looping = ${!!loop};
uniform bool interpolate_frames = ${!!interpolate};

const int FRAME_COUNT = ${frames};
const int COLUMNS = ${columns};

vec4 sample_tile(int index, vec2 coords) {
    vec2 cell = vec2(float(index % COLUMNS), float(index / COLUMNS));
    vec2 local = clamp(coords, vec2(0.0), vec2(1.0));
    vec2 px = cell * ${size}.0 + vec2(${pad}.5) + local * ${size-2*pad-1}.0;
    return textureLod(atlas, px / vec2(${columns*size}.0, ${rows*size}.0), 0.0);
}

void fragment() {
    float elapsed = max(age_seconds, 0.0) / max(0.000001, duration_seconds);
    int last = FRAME_COUNT - 1;
    float cursor = looping ? fract(elapsed) * float(FRAME_COUNT) : min(elapsed, 1.0) * float(last);
    int i = min(int(floor(cursor)), last);
    vec4 result = sample_tile(i, UV);
    if (interpolate_frames) {
        int j = looping ? (i + 1) % FRAME_COUNT : min(i + 1, last);
        vec4 next = sample_tile(j, UV);
        float w = fract(cursor);
        float opacity = mix(result.a, next.a, w);
        vec3 energy = mix(result.rgb * result.a, next.rgb * next.a, w);
        result = vec4(energy / max(0.000001, opacity), opacity);
    }
    ALBEDO = result.rgb;
    ALPHA = result.a;
}
`
  const driver=`# SPDX-License-Identifier: Apache-2.0
# Attach this to a MeshInstance3D with a QuadMesh and a ShaderMaterial.
extends MeshInstance3D

@export var speed := 1.0
@export var playing := true
var age := 0.0
var effect: ShaderMaterial

func _ready() -> void:
    var source := get_active_material(0) as ShaderMaterial
    if source == null:
        push_error("Assign the Eteru-ThreeJS-VFX ShaderMaterial to this QuadMesh first.")
        set_process(false)
        return
    effect = source.duplicate() as ShaderMaterial
    material_override = effect
    seek(age)

func seek(seconds: float) -> void:
    age = maxf(0.0, seconds)
    if effect != null:
        var span := maxf(0.000001, float(effect.get_shader_parameter("duration_seconds")))
        if effect.get_shader_parameter("looping"):
            age = fposmod(age, span)
        else:
            age = minf(age, span)
        effect.set_shader_parameter("age_seconds", age)

func restart() -> void:
    seek(0.0)
    playing = true

func _process(delta: float) -> void:
    if playing:
        seek(age + delta * speed)
`
  const readme=`# Eteru-ThreeJS-VFX #${id} · Godot 4.x

1. Place effect.gdshader, play.gd and the root-level ${atlas} in your Godot project.
2. Use a MeshInstance3D with a QuadMesh. Set Material Override to a new ShaderMaterial.
3. Assign effect.gdshader to the material and ${atlas} to its Atlas parameter.
4. Attach play.gd to the MeshInstance3D. Put a Camera3D in front of the quad and run the scene.

The script duplicates the material so each instance owns its clock. Set playing
to false for pause, call seek(seconds) for a timeline, and restart() for replay.
You can also animate the age_seconds uniform directly without the script.
A take lasts ${duration} s. Looping wraps the last tile into the first. A one-shot
holds the last tile. Interpolate Frames blends temporal samples in premultiplied
space and restores straight color before the blend_mix stage.

The plane shows a baked view of the effect. Use the original texture resolution
(${columns*size} × ${rows*size} px), lossless import, sRGB color, straight alpha and no mipmaps.
Keep the ${pad} px per-edge gutter. All ${frames} frames are read left-to-right, top-to-bottom.
You can turn off shadow casting on the MeshInstance3D for a floating light effect.
`
  return [
    {name:'Godot/effect.gdshader',data:shader},
    {name:'Godot/play.gd',data:driver},
    {name:'Godot/README.md',data:readme}
  ]
}
