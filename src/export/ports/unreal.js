// Generated code is the body of a Custom expression. Unreal supplies
// SheetSampler for a Texture Object input named Sheet.
export function unreal(spec){
  const {id,columns,rows,size,pad,frames,loop,interpolate,atlas}=spec
  const duration=Math.max(.000001,Number(spec.duration)).toFixed(8)
  const shader=`// SPDX-License-Identifier: Apache-2.0
// Eteru-ThreeJS-VFX #${id} · UE5 Custom expression, CMOT Float 4
// Inputs: Sheet (Texture Object), Coords (float2), AgeSeconds (float).
const float frameCount = ${frames}.0;
const float durationSeconds = ${duration};
const float columns = ${columns}.0;
const float2 sheetSize = float2(${columns*size}.0, ${rows*size}.0);
const bool repeatTake = ${!!loop};
const bool blendFrames = ${!!interpolate};
float elapsed = max(AgeSeconds, 0.0) / durationSeconds;
float cursor = repeatTake ? frac(elapsed) * frameCount : saturate(elapsed) * (frameCount - 1.0);
float i = min(floor(cursor), frameCount - 1.0);
float j = repeatTake ? fmod(i + 1.0, frameCount) : min(i + 1.0, frameCount - 1.0);
float2 cellA = float2(fmod(i, columns), floor(i / columns));
float2 cellB = float2(fmod(j, columns), floor(j / columns));
// The first row is at V = 0. Both sides of the tile end at texel centers.
float2 localPixels = ${pad}.5 + saturate(Coords) * ${size-2*pad-1}.0;
float2 uvA = (cellA * ${size}.0 + localPixels) / sheetSize;
float4 a = Texture2DSampleLevel(Sheet, SheetSampler, uvA, 0.0);
if (!blendFrames) return a;
float2 uvB = (cellB * ${size}.0 + localPixels) / sheetSize;
float4 b = Texture2DSampleLevel(Sheet, SheetSampler, uvB, 0.0);
float w = frac(cursor);
float opacity = lerp(a.a, b.a, w);
float3 energy = lerp(a.rgb * a.a, b.rgb * b.a, w);
return float4(energy / max(0.000001, opacity), opacity);
`
  const readme=`# Eteru-ThreeJS-VFX #${id} · Unreal Engine 5

Import the root-level ${atlas} into your project as a color texture with sRGB
and alpha enabled. Use NoMipmaps, Bilinear filtering, Clamp on X and Y, and
preserve the ${columns*size} × ${rows*size} resolution. Choose a compression setting
that preserves all four channels. The material displays a baked view on a quad.

## Material graph

1. Create a Surface material. Choose Translucent blending, Unlit shading and
   Two Sided. Add a Custom expression and choose CMOT Float 4 for Output Type.
2. Add the three case-sensitive inputs below. Paste the contents of effect.hlsl
   into Code, including the final return statement.
3. Route the RGB channels through a Component Mask to Emissive Color. Route
   the A channel through a second Component Mask to Opacity. Leave RGB straight.
4. Assign a material instance to a plane with non-tiled UV0 and face it toward
   your camera. The first frame occupies the top-left tile of the PNG.

| Input | Connection |
| --- | --- |
| Sheet | Texture Object Parameter using the PNG. The name creates SheetSampler. |
| Coords | TextureCoordinate, index 0, U and V tiling both set to 1 |
| AgeSeconds | Scalar Parameter called AgeSeconds, starting at zero |

## Playback

Create a dynamic material instance, retain its reference and set the AgeSeconds
scalar to the seconds since this effect spawned. Reset to zero on replay. A
Sequencer scalar track can provide the same timing. A looping preview can use
the Time node directly. For a one-shot, use the per-instance clock so spawning
late in the scene does not skip the sequence.

One take contains ${frames} frames over ${duration} s. The repeatTake and
blendFrames constants reflect the exported settings. Looping interpolates over
the last-to-first seam. A one-shot stops on the last tile. Frame interpolation
preserves the alpha-weighted energy of translucent highlights.
`
  return [
    {name:'Unreal/effect.hlsl',data:shader},
    {name:'Unreal/README.md',data:readme}
  ]
}
