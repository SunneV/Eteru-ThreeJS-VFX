// Unity's standard mesh UV origin is at the bottom left. The animation
// index uses the top row first, while each cell keeps its UV orientation.
export function unity(spec){
  const {id,columns,rows,size,pad,frames,loop,interpolate,atlas}=spec
  const duration=Math.max(.000001,Number(spec.duration)).toFixed(8)
  const shader=`// SPDX-License-Identifier: Apache-2.0
Shader "Eteru-ThreeJS-VFX/Flipbook ${id}"
{
    Properties
    {
        [MainTexture] [NoScaleOffset] _Atlas ("Atlas", 2D) = "black" {}
        _AgeSeconds ("Age in seconds", Float) = 0.0
        _DurationSeconds ("Duration in seconds", Float) = ${duration}
        [ToggleUI] _Loop ("Loop", Float) = ${loop?'1':'0'}
        [ToggleUI] _Interpolate ("Interpolate frames", Float) = ${interpolate?'1':'0'}
        [HDR] _Tint ("Tint", Color) = (1,1,1,1)
    }
    SubShader
    {
        Tags { "Queue"="Transparent" "RenderType"="Transparent" "RenderPipeline"="UniversalPipeline" }
        Pass
        {
            Name "EteruVfxUnlit"
            Tags { "LightMode"="SRPDefaultUnlit" }
            Blend SrcAlpha OneMinusSrcAlpha, One OneMinusSrcAlpha
            ZWrite Off
            Cull Off

            HLSLPROGRAM
            #pragma target 3.5
            #pragma vertex DrawQuad
            #pragma fragment Playback
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

            TEXTURE2D(_Atlas);
            SAMPLER(sampler_Atlas);
            CBUFFER_START(UnityPerMaterial)
                float4 _Tint;
                float _AgeSeconds;
                float _DurationSeconds;
                float _Loop;
                float _Interpolate;
            CBUFFER_END

            struct Surface {
                float4 clipPos : SV_POSITION;
                float2 uv : TEXCOORD0;
            };

            Surface DrawQuad(float3 local : POSITION, float2 coords : TEXCOORD0)
            {
                Surface output;
                output.clipPos = TransformObjectToHClip(local);
                output.uv = coords;
                return output;
            }

            float4 ReadTile(uint tile, float2 coords)
            {
                uint row = tile / ${columns}u;
                uint column = tile % ${columns}u;
                float2 origin = float2(column, ${rows-1}u - row) * ${size}.0;
                float2 pixel = origin + ${pad}.5 + saturate(coords) * ${size-2*pad-1}.0;
                float2 uv = pixel / float2(${size*columns}.0, ${size*rows}.0);
                return SAMPLE_TEXTURE2D_LOD(_Atlas, sampler_Atlas, uv, 0.0);
            }

            float4 Playback(Surface input) : SV_Target
            {
                float t = max(0.0, _AgeSeconds) / max(0.000001, _DurationSeconds);
                bool repeatTake = _Loop > 0.5;
                float cursor = repeatTake ? frac(t) * ${frames}.0 : saturate(t) * ${frames-1}.0;
                uint i = min((uint)floor(cursor), ${frames-1}u);
                float4 a = ReadTile(i, input.uv);
                if (_Interpolate < 0.5) return a * _Tint;
                uint j = repeatTake ? (i + 1u) % ${frames}u : min(i + 1u, ${frames-1}u);
                float4 b = ReadTile(j, input.uv);
                float w = frac(cursor);
                float opacity = lerp(a.a, b.a, w);
                float3 energy = lerp(a.rgb * a.a, b.rgb * b.a, w);
                return float4(energy / max(0.000001, opacity), opacity) * _Tint;
            }
            ENDHLSL
        }
    }
}
`
  const player=`// SPDX-License-Identifier: Apache-2.0
using UnityEngine;

[DisallowMultipleComponent]
public sealed class EteruVfxPlayer : MonoBehaviour
{
    [SerializeField] Renderer target;
    [SerializeField] bool playing = true;
    [SerializeField, Min(0f)] float speed = 1f;

    static readonly int Age = Shader.PropertyToID("_AgeSeconds");
    static readonly int Duration = Shader.PropertyToID("_DurationSeconds");
    static readonly int Loop = Shader.PropertyToID("_Loop");
    MaterialPropertyBlock block;
    float age;

    void Awake()
    {
        if (!target) target = GetComponent<Renderer>();
        block = new MaterialPropertyBlock();
    }

    public void Seek(float seconds)
    {
        if (!target || !target.sharedMaterial) return;
        var mat = target.sharedMaterial;
        float span = Mathf.Max(0.000001f, mat.GetFloat(Duration));
        age = Mathf.Max(0f, seconds);
        age = mat.GetFloat(Loop) > 0.5f ? Mathf.Repeat(age, span) : Mathf.Min(age, span);
        target.GetPropertyBlock(block);
        block.SetFloat(Age, age);
        target.SetPropertyBlock(block);
    }

    public void Restart()
    {
        Seek(0f);
        playing = true;
    }

    void OnEnable() => Seek(0f);

    void Update()
    {
        if (playing) Seek(age + Time.deltaTime * speed);
    }
}
`
  const readme=`# Eteru-ThreeJS-VFX #${id} · Unity URP

1. Copy effect.shader, EteruVfxPlayer.cs and the root-level ${atlas} into Assets.
   Only one copy of EteruVfxPlayer.cs is needed across all exports.
2. Use a Default 2D texture with sRGB enabled and alpha from input. Keep the
   original ${columns*size} × ${rows*size} resolution, NPOT scaling off, Wrap Mode Clamp,
   Filter Mode Bilinear, no mipmaps and no compression. Use Linear color space.
3. Create a material with Eteru-ThreeJS-VFX/Flipbook ${id} and put the PNG in Atlas.
4. Assign the material to a Quad with standard UV0. Attach EteruVfxPlayer and
   enter Play Mode. Position the plane in front of the camera.

The player writes per-renderer age with a MaterialPropertyBlock. Clear Playing
to drive Seek(seconds) manually. Restart() begins a new take. Alternatively,
animate _AgeSeconds with a custom script and leave the player component off.

The transparent unlit pass uses straight alpha and blends adjacent frames in
premultiplied space. The ${frames} tiles run for ${duration} s. Loop wraps at the
seam. A one-shot holds the last tile. The shader handles the top-first order
of the PNG internally, so leave both the file and mesh UVs unflipped.
`
  return [
    {name:'Unity/effect.shader',data:shader},
    {name:'Unity/EteruVfxPlayer.cs',data:player},
    {name:'Unity/README.md',data:readme}
  ]
}
