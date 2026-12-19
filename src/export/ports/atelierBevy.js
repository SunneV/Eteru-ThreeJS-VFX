// End-to-end native Atelier Eteru (`game-bevy` / `eteru_particle_contract`) converter.
// Translates any `eteru-vfx/1` effect, multi-layer Creative composition (with spatial arrays,
// motion paths, envelopes, beats, and Smart Color Director roles), or scene into:
//   1. `AtelierBevy/effect_stack.ron` (`EffectStack` deserializable by `eteru_particle_contract`)
//   2. `AtelierBevy/spawn_creative_vfx.rs` (ready-to-compile Bevy 0.20 Rust module spawning
//      `ParticleEmitter` stacks, array formations, and deterministic motion path systems)
//   3. `AtelierBevy/creative_recipe.json` (structured cross-engine manifest)
//   4. `AtelierBevy/README.md`
// Uses dictionary lookup by renderer name for clean architecture metrics.
import {inferColorRole, resolveRolePalette} from '../../core/creativeColor.js'
import {resolveArrayInstances} from '../../core/creativeMotion.js'

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))

const srgbByteToLinear = b => {
  const c = clamp(b / 255, 0, 1)
  return c < 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

function hexToLinearRgb(hex = '#ff7722') {
  const clean = String(hex || '#ff7722').replace('#', '')
  const n = parseInt(clean.length === 6 ? clean : 'ff7722', 16)
  return [
    +clamp(srgbByteToLinear((n >> 16) & 255), 0, 1).toFixed(4),
    +clamp(srgbByteToLinear((n >> 8) & 255), 0, 1).toFixed(4),
    +clamp(srgbByteToLinear(n & 255), 0, 1).toFixed(4)
  ]
}

const f32 = n => {
  const v = Number.isFinite(n) ? +Number(n).toFixed(4) : 0
  return Number.isInteger(v) ? `${v}.0` : String(v)
}

const RENDERER_MAP = {
  // The target reproduces only the radiant hit. Actors and animation belong to the game.
  'blk-angelic-strike': {effectId: 'Shockwave', companion: 'ShockwaveRefraction', shape: 'Point', blend: 'Additive', speed: 9.0, rate: 45, burst: 240, size: 0.4, streak: 3.2, light: 14.0},
  'blk-ribbon-slash': {effectId: 'EnergyFlow', companion: 'EnergyStream', shape: 'Ring', blend: 'Additive', speed: 8.5, rate: 320, size: 0.24, streak: 3.2},
  'blk-crescent-wave': {effectId: 'WindGusts', companion: 'WindStream', shape: 'Cone', blend: 'Additive', speed: 12.0, rate: 280, size: 0.3, streak: 3.8},
  'blk-motion-trail': {effectId: 'WindGusts', companion: 'WindStream', shape: 'Cylinder', blend: 'Additive', speed: 6.5, rate: 260, size: 0.2, streak: 4.0},
  'blk-impact-flash': {effectId: 'Shockwave', companion: 'ShockwaveRefraction', shape: 'Point', blend: 'Additive', speed: 9.0, rate: 40, burst: 180, size: 0.34, streak: 2.8, light: 12.0},
  'blk-zoltraak-barrage': {effectId: 'CosmicMagic', companion: 'EnergyStream', shape: 'Cone', blend: 'Additive', speed: 16.0, rate: 340, burst: 64, size: 0.22, streak: 4.5},
  'blk-beam-tube': {effectId: 'EnergyFlow', companion: 'EnergyStream', shape: 'Cylinder', blend: 'Additive', speed: 14.0, rate: 420, size: 0.28, streak: 5.0, light: 10.0},
  'blk-beam-clash': {effectId: 'PlasmaFire', companion: 'EnergyStream', shape: 'SphereSurface', blend: 'Additive', speed: 10.0, rate: 520, size: 0.32, streak: 3.4, light: 14.0},
  'blk-arc-lightning': {effectId: 'Lightning', companion: 'LightningBolt', shape: 'Cylinder', blend: 'Additive', speed: 11.0, rate: 260, burst: 96, size: 0.18, streak: 4.8, light: 11.0},
  'blk-charge-orb': {effectId: 'EnergyImplosion', companion: 'VortexDisk', shape: 'SphereSurface', blend: 'Additive', speed: -3.5, rate: 340, size: 0.22, streak: 1.8, light: 8.5},
  'blk-hex-barrier': {effectId: 'ForceFieldSphere', companion: 'ForceFieldSphere', shape: 'SphereSurface', blend: 'AlphaBlend', speed: 0.8, rate: 120, size: 0.26, streak: 1.2, fresnel: 4.5},
  'blk-runic-ring': {effectId: 'CosmicMagic', companion: 'VortexDisk', shape: 'Ring', blend: 'Additive', speed: 1.6, rate: 220, size: 0.18, streak: 1.4},
  'blk-water-barrier': {effectId: 'WaterfallFoam', companion: 'ForceFieldSphere', shape: 'SphereSurface', blend: 'AlphaBlend', speed: 1.8, rate: 240, size: 0.26, streak: 1.3, refract: 0.45},
  'blk-portal-gate': {effectId: 'Teleportation', companion: 'TeleportColumn', shape: 'Ring', blend: 'Additive', speed: 3.2, rate: 300, size: 0.22, streak: 2.0},
  'blk-spark-burst': {effectId: 'EmbersAsh', companion: 'None', shape: 'Point', blend: 'Additive', speed: 11.5, rate: 60, burst: 220, size: 0.14, streak: 4.2, grav: -9.8},
  'blk-ember-stream': {effectId: 'EmbersAsh', companion: 'None', shape: 'Helix', blend: 'Additive', speed: 2.8, rate: 240, size: 0.14, streak: 1.8, grav: 2.4},
  'blk-fire-stream': {effectId: 'ClassicFire', companion: 'FlamePlume', shape: 'Cone', blend: 'Additive', speed: 7.5, rate: 420, size: 0.34, streak: 2.2, grav: 3.2},
  'blk-volume-plume': {effectId: 'FireSmoke', companion: 'VolumetricPlume', shape: 'SphereVolume', blend: 'AlphaBlend', speed: 2.2, rate: 180, size: 0.65, streak: 1.0, grav: 1.6, flipbook: true},
  'blk-water-splash': {effectId: 'WaterSplash', companion: 'WaterRippleQuad', shape: 'Ring', blend: 'AlphaBlend', speed: 6.4, rate: 120, burst: 160, size: 0.26, streak: 1.8, grav: -9.8},
  'blk-ice-ribbons': {effectId: 'IceFrost', companion: 'CrystalCluster', shape: 'Helix', blend: 'AlphaBlend', speed: 4.2, rate: 240, size: 0.28, streak: 1.6, refract: 0.35},
  'blk-ground-wave': {effectId: 'DustWave', companion: 'VolumetricPlume', shape: 'Ring', blend: 'AlphaBlend', speed: 5.5, rate: 260, burst: 140, size: 0.42, streak: 1.4},
  'blk-ground-crack': {effectId: 'PlasmaFire', companion: 'RibbonArcs', shape: 'Plane', blend: 'Additive', speed: 1.4, rate: 180, burst: 90, size: 0.2, streak: 2.2},
  'blk-crater-burst': {effectId: 'ClassicFire', companion: 'FlamePlume', shape: 'Cone', blend: 'Additive', speed: 9.2, rate: 220, burst: 260, size: 0.38, streak: 2.4, light: 12.0},
  'blk-fracture-debris': {effectId: 'DriftingDust', companion: 'CrystalCluster', shape: 'SphereVolume', blend: 'AlphaBlend', speed: 5.8, rate: 140, burst: 120, size: 0.24, streak: 1.2, grav: -8.5},
  'blk-vortex-singularity': {effectId: 'BlackHole', companion: 'BlackHoleSingularity', shape: 'SphereSurface', blend: 'AlphaBlend', speed: -5.2, rate: 380, size: 0.22, streak: 2.4, refract: 0.85, light: 9.0},
  'blk-shockwave-ring': {effectId: 'Shockwave', companion: 'ShockwaveRefraction', shape: 'Ring', blend: 'Additive', speed: 8.8, rate: 80, burst: 160, size: 0.3, streak: 2.0, refract: 0.65},
  'blk-aura-halo': {effectId: 'EnergyFlow', companion: 'FlamePlume', shape: 'Cylinder', blend: 'Additive', speed: 2.6, rate: 260, size: 0.26, streak: 1.8, grav: 2.0},
  'blk-dust-shaft': {effectId: 'DriftingDust', companion: 'None', shape: 'Cone', blend: 'AlphaBlend', speed: 0.8, rate: 140, size: 0.16, streak: 1.0, grav: -0.3},
  'blk-light-pulse': {effectId: 'CosmicMagic', companion: 'None', shape: 'Point', blend: 'Additive', speed: 2.0, rate: 60, burst: 80, size: 0.28, streak: 1.4, light: 15.0},
  'blk-post-cue': {effectId: 'Shockwave', companion: 'ShockwaveRefraction', shape: 'Point', blend: 'Additive', speed: 6.0, rate: 32, burst: 64, size: 0.3, streak: 1.5},
  'blk-aurora-weave': {effectId: 'CosmicMagic', companion: 'WindStream', shape: 'Helix', blend: 'Additive', speed: 3.0, rate: 240, size: 0.28, streak: 2.6},
  'blk-orbital-helix': {effectId: 'VortexSwirl', companion: 'EnergyStream', shape: 'Helix', blend: 'Additive', speed: 4.2, rate: 280, size: 0.2, streak: 2.8},
  'blk-astral-bloom': {effectId: 'FlowerPetals', companion: 'PetalFlutter', shape: 'Ring', blend: 'Additive', speed: 2.2, rate: 220, size: 0.24, streak: 1.3},
  'blk-crystal-vein': {effectId: 'IceFrost', companion: 'CrystalCluster', shape: 'Ring', blend: 'AlphaBlend', speed: 3.4, rate: 180, burst: 110, size: 0.3, streak: 1.4, refract: 0.4},
  'blk-solar-lensing': {effectId: 'BlackHole', companion: 'BlackHoleSingularity', shape: 'Ring', blend: 'Additive', speed: -4.0, rate: 360, size: 0.24, streak: 2.2, refract: 0.75, light: 13.0},
  'blk-rune-shell': {effectId: 'ForceFieldSphere', companion: 'ForceFieldSphere', shape: 'SphereSurface', blend: 'Additive', speed: 1.2, rate: 180, size: 0.22, streak: 1.2},
  'blk-homing-ribbons': {effectId: 'EnergyFlow', companion: 'EnergyStream', shape: 'Cone', blend: 'Additive', speed: 13.5, rate: 320, size: 0.2, streak: 4.4, light: 7.5},
  'blk-inferno-plume': {effectId: 'ClassicFire', companion: 'FlamePlume', shape: 'Cone', blend: 'Additive', speed: 6.8, rate: 460, size: 0.42, streak: 1.9, grav: 3.5, light: 11.0},
  'blk-water-serpent': {effectId: 'WaterfallFoam', companion: 'WaterCascade', shape: 'Helix', blend: 'AlphaBlend', speed: 5.4, rate: 360, size: 0.32, streak: 1.8, refract: 0.4},
  'blk-twin-vortex': {effectId: 'Cyclone', companion: 'CycloneFunnel', shape: 'Helix', blend: 'Additive', speed: 6.2, rate: 380, size: 0.28, streak: 2.4, light: 8.0},
  'blk-cloud-parting-blast': {effectId: 'PlasmaFire', companion: 'ShockwaveRefraction', shape: 'SphereSurface', blend: 'Additive', speed: 14.0, rate: 320, burst: 420, size: 0.48, streak: 2.8, light: 18.0},
  'blk-butterfly-flower': {effectId: 'Fireflies', companion: 'PetalFlutter', shape: 'SphereVolume', blend: 'Additive', speed: 1.4, rate: 96, size: 0.16, streak: 1.1},
  'blk-aether-loom': {effectId: 'CosmicMagic', companion: 'RibbonArcs', shape: 'Cylinder', blend: 'Additive', speed: 3.8, rate: 280, size: 0.2, streak: 3.4, light: 9.5},
  'blk-chrono-astrolabe': {effectId: 'VortexSwirl', companion: 'CrystalCluster', shape: 'Ring', blend: 'Additive', speed: 2.6, rate: 260, burst: 120, size: 0.24, streak: 2.0, refract: 0.65, light: 10.0},
  'blk-mycelium-bloom': {effectId: 'Fireflies', companion: 'CrystalCluster', shape: 'Ring', blend: 'AlphaBlend', speed: 1.1, rate: 160, size: 0.22, streak: 1.2, grav: 0.5, light: 6.5},
  'blk-ferro-crucible': {effectId: 'PlasmaFire', companion: 'FlamePlume', shape: 'SphereSurface', blend: 'Additive', speed: 8.4, rate: 360, burst: 220, size: 0.32, streak: 2.8, grav: -7.5, light: 13.5},

  // Pack & classic renderer families
  flame: {effectId: 'ClassicFire', companion: 'FlamePlume', shape: 'Cone', blend: 'Additive', speed: 4.5, rate: 320, size: 0.32, grav: 3.0},
  kiln: {effectId: 'PlasmaFire', companion: 'FlamePlume', shape: 'Cone', blend: 'Additive', speed: 5.8, rate: 380, size: 0.35, grav: 3.2, light: 10.0},
  pyre: {effectId: 'ClassicFire', companion: 'FlamePlume', shape: 'Cylinder', blend: 'Additive', speed: 5.0, rate: 340, size: 0.34, grav: 3.0},
  smoke: {effectId: 'SmokeSteam', companion: 'VolumetricPlume', shape: 'SphereVolume', blend: 'AlphaBlend', speed: 1.8, rate: 160, size: 0.58, grav: 1.5, flipbook: true},
  plumes: {effectId: 'FireSmoke', companion: 'VolumetricPlume', shape: 'Cone', blend: 'AlphaBlend', speed: 2.6, rate: 220, size: 0.54, grav: 1.8, flipbook: true},
  mist: {effectId: 'SmokeSteam', companion: 'VolumetricPlume', shape: 'Plane', blend: 'AlphaBlend', speed: 0.9, rate: 150, size: 0.68, grav: 0.4, flipbook: true},
  sparks: {effectId: 'EmbersAsh', companion: 'None', shape: 'Point', blend: 'Additive', speed: 8.5, rate: 220, burst: 120, size: 0.14, streak: 3.6, grav: -6.5},
  bolt: {effectId: 'Lightning', companion: 'LightningBolt', shape: 'Cylinder', blend: 'Additive', speed: 10.0, rate: 220, burst: 80, size: 0.18, streak: 4.4, light: 11.0},
  electric: {effectId: 'ElectricArcs', companion: 'RibbonArcs', shape: 'SphereSurface', blend: 'Additive', speed: 9.2, rate: 280, size: 0.18, streak: 4.0, light: 10.0},
  water: {effectId: 'WaterSplash', companion: 'WaterRippleQuad', shape: 'Ring', blend: 'AlphaBlend', speed: 4.6, rate: 260, size: 0.28},
  current: {effectId: 'WaterfallFoam', companion: 'WaterCascade', shape: 'Helix', blend: 'AlphaBlend', speed: 5.2, rate: 340, size: 0.3, refract: 0.35},
  breaker: {effectId: 'WaterSplash', companion: 'WaterRippleQuad', shape: 'Cone', blend: 'AlphaBlend', speed: 7.4, rate: 240, burst: 180, size: 0.32, grav: -8.5},
  tide: {effectId: 'WaterRipples', companion: 'WaterRippleQuad', shape: 'Ring', blend: 'AlphaBlend', speed: 3.8, rate: 260, size: 0.32},
  splash: {effectId: 'WaterSplash', companion: 'WaterRippleQuad', shape: 'Point', blend: 'AlphaBlend', speed: 6.2, rate: 120, burst: 150, size: 0.26, grav: -9.0},
  waterfall: {effectId: 'WaterfallFoam', companion: 'WaterCascade', shape: 'Plane', blend: 'AlphaBlend', speed: 5.5, rate: 360, size: 0.3},
  ripple: {effectId: 'WaterRipples', companion: 'WaterRippleQuad', shape: 'Ring', blend: 'AlphaBlend', speed: 3.2, rate: 160, size: 0.28},
  snow: {effectId: 'IceFrost', companion: 'CrystalCluster', shape: 'Plane', blend: 'AlphaBlend', speed: 1.6, rate: 200, size: 0.18, grav: -1.8},
  rain: {effectId: 'WaterSplash', companion: 'None', shape: 'Plane', blend: 'AlphaBlend', speed: 9.5, rate: 340, size: 0.14, streak: 5.0, grav: -12.0},
  crystals: {effectId: 'IceFrost', companion: 'CrystalCluster', shape: 'Ring', blend: 'AlphaBlend', speed: 2.8, rate: 180, size: 0.28, refract: 0.4},
  wind: {effectId: 'WindGusts', companion: 'WindStream', shape: 'Cone', blend: 'AlphaBlend', speed: 7.2, rate: 260, size: 0.24, streak: 3.5},
  tempest: {effectId: 'Cyclone', companion: 'CycloneFunnel', shape: 'Helix', blend: 'AlphaBlend', speed: 7.8, rate: 340, size: 0.28, streak: 2.8},
  vortex: {effectId: 'VortexSwirl', companion: 'VortexDisk', shape: 'Helix', blend: 'Additive', speed: 4.8, rate: 300, size: 0.24, streak: 2.4},
  leaves: {effectId: 'FlowerPetals', companion: 'PetalFlutter', shape: 'SphereVolume', blend: 'AlphaBlend', speed: 2.4, rate: 160, size: 0.2, grav: -1.2},
  fireflies: {effectId: 'Fireflies', companion: 'None', shape: 'SphereVolume', blend: 'Additive', speed: 0.9, rate: 110, size: 0.14},
  motes: {effectId: 'DriftingDust', companion: 'None', shape: 'SphereVolume', blend: 'Additive', speed: 0.8, rate: 140, size: 0.14},
  dust: {effectId: 'DustWave', companion: 'VolumetricPlume', shape: 'Ring', blend: 'AlphaBlend', speed: 3.4, rate: 180, size: 0.42},
  shield: {effectId: 'ForceFieldSphere', companion: 'ForceFieldSphere', shape: 'SphereSurface', blend: 'AlphaBlend', speed: 1.0, rate: 150, size: 0.24, fresnel: 4.2},
  bastion: {effectId: 'ForceFieldSphere', companion: 'ForceFieldSphere', shape: 'SphereSurface', blend: 'AlphaBlend', speed: 1.2, rate: 180, size: 0.26, fresnel: 4.6},
  aureole: {effectId: 'ForceFieldSphere', companion: 'ForceFieldSphere', shape: 'SphereSurface', blend: 'Additive', speed: 1.5, rate: 220, size: 0.24, fresnel: 4.0},
  wall: {effectId: 'ForceFieldPlane', companion: 'ForceFieldPlane', shape: 'Plane', blend: 'AlphaBlend', speed: 1.1, rate: 160, size: 0.26},
  portal: {effectId: 'Teleportation', companion: 'TeleportColumn', shape: 'Ring', blend: 'Additive', speed: 3.0, rate: 280, size: 0.22},
  rift: {effectId: 'DimensionRift', companion: 'DimensionSlit', shape: 'Cylinder', blend: 'Additive', speed: 3.6, rate: 300, size: 0.24},
  fracture: {effectId: 'DimensionRift', companion: 'DimensionSlit', shape: 'SphereSurface', blend: 'Additive', speed: 5.2, rate: 320, size: 0.26, refract: 0.55},
  eclipse: {effectId: 'BlackHole', companion: 'BlackHoleSingularity', shape: 'SphereSurface', blend: 'AlphaBlend', speed: -4.2, rate: 340, size: 0.24, refract: 0.75},
  implosion: {effectId: 'EnergyImplosion', companion: 'VortexDisk', shape: 'SphereSurface', blend: 'Additive', speed: -6.0, rate: 320, size: 0.22, streak: 2.5},
  beam: {effectId: 'EnergyFlow', companion: 'EnergyStream', shape: 'Cylinder', blend: 'Additive', speed: 12.5, rate: 380, size: 0.26, streak: 4.5, light: 9.0},
  laser: {effectId: 'EnergyFlow', companion: 'EnergyStream', shape: 'Cylinder', blend: 'Additive', speed: 15.0, rate: 400, size: 0.22, streak: 5.2, light: 10.0},
  judgment: {effectId: 'EnergyFlow', companion: 'EnergyStream', shape: 'Cylinder', blend: 'Additive', speed: 14.0, rate: 440, burst: 200, size: 0.32, streak: 4.6, light: 15.0},
  bolide: {effectId: 'ClassicFire', companion: 'FlamePlume', shape: 'Cone', blend: 'Additive', speed: 11.0, rate: 400, burst: 260, size: 0.38, streak: 2.8, light: 14.0},
  siege: {effectId: 'CosmicMagic', companion: 'EnergyStream', shape: 'Cone', blend: 'Additive', speed: 13.0, rate: 360, burst: 160, size: 0.24, streak: 3.8},
  volley: {effectId: 'CosmicMagic', companion: 'EnergyStream', shape: 'Cone', blend: 'Additive', speed: 14.5, rate: 320, burst: 120, size: 0.22, streak: 4.2},
  conflux: {effectId: 'PlasmaFire', companion: 'EnergyStream', shape: 'SphereSurface', blend: 'Additive', speed: 9.0, rate: 460, size: 0.3, streak: 3.2, light: 13.0},
  blade: {effectId: 'WindGusts', companion: 'WindStream', shape: 'Ring', blend: 'Additive', speed: 10.5, rate: 300, size: 0.26, streak: 3.8},
  slash: {effectId: 'WindGusts', companion: 'WindStream', shape: 'Ring', blend: 'Additive', speed: 9.8, rate: 260, size: 0.24, streak: 3.6},
  cataclysm: {effectId: 'Shockwave', companion: 'ShockwaveRefraction', shape: 'Ring', blend: 'Additive', speed: 11.0, rate: 340, burst: 240, size: 0.36, streak: 2.6, light: 13.0},
  wave: {effectId: 'Shockwave', companion: 'ShockwaveRefraction', shape: 'Ring', blend: 'Additive', speed: 8.2, rate: 180, burst: 140, size: 0.3, refract: 0.5},
  nova: {effectId: 'Shockwave', companion: 'ShockwaveRefraction', shape: 'SphereSurface', blend: 'Additive', speed: 10.0, rate: 120, burst: 260, size: 0.34, light: 14.0},
  burst: {effectId: 'ClassicFire', companion: 'ShockwaveRefraction', shape: 'Point', blend: 'Additive', speed: 9.5, rate: 80, burst: 240, size: 0.3, streak: 2.6, light: 11.0},
  crack: {effectId: 'PlasmaFire', companion: 'RibbonArcs', shape: 'Plane', blend: 'Additive', speed: 1.8, rate: 180, burst: 100, size: 0.22},
  quake: {effectId: 'DustWave', companion: 'VolumetricPlume', shape: 'Ring', blend: 'AlphaBlend', speed: 5.0, rate: 220, burst: 180, size: 0.4},
  shards: {effectId: 'IceFrost', companion: 'CrystalCluster', shape: 'SphereVolume', blend: 'AlphaBlend', speed: 6.5, rate: 140, burst: 140, size: 0.24, grav: -7.5},
  runes: {effectId: 'CosmicMagic', companion: 'VortexDisk', shape: 'Ring', blend: 'Additive', speed: 1.5, rate: 220, size: 0.18},
  stars: {effectId: 'CosmicMagic', companion: 'None', shape: 'SphereVolume', blend: 'Additive', speed: 2.2, rate: 200, size: 0.18},
  curse: {effectId: 'CursedFire', companion: 'FlamePlume', shape: 'Cone', blend: 'AlphaBlend', speed: 4.2, rate: 300, size: 0.32, grav: 2.4}
}

const DEFAULT_MAPPING = {
  effectId: 'CosmicMagic',
  companion: 'VortexDisk',
  shape: 'SphereVolume',
  blend: 'Additive',
  speed: 4.0,
  rate: 240,
  burst: 0,
  size: 0.24,
  streak: 1.6,
  grav: 0.5,
  fresnel: 3.0,
  refract: 0.0,
  light: 4.0,
  flipbook: false
}

function extractCreativeLayers(doc, settings = {}) {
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
    const scale = Array.isArray(rawScale) ? (rawScale[0] + rawScale[1] + rawScale[2]) / 3 : (Number(rawScale) || 1)
    out.push({
      as: item.as,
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
  return out.length ? out : [{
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
  const m = {...DEFAULT_MAPPING, ...(RENDERER_MAP[layer.rendererType] || {})}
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
      burst_count: Math.min(2048, Math.round((m.burst || 0) * intensityParam)),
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
      turbulence: clamp(Number(layer.params?.turbulence ?? 1.4) || 1.4, 0, 15),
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

function formatRecipeRon(r, indent = '            ') {
  return `EffectRecipe(
${indent}    capacity: ${r.capacity},
${indent}    spawn_rate: ${f32(r.spawn_rate)},
${indent}    burst_count: ${r.burst_count},
${indent}    lifetime_s: ${f32(r.lifetime_s)},
${indent}    particle_size_m: ${f32(r.particle_size_m)},
${indent}    size_end_scale: ${f32(r.size_end_scale)},
${indent}    streak_aspect: ${f32(r.streak_aspect)},
${indent}    emitter_shape: ${r.emitter_shape},
${indent}    emitter_radius_m: ${f32(r.emitter_radius_m)},
${indent}    shape_spread: ${f32(r.shape_spread)},
${indent}    orient_along_velocity: ${r.orient_along_velocity},
${indent}    use_flipbook: ${r.use_flipbook},
${indent}    hanabi_enabled: ${r.hanabi_enabled},
${indent}    speed_mps: ${f32(r.speed_mps)},
${indent}    gravity_y: ${f32(r.gravity_y)},
${indent}    drag: ${f32(r.drag)},
${indent}    turbulence: ${f32(r.turbulence)},
${indent}    vortex_tangent: ${f32(r.vortex_tangent)},
${indent}    vortex_centripetal: ${f32(r.vortex_centripetal)},
${indent}    vortex_lift: ${f32(r.vortex_lift)},
${indent}    kill_radius_m: ${f32(r.kill_radius_m)},
${indent}    home_tether: ${f32(r.home_tether)},
${indent}    jitter_strength: ${f32(r.jitter_strength)},
${indent}    primary_rgb: (${f32(r.primary_rgb[0])}, ${f32(r.primary_rgb[1])}, ${f32(r.primary_rgb[2])}),
${indent}    secondary_rgb: (${f32(r.secondary_rgb[0])}, ${f32(r.secondary_rgb[1])}, ${f32(r.secondary_rgb[2])}),
${indent}    hdr_intensity: ${f32(r.hdr_intensity)},
${indent}    blend_mode: ${r.blend_mode},
${indent}    noise_scale: ${f32(r.noise_scale)},
${indent}    scroll_speed: ${f32(r.scroll_speed)},
${indent}    swirl_twist: ${f32(r.swirl_twist)},
${indent}    suction_speed: ${f32(r.suction_speed)},
${indent}    core_radius: ${f32(r.core_radius)},
${indent}    erosion_edge: ${f32(r.erosion_edge)},
${indent}    fresnel_power: ${f32(r.fresnel_power)},
${indent}    refraction_strength: ${f32(r.refraction_strength)},
${indent}    pulse_speed: ${f32(r.pulse_speed)},
${indent}    pulse_power: ${f32(r.pulse_power)},
${indent}    hue_shift_deg: ${f32(r.hue_shift_deg)},
${indent}    companion: ${r.companion},
${indent}    point_light_hdr: ${f32(r.point_light_hdr)},
${indent})`
}

function buildPrimaryStackRon(slots, settings = {}) {
  const topFour = slots.slice(0, 4)
  const windMps = clamp(Number(settings.wind ?? 0) || 0, -20, 20)
  const windYaw = clamp(Number(settings.direction ?? 0) || 0, -180, 180)
  const layersRon = topFour.map(s => `        LayerSlot(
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

function buildRustSpawner(title, duration, loop, slots, seed = 1) {
  const emitterEntries = []
  for (const [idx, s] of slots.entries()) {
    const clones = resolveArrayInstances(s.array, seed + idx * 53)
    for (const cl of clones) {
      const startNorm = clamp(s.at[0] + cl.delayNorm * (s.at[1] - s.at[0]), 0, 0.99)
      const endNorm = clamp(s.at[1], startNorm + 0.01, 1.0)
      const pos = [
        s.position[0] + cl.offset[0],
        s.position[1] + cl.offset[1],
        s.position[2] + cl.offset[2]
      ]
      const toPos = s.motion && s.motion.mode !== 'static' && Array.isArray(s.motion.to)
        ? [s.motion.to[0] + cl.offset[0], s.motion.to[1] + cl.offset[1], s.motion.to[2] + cl.offset[2]]
        : pos
      emitterEntries.push({
        label: `${s.as}_${cl.index}`,
        slot: s,
        startSec: startNorm * duration,
        endSec: endNorm * duration,
        from: pos,
        to: toPos,
        arcHeight: Number(s.motion?.arcHeight ?? 0) || 0,
        scaleMul: cl.scaleMul,
        weightMul: cl.intensityMul
      })
    }
  }

  const slotBuilders = emitterEntries.map((entry, idx) => {
    const r = entry.slot.recipe
    return `    // Layer ${idx + 1}: ${entry.label} (${entry.slot.effectId} + ${r.companion})
    {
        let mut slot = LayerSlot::from_preset(EffectId::${entry.slot.effectId});
        slot.weight = ${f32(clamp(entry.slot.weight * entry.weightMul, 0.05, 2.5))};
        slot.scale = ${f32(clamp(entry.slot.scale * entry.scaleMul, 0.2, 3.0))};
        slot.speed = ${f32(entry.slot.speed)};
        slot.offset_y_m = 0.0;
        slot.recipe.capacity = ${r.capacity};
        slot.recipe.spawn_rate = ${f32(r.spawn_rate)};
        slot.recipe.burst_count = ${r.burst_count};
        slot.recipe.lifetime_s = ${f32(r.lifetime_s)};
        slot.recipe.particle_size_m = ${f32(r.particle_size_m)};
        slot.recipe.streak_aspect = ${f32(r.streak_aspect)};
        slot.recipe.emitter_shape = EmitterShape::${r.emitter_shape};
        slot.recipe.emitter_radius_m = ${f32(r.emitter_radius_m)};
        slot.recipe.speed_mps = ${f32(r.speed_mps)};
        slot.recipe.gravity_y = ${f32(r.gravity_y)};
        slot.recipe.primary_rgb = [${f32(r.primary_rgb[0])}, ${f32(r.primary_rgb[1])}, ${f32(r.primary_rgb[2])}];
        slot.recipe.secondary_rgb = [${f32(r.secondary_rgb[0])}, ${f32(r.secondary_rgb[1])}, ${f32(r.secondary_rgb[2])}];
        slot.recipe.hdr_intensity = ${f32(r.hdr_intensity)};
        slot.recipe.blend_mode = BlendKind::${r.blend_mode};
        slot.recipe.companion = CompanionPass::${r.companion};
        slot.recipe.point_light_hdr = ${f32(r.point_light_hdr)};
        let stack = EffectStack {
            layers: vec![slot.sanitized()],
            mixer: StackMixer::default(),
            paused: false,
            burst_nonce: 0,
        };
        commands.entity(root).with_children(|parent| {
            parent.spawn((
                Transform::from_xyz(${f32(entry.from[0])}, ${f32(entry.from[1])}, ${f32(entry.from[2])}),
                ParticleEmitter::custom(stack),
                CreativeLayerTrack {
                    start_s: ${f32(entry.startSec)},
                    end_s: ${f32(entry.endSec)},
                    from: Vec3::new(${f32(entry.from[0])}, ${f32(entry.from[1])}, ${f32(entry.from[2])}),
                    to: Vec3::new(${f32(entry.to[0])}, ${f32(entry.to[1])}, ${f32(entry.to[2])}),
                    arc_height: ${f32(entry.arcHeight)},
                },
            ));
        });
    }`
  }).join('\n')

  return `// SPDX-License-Identifier: Apache-2.0
// Generated by Eteru-ThreeJS-VFX Creative Converter for Atelier Eteru (game-bevy · Bevy 0.20)
// Composition: ${title} · Duration: ${f32(duration)} s · Emitters: ${emitterEntries.length}

use bevy::prelude::*;
use eteru_particle_contract::{
    BlendKind, CompanionPass, EffectId, EffectStack, EmitterShape, LayerSlot, ParticleEmitter,
    StackMixer,
};

#[derive(Component, Clone, Copy, Debug)]
pub struct CreativeVfxClock {
    pub elapsed_s: f32,
    pub duration_s: f32,
    pub looping: bool,
}

#[derive(Component, Clone, Copy, Debug)]
pub struct CreativeLayerTrack {
    pub start_s: f32,
    pub end_s: f32,
    pub from: Vec3,
    pub to: Vec3,
    pub arc_height: f32,
}

/// Spawns the complete multi-layer Creative VFX hierarchy into \`game-bevy\`.
pub fn spawn_creative_vfx(commands: &mut Commands, origin: Transform) -> Entity {
    let root = commands
        .spawn((
            origin,
            Visibility::default(),
            CreativeVfxClock {
                elapsed_s: 0.0,
                duration_s: ${f32(duration)},
                looping: ${Boolean(loop)},
            },
        ))
        .id();
${slotBuilders}
    root
}

/// Advances timed activation windows and analytic 3D trajectories for spawned Creative layers.
pub fn update_creative_vfx(
    time: Res<Time>,
    mut roots: Query<(&mut CreativeVfxClock, &Children)>,
    mut tracks: Query<(&CreativeLayerTrack, &mut Transform, &mut ParticleEmitter)>,
) {
    let dt = time.delta_secs();
    for (mut clock, children) in &mut roots {
        clock.elapsed_s += dt;
        let t = if clock.looping {
            clock.elapsed_s.rem_euclid(clock.duration_s.max(0.05))
        } else {
            clock.elapsed_s.min(clock.duration_s)
        };
        for child in children.iter() {
            if let Ok((track, mut transform, mut emitter)) = tracks.get_mut(child) {
                let active = t >= track.start_s && t <= track.end_s;
                emitter.stack.paused = !active;
                if active {
                    let span = (track.end_s - track.start_s).max(1e-4);
                    let u = ((t - track.start_s) / span).clamp(0.0, 1.0);
                    let s = u * u * (3.0 - 2.0 * u);
                    let mut pos = track.from.lerp(track.to, s);
                    pos.y += 4.0 * s * (1.0 - s) * track.arc_height;
                    transform.translation = pos;
                }
            }
        }
    }
}
`
}

export function atelierBevyFiles(doc, settings = {}, spec = null) {
  const duration = Math.max(0.2, Number(doc?.duration ?? spec?.duration ?? settings.duration ?? 3.5) || 3.5)
  const loop = Boolean(doc?.loop ?? spec?.loop ?? settings.repeat)
  const title = doc?.name || settings.short || `Preset #${settings.id ?? 0}`
  const seed = Number(doc?.seed ?? settings.seed ?? 1) >>> 0
  const layers = extractCreativeLayers(doc, settings)
  const slots = layers.map(l => buildSlotModel(l, duration))

  const ron = buildPrimaryStackRon(slots, settings)
  const rust = buildRustSpawner(title, duration, loop, slots, seed)
  const manifest = {
    converter: 'eteru-creative-atelier-bevy/1',
    name: title,
    duration,
    loop,
    seed,
    colorDirector: doc?.colorDirector ?? null,
    beats: doc?.beats ?? [],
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

  const readme = `# Atelier Eteru Native VFX Package · ${title}

This directory contains native GPU particle recipes for \`game-bevy\` (\`eteru_particle_contract\` + \`eteru_particle_fx\`),
converted end-to-end from **VFX Studio Creative**:

- \`AtelierBevy/effect_stack.ron\` — Primary up-to-4-layer \`EffectStack\` ready for \`ron::from_str::<EffectStack>\` in \`eteru_particle_room\` or asset packs.
- \`AtelierBevy/spawn_creative_vfx.rs\` — Complete Bevy 0.20 Rust module spawning every Creative layer, spatial cloner (\`array\`), timing window (\`at\`), Smart Color Director linear RGB palette, and analytic 3D trajectory (\`motion\`).
- \`AtelierBevy/creative_recipe.json\` — Full cross-engine metadata manifest.
${spec ? `- \`Bevy/effect.wesl\` + \`atlas.png\` — Pixel-exact baked flipbook shader companion.` : ''}
`

  const out = [
    {name: 'AtelierBevy/effect_stack.ron', data: ron},
    {name: 'AtelierBevy/spawn_creative_vfx.rs', data: rust},
    {name: 'AtelierBevy/creative_recipe.json', data: JSON.stringify(manifest, null, 2)},
    {name: 'AtelierBevy/README.md', data: readme}
  ]
  if (doc) {
    out.push({name: 'document.vfx.json', data: JSON.stringify(doc, null, 2)})
  }
  return out
}
