// End-to-end native Atelier Eteru (`game-bevy` / `eteru_particle_contract`) converter.
// Translates any `eteru-vfx/1` effect, multi-layer Creative composition (with spatial arrays,
// motion paths, envelopes, beats, and Smart Color Director roles), or scene into:
//   1. `AtelierBevy/effect_stack.ron` (`EffectStack` deserializable by `eteru_particle_contract`)
//   2. `AtelierBevy/spawn_creative_vfx.rs` (ready-to-compile Bevy 0.20 Rust module spawning
//      `ParticleEmitter` stacks, array formations, and deterministic motion path systems)
//   3. `AtelierBevy/creative_recipe.json` (structured cross-engine manifest)
//   4. `AtelierBevy/README.md`
import {hasNativePreset,nativePreset} from './atelierPresets.js'
import {inferColorRole, resolveRolePalette} from '../../core/creativeColor.js'
import {buildRustSpawner,f32,recipeValue,singleLine} from './atelierTracks.js'

// MAX_STACK_LAYERS in eteru_particle_contract. Each stack loads independently.
const stackSize=4

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))

const srgbByteToLinear = b => {
  const c = clamp(b / 255, 0, 1)
  return c < 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

function hexToLinearRgb(hex = '#ff7722') {
  const digits=String(hex).trim().replace(/^#/,'')
  if(!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(digits))throw Error('Atelier palette expects #RGB or #RRGGBB')
  const n=Number.parseInt(digits.length===3?digits.split('').map(c=>c+c).join(''):digits,16)
  return [
    +clamp(srgbByteToLinear((n >> 16) & 255), 0, 1).toFixed(4),
    +clamp(srgbByteToLinear((n >> 8) & 255), 0, 1).toFixed(4),
    +clamp(srgbByteToLinear(n & 255), 0, 1).toFixed(4)
  ]
}

function extractCreativeLayers(doc,settings,warnings,depth=0){
  if(depth>8)throw Error('Components nest deeper than 8 levels')
  if (!doc) {
    return [{
      as: settings.short || 'main',
      rendererType: settings.kind || 'sparks',
      at: [0, 1],
      speed: settings.rate || 1,
      muted: false,
      solo: false,
      colorRole: 'body',
      palette: settings.colors || ['#201438', '#ff7722', '#fff4d0'],
      position: [0, settings.height || 0, 0],
      rotation: [0, 0, 0],
      scale: settings.scale || 1,
      params: settings,
      array: null,
      motion: null,
      envelope: null
    }]
  }

  if (doc.level === 'effect') {
    const rendererType = doc.render?.kind || settings.kind || 'sparks'
    const palette = doc.palette ?? settings.colors ?? ['#201438', '#ff7722', '#fff4d0']
    return [{
      as: doc.name || rendererType,
      rendererType,
      at: [0, 1],
      speed: 1,
      muted: false,
      solo: false,
      colorRole: inferColorRole(rendererType, doc.name || ''),
      palette,
      position: [0, settings.height || 0, 0],
      rotation: [0, 0, 0],
      scale: settings.scale || 1,
      params: doc.render?.params ?? {},
      array: null,
      motion: null,
      envelope: null
    }]
  }

  const rawList = doc.level === 'scene'
    ? (doc.actors ?? []).filter(a => !a.rig)
    : (doc.layers ?? [])
  const hasSolo = rawList.some(l => l.solo)
  const out = []

  for (const item of rawList) {
    const muted = Boolean(item.mute) || (hasSolo && !item.solo)
    if (muted) continue
    const sub = item.effect ?? item.composition
    const rendererType = sub?.render?.kind ?? sub?.layers?.[0]?.effect?.render?.kind ?? 'sparks'
    const role = item.colorRole || inferColorRole(rendererType, item.as)
    const fallbackPal = sub?.palette ?? doc.palette ?? settings.colors ?? ['#201438', '#ff7722', '#fff4d0']
    const palette = (doc.colorDirector && doc.colorDirector.enabled !== false)
      ? resolveRolePalette(doc.colorDirector, role, fallbackPal, rendererType, item.as)
      : fallbackPal
    const pos = item.transform?.position ?? item.position ?? [0, 0, 0]
    const rot = item.transform?.rotation ?? item.rotation ?? [0, 0, 0]
    const rawScale = item.transform?.scale ?? item.scale ?? 1
    if(Array.isArray(rawScale)&&rawScale.some(axis=>axis!==rawScale[0]))
      warnings.add('Non-uniform scale is averaged for native particle layers.')
    const scale = Array.isArray(rawScale) ? (rawScale[0] + rawScale[1] + rawScale[2]) / 3 : (Number(rawScale) || 1)
    if(sub?.level==='composition'){
      const [start,end]=item.at??[0,1]
      const nested=extractCreativeLayers(sub,settings,warnings,depth+1)
      if(item.motion||item.array||item.envelope||item.anchor||rot.some(Boolean)||item.speed&&item.speed!==1)
        warnings.add('Nested timing and transforms are approximate. Parent motion, rotation, anchors and arrays remain in the editable document.')
      for(const child of nested){
        const position=child.position.map((v,i)=>pos[i]+scale*v)
        out.push({...child,as:item.as+'.'+child.as,position,
          at:child.at.map(t=>start+t*(end-start)),scale:clamp(child.scale*scale,.15,5)})
      }
      continue
    }
    if(item.anchor||item.spawn)warnings.add('Actor sockets and projectile schedules require the original scene.')
    out.push({
      as: item.as,
      seed: sub?.seed??doc.seed??1,
      loop: Boolean(sub?.loop),
      rendererType,
      at: item.at ?? [0, 1],
      speed: item.speed ?? 1,
      muted: false,
      solo: Boolean(item.solo),
      colorRole: role === 'auto' ? inferColorRole(rendererType, item.as) : role,
      palette,
      position: pos.slice(0, 3),
      rotation: rot.slice(0, 3),
      scale: clamp(scale, 0.15, 5),
      params: sub?.render?.params ?? {},
      array: item.array ?? null,
      motion: item.motion ?? null,
      envelope: item.envelope ?? null
    })
  }
  if(out.length)return out
  warnings.add('A group with no active effect layers uses the default sparks preview.')
  return [{
    as: 'fallback',
    rendererType: 'sparks',
    at: [0, 1],
    speed: 1,
    muted: false,
    solo: false,
    colorRole: 'body',
    palette: doc.palette ?? ['#201438', '#ff7722', '#fff4d0'],
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: 1,
    params: {},
    array: null,
    motion: null,
    envelope: null
  }]
}

function buildSlotModel(layer, duration) {
  const m = nativePreset(layer.rendererType)
  const isVoid = layer.colorRole === 'void'
  const effectId = isVoid && m.effectId === 'ClassicFire' ? 'CursedFire' : m.effectId
  const blend = isVoid ? 'AlphaBlend' : m.blend
  // primary_rgb takes hot/midtone highlight, secondary_rgb takes shadow/body
  const primaryRgb = isVoid ? hexToLinearRgb(layer.palette[1]) : hexToLinearRgb(layer.palette[2] || layer.palette[1])
  const secondaryRgb = isVoid ? [0.02, 0.015, 0.03] : hexToLinearRgb(layer.palette[0] || layer.palette[1])

  const intensityParam = Number(layer.params?.intensity ?? layer.params?.density ?? 1) || 1
  const radiusParam = Number(layer.params?.radius ?? layer.params?.maxRadius ?? layer.params?.size ?? 0.75) || 0.75
  const winSec = Math.max(0.15, (layer.at[1] - layer.at[0]) * duration)
  const lifetime = clamp(winSec * 0.65, 0.12, 12.0)
  // The target's particle companion approximates the Three.js density field.
  if (layer.rendererType === 'blk-volume-plume') {
    const height = layer.params?.height || layer.params?.rise || 2.6
    m.speed = height * (layer.params?.speed ?? 1) / lifetime
    m.size = radiusParam * 0.43
  }
  const capacity = clamp(Math.round((m.rate * lifetime + (m.burst || 0)) * 1.25), 64, 16384)

  return {
    as: layer.as,
    seed: layer.seed,
    loop: layer.loop,
    effectId,
    enabled: true,
    solo: false,
    weight: clamp(intensityParam, 0.2, 2.5),
    scale: clamp(layer.scale, 0.2, 3.0),
    speed: clamp(layer.speed, 0.1, 3.0),
    offsetYM: clamp(layer.position[1], -2.0, 4.0),
    at: layer.at,
    position: layer.position,
    rotation: layer.rotation,
    array: layer.array,
    motion: layer.motion,
    envelope: layer.envelope,
    recipe: {
      capacity,
      spawn_rate: clamp(m.rate * intensityParam, 0, 8000),
      burst_count: clamp(Math.round((m.burst || 0) * intensityParam), 0, 2048),
      lifetime_s: lifetime,
      particle_size_m: clamp(m.size * layer.scale, 0.02, 6.0),
      size_end_scale: layer.envelope?.scalePreset === 'burst' ? 0.15 : 0.45,
      streak_aspect: clamp(m.streak || 1.2, 1.0, 16.0),
      emitter_shape: m.shape,
      emitter_radius_m: clamp(radiusParam * 0.55, 0.05, 12.0),
      shape_spread: 0.48,
      orient_along_velocity: (m.streak || 1) > 1.8 || Boolean(layer.motion?.orientToPath),
      use_flipbook: Boolean(m.flipbook),
      hanabi_enabled: true,
      speed_mps: clamp(m.speed, -25, 40),
      gravity_y: clamp(m.grav ?? 0.5, -30, 20),
      drag: 0.65,
      turbulence: clamp(Number(layer.params?.turbulence ?? 1.4), 0, 15),
      vortex_tangent: m.shape === 'Helix' || m.shape === 'Ring' ? 3.2 : 0.0,
      vortex_centripetal: m.speed < 0 ? -6.5 : 0.0,
      vortex_lift: m.shape === 'Helix' ? 1.8 : 0.0,
      kill_radius_m: m.speed < 0 ? 0.18 : 0.0,
      home_tether: 0.0,
      jitter_strength: m.effectId === 'Lightning' || m.effectId === 'ElectricArcs' ? 2.4 : 0.15,
      primary_rgb: primaryRgb,
      secondary_rgb: secondaryRgb,
      hdr_intensity: clamp(6.5 * intensityParam, 0.4, 20.0),
      blend_mode: blend,
      noise_scale: 2.2,
      scroll_speed: 1.5,
      swirl_twist: m.shape === 'Helix' ? 4.5 : 2.0,
      suction_speed: m.speed < 0 ? 2.2 : 0.6,
      core_radius: 0.24,
      erosion_edge: 0.42,
      fresnel_power: clamp(m.fresnel ?? 3.0, 0.2, 12.0),
      refraction_strength: clamp(m.refract ?? 0.0, 0.0, 2.0),
      pulse_speed: layer.envelope?.intensityPreset === 'pulse' ? 6.0 : 2.4,
      pulse_power: 1.2,
      hue_shift_deg: 0.0,
      companion: m.companion,
      point_light_hdr: clamp(m.light ?? 0.0, 0.0, 25.0)
    }
  }
}

function formatRecipeRon(recipe,indent){
  const fields=Object.entries(recipe).map(([name,value])=>indent+'    '+name+': '+recipeValue(name,value)+',')
  return 'EffectRecipe(\n'+fields.join('\n')+'\n'+indent+')'
}

function buildPrimaryStackRon(slots, settings:{wind?:number,direction?:number,scale?:number,rate?:number} = {}) {
  const windMps = clamp(Number(settings.wind ?? 0) || 0, -20, 20)
  const windYaw = clamp(Number(settings.direction ?? 0) || 0, -180, 180)
  const layersRon = slots.map(s => `        LayerSlot(
            effect_id: ${s.effectId},
            recipe: ${formatRecipeRon(s.recipe, '            ')},
            enabled: true,
            solo: false,
            weight: ${f32(s.weight)},
            scale: ${f32(s.scale)},
            speed: ${f32(s.speed)},
            offset_y_m: ${f32(s.offsetYM)},
        )`).join(',\n')

  return `EffectStack(
    layers: [
${layersRon}
    ],
    mixer: StackMixer(
        master_intensity: 1.0,
        master_scale: ${f32(clamp(Number(settings.scale ?? 1) || 1, 0.25, 3.0))},
        master_speed: ${f32(clamp(Number(settings.rate ?? 1) || 1, 0.1, 3.0))},
        wind_mps: ${f32(windMps)},
        wind_yaw_deg: ${f32(windYaw)},
        shape_override: PresetDefault,
        blend_override: None,
        quality_tier: 2,
    ),
    paused: false,
    burst_nonce: 0,
)
`
}

export function atelierBevyFiles(doc, settings:{wind?:number,direction?:number,scale?:number,rate?:number,duration?:number,repeat?:boolean,short?:string,id?:number,seed?:number} = {}, spec = null, notes = []) {
  const duration = Math.max(0.2, Number(doc?.duration ?? spec?.duration ?? settings.duration ?? 3.5) || 3.5)
  const loop = Boolean(doc?.loop ?? spec?.loop ?? settings.repeat)
  const title = doc?.name || settings.short || `Preset #${settings.id ?? 0}`
  const seed = Number(doc?.seed ?? settings.seed ?? 1) >>> 0
  const warnings=new Set()
  const layers=extractCreativeLayers(doc,settings,warnings)
  if(layers.some(layer=>!hasNativePreset(layer.rendererType)))
    warnings.add('Unmapped renderers use the generic native particle preset.')
  if(layers.some(layer=>layer.motion||layer.envelope))
    warnings.add('Rust samples motion and envelopes at up to 240 intervals per layer. RON preserves the static recipe.')
  if(layers.some(layer=>layer.envelope?.decayShift))
    warnings.add('Animated palette shifts remain in the editable document.')
  if(layers.some(layer=>layer.array?.count>1||layer.rotation.some(Boolean)||layer.position[0]||layer.position[2]))
    warnings.add('Use the Rust spawner for arrays, rotation and horizontal offsets.')
  if(doc?.timeWarp?.length||doc?.level==='scene')
    warnings.add('Scene direction, actors and time warps are not part of the native particle stack.')
  const slots = layers.map(l => buildSlotModel(l, duration))

  const stacks=[]
  for(let i=0;i<slots.length;i+=stackSize){
    const suffix=i?'_'+(stacks.length+1):''
    stacks.push({name:'AtelierBevy/effect_stack'+suffix+'.ron',data:buildPrimaryStackRon(slots.slice(i,i+stackSize),settings)})
  }
  if(stacks.length>1)warnings.add(slots.length+' layers are split across '+stacks.length+' RON stacks of at most '+stackSize+' layers each.')
  const rust=buildRustSpawner(title,duration,loop,slots,seed)
  notes.push(...warnings)
  const manifest = {
    converter: 'eteru-creative-atelier-bevy/1',
    name: title,
    duration,
    loop,
    seed,
    colorDirector: doc?.colorDirector ?? null,
    beats: doc?.beats ?? [],
    warnings:[...warnings],
    stacks:stacks.map(s=>s.name),
    emitterCount:rust.count,
    layerCount: slots.length,
    layers: slots.map(s => ({
      as: s.as,
      effectId: s.effectId,
      companion: s.recipe.companion,
      shape: s.recipe.emitter_shape,
      blend: s.recipe.blend_mode,
      at: s.at,
      position: s.position,
      arrayCount: s.array?.count ?? 1,
      motionMode: s.motion?.mode ?? 'static'
    }))
  }

  const readme = `# Atelier Eteru Native VFX Package · ${singleLine(title).replace(/[<>]/g,c=>c==='<'?'&lt;':'&gt;')}

This package approximates the VFX Studio effect with native particles in \`game-bevy\`.
Review \`creative_recipe.json\` for the layer order, stack filenames and conversion notes.

## Static recipes

Load \`effect_stack.ron\` and any numbered stacks in manifest order.
Each file holds up to ${stackSize} layers and can be read with \`ron::from_str::<EffectStack>\`.

## Animated playback

Use \`spawn_creative_vfx.rs\` with Bevy 0.20 and \`eteru_particle_contract\`.
Register \`update_creative_vfx\` once in the update schedule.
Call \`spawn_creative_vfx\` for ${rust.count} emitters or \`spawn_creative_vfx_limited\` to cap their count in layer order.
Keep the returned root entity and despawn it when the effect is no longer needed.
${spec ? '\nThe package also contains a baked flipbook with an atlas and a Bevy shader.\n' : ''}
${warnings.size?'\n## Conversion notes\n\n'+[...warnings].map(w=>'- '+w).join('\n')+'\n':''}
`

  const out = [
    stacks[0],
    {name: 'AtelierBevy/spawn_creative_vfx.rs', data: rust.code},
    {name: 'AtelierBevy/creative_recipe.json', data: JSON.stringify(manifest, null, 2)},
    {name: 'AtelierBevy/README.md', data: readme},
    ...stacks.slice(1)
  ]
  if (doc) {
    out.push({name: 'document.vfx.json', data: JSON.stringify(doc, null, 2)})
  }
  return out
}
