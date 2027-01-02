import * as T from 'three'
import {generator} from '../src/shared/random.js'

// Copy this file to src/packs/fireweed/index.ts, change the generator import
// to '../../shared/random.js', and split the descriptors into lightweight
// pack.ts and Three.js runtime.ts. Keep .js in ESM import specifiers.
// docs/EXTENDING.md lists every field:
//
// --- src/packs/fireweed/pack.js (light, no Three.js) ---
// import {defineKind,definePack} from '../../core/registry.js'
// import {fireweedCatalog} from './index.js'
//
// export default definePack({key:'fireweed',label:'Fireweed',catalog:fireweedCatalog,
//   kinds:[defineKind({kind:'fireweed',
//     phases:[[0,'Charge'],[.18,'Build-up'],[.43,'Release'],[.77,'Dissipation']],
//     params:{windDrift:{type:'number',minimum:0,maximum:2,default:1,description:'Wind scatter multiplier.'}},
//     interface:{inputs:{windDrift:{type:'number',min:0,max:2,default:1,bind:['render.params.windDrift']}},
//       anchors:{origin:[0,0,0]},events:[{at:0.43,type:'blast',power:0.6}],actions:['start','stop','fade']},
//     controls:{measure:'field'},search:{tags:'seeds wind dusk',families:['elements']}})]})
//
// --- src/packs/fireweed/runtime.js (Three.js runtime) ---
// import {definePackRuntime,defineRuntime} from '../../core/registry.js'
// import {fireweed} from './index.js'
//
// export default definePackRuntime({key:'fireweed',
//   kinds:[defineRuntime({kind:'fireweed',render:fireweed,camera:{rig:'particles'},look:{glow:2}})]})
//
// Append `fireweed/pack.js` to src/packs/index.js and `fireweed/runtime.js` to
// src/packs/runtime.js, then lock the new IDs with `node scripts/ids.mjs --append`.
// Use the next available ID (4931 after the Watercolor Grove). The value of `cat`
// is the category key, the slug of the pack label. Every field in a record must
// belong to the adapter header or the kind's declared `params` schema (`recordKeys`
// ratchet = 0). Shared code (src/shared/random.js) is imported, not copied.
export function fireweedCatalog() {
  return [{
    id: 4931, cat: 'fireweed', kind: 'fireweed', variant: 0,
    short: 'Dusk Seeds',
    name: 'Two streams of seeds converge above the ground and scatter on the wind.',
    inspiration: 'Originals', element: 'Nature', scaleTag: 'medium',
    colors: ['#353381', '#41dfc4', '#ffe9a1'],
    mods: [], size: 1, energy: 1, windDrift: 1, duration: 3.8, loop: false,
    phases: [[0, 'Charge'], [0.18, 'Build-up'], [0.43, 'Release'], [0.77, 'Dissipation']]
  }]
}

// A single instanced mesh, no per-frame allocation, no per-ID conditionals.
// The engine has already adjusted r.density and r.colors for style and LOD.
export function fireweed(group, r) {
  const toon = r.style === 'toon'
  const natural = r.style === 'natural'
  const stylized = r.style === 'stylized'
  const count = Math.max(8, Math.round(160 * r.density))
  const width = toon ? 0.094 : stylized ? 0.078 : natural ? 0.043 : 0.055
  const windDrift = r.windDrift ?? 1
  const detail = r.lod === 0 && !toon ? 1 : 0
  const geometry = new T.OctahedronGeometry(1, detail)
  const material = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: natural || toon ? T.NormalBlending : T.AdditiveBlending
  })
  const seeds = new T.InstancedMesh(geometry, material, count)
  seeds.name = 'Fireweed'
  seeds.instanceMatrix.setUsage(T.DynamicDrawUsage)
  seeds.frustumCulled = false
  group.add(seeds)

  // A fixed seed preserves the trajectories of surviving particles at lower LOD.
  const random = generator(r.seed)
  const palette = r.colors.map(hex => new T.Color(hex))
  const data = Array.from({length: count}, (_, i) => {
    const color = palette[i % 3].clone()
    if (r.style === 'cinematic') color.multiplyScalar(1.9)
    seeds.setColorAt(i, color)
    return {
      start: random() * 0.18,
      branch: (i % 2) * Math.PI + random() * 0.19,
      angle: random() * 2 * Math.PI,
      speed: 0.8 + random() * 0.6,
      weight: 0.5 + random() * 0.8
    }
  })

  const pose = new T.Object3D()
  const smooth = T.MathUtils.smoothstep
  return (time, wx = 0, wz = 0) => {
    const phase = T.MathUtils.clamp(time / r.duration, 0, 1)
    const release = Math.max(0, (phase - 0.43) / 0.57)
    const fade = 1 - smooth(phase, 0.77, 1)
    material.opacity = fade
    for (let i = 0; i < count; i++) {
      const s = data[i]
      const rise = smooth(phase, s.start, 0.43)
      const theta = s.branch + 7 * rise
      const radius = 1.65 * (1 - rise)
      const scatter = release * s.speed
      const drift = 0.18 * windDrift * release * release
      const lateral = 2.4 * scatter + 0.18 * r.turbulence * Math.sin(9 * scatter)
      pose.position.set(
        radius * Math.cos(theta) + lateral * Math.cos(s.angle) + drift * wx,
        0.1 + rise * 2.2 + 4.8 * scatter - 7.4 * s.weight * release * release,
        radius * Math.sin(theta) + lateral * Math.sin(s.angle) + drift * wz
      )
      pose.position.y = Math.max(0.06, pose.position.y)
      const size = width * s.weight * smooth(phase, s.start, s.start + 0.07) * fade
      pose.scale.set(size, size * (2.7 - 1.5 * release), size)
      pose.rotation.set(2 * scatter, theta, s.angle + 6 * scatter)
      pose.updateMatrix()
      seeds.setMatrixAt(i, pose.matrix)
    }
    seeds.instanceMatrix.needsUpdate = true
  }
}
