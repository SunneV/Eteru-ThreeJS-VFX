import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdir, readFile, rm, writeFile} from 'node:fs/promises'
import {readFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {inflateRawSync} from 'node:zlib'
import {build} from 'esbuild'
import {parseHTML} from 'linkedom'
import '../src/runtime.js'
import * as api from '../src/api/index.js'
import {BLOCK_CATALOG} from '../src/blocks/catalog.js'
import {effects} from '../src/catalog/collection.js'
import {
  CREATIVE_BLOCK_GROUPS,
  combatToCreativeDoc,
  createBlankCreativeDoc,
  createBlockLayer,
  createPresetLayer,
  ensureCreativeComposition,
  presetToCreativeDoc,
  unpackLayerToBlocks
} from '../src/catalog/creativeConvert.js'
import {
  COLOR_ROLES,
  CREATIVE_THEMES,
  DIRECTOR_MODES,
  evolvePaletteAt,
  extractDirectorFromPixels,
  generateColorVariations,
  inferColorRole,
  normalizeColorDirector,
  resolveRolePalette,
  stageMoodDirector
} from '../src/core/creativeColor.js'
import {
  ARRAY_PATTERNS,
  ENVELOPE_PRESETS,
  MOTION_MODES,
  evalEnvelope,
  evalMotionAt,
  resolveArrayInstances,
  sampleMotionCurve
} from '../src/core/creativeMotion.js'
import {checkSeekDeterminism} from '../src/engine/debugGizmos.js'
import {createCreativeGizmos} from '../src/engine/creativeGizmos.js'
import {decodeDocHash, encodeDocHash} from '../src/ui/liveBridge.js'

const root = fileURLToPath(new URL('../', import.meta.url))

function readZip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const out = new Map()
  for (let at = 0; at + 30 <= bytes.byteLength && view.getUint32(at, true) === 0x04034b50;) {
    const method = view.getUint16(at + 8, true)
    const size = view.getUint32(at + 18, true)
    const n = view.getUint16(at + 26, true)
    const extra = view.getUint16(at + 28, true)
    const name = new TextDecoder().decode(bytes.subarray(at + 30, at + 30 + n))
    const data = bytes.subarray(at + 30 + n + extra, at + 30 + n + extra + size)
    out.set(name, method === 8 ? new Uint8Array(inflateRawSync(data)) : data)
    at += 30 + n + extra + size
  }
  return out
}

const decodeText = bytes => typeof bytes === 'string' ? bytes : new TextDecoder().decode(bytes)

const fakeFrames = async ({times, width, height}) => times.map((t, i) => {
  const data = new Uint8Array(width * height * 4)
  for (let p = 0; p < width * height; p++) {
    const x = p % width, y = Math.floor(p / width)
    data.set([(x * 9 + i * 29) & 255, (y * 7 + Math.round(t * 35)) & 255, (x ^ y) & 255, 255], p * 4)
  }
  return {width, height, data}
})

test('OKLCH Smart Color Director resolves semantic roles, themes, lifetime cooling, and pixel extraction', () => {
  assert.equal(CREATIVE_THEMES.length, 28)
  for (const theme of CREATIVE_THEMES) {
    const d = normalizeColorDirector(theme, theme.palette)
    assert.ok(DIRECTOR_MODES.includes(d.mode))
    for (const role of COLOR_ROLES) {
      const pal = resolveRolePalette(d, role, ['#112233', '#445566', '#778899'], 'blk-charge-orb', 'orb')
      assert.equal(pal.length, 3, `${theme.key}:${role}`)
      for (const hex of pal) assert.match(hex, /^#[0-9a-f]{6}$/i)
    }
  }

  // Locked role preserves exact fallback palette untouched
  const locked = resolveRolePalette({enabled: true, mode: 'duotone', primaryHue: 180}, 'locked', ['#123456', '#abcdef', '#fedcba'])
  assert.deepEqual(locked, ['#123456', '#abcdef', '#fedcba'])

  // Semantic role inference
  assert.equal(inferColorRole('blk-vortex-singularity', 'abyss'), 'void')
  assert.equal(inferColorRole('blk-volume-plume', 'ash-smoke'), 'smoke')
  assert.equal(inferColorRole('blk-runic-ring', 'cast-seal'), 'accent')
  assert.equal(inferColorRole('blk-charge-orb', 'solar-core'), 'core')

  // Color-over-lifetime cooling shifts palette deterministically
  const basePal = ['#2e0d08', '#ff6a1a', '#fff6b8']
  assert.deepEqual(evolvePaletteAt(basePal, 0, 0), basePal)
  const cooled = evolvePaletteAt(basePal, 0.85, 0.45)
  assert.equal(cooled.length, 3)
  assert.notDeepEqual(cooled, basePal)

  // Variations & Stage mood matching
  const vars = generateColorVariations({mode: 'duotone', primaryHue: 28, accentHue: 196}, basePal)
  assert.equal(vars.length, 6)
  for (const v of vars) assert.equal(v.swatches.length, 4)
  for (const mood of ['night', 'dusk', 'day', 'slate', 'studio', 'dungeon-hall', 'meadow-aqueduct']) {
    const sm = stageMoodDirector(mood)
    assert.equal(sm.palette.length, 3)
  }

  // Reference image RGBA pixel palette extractor finds dominant + secondary accent hues
  const w = 32, h = 32
  const rgba = new Uint8Array(w * h * 4)
  for (let i = 0; i < w * h; i++) {
    const isAccent = i % 4 === 0
    // Dominant fiery orange vs cyan accent
    rgba.set(isAccent ? [18, 210, 245, 255] : [245, 92, 24, 255], i * 4)
  }
  const extracted = extractDirectorFromPixels(rgba, w, h)
  assert.equal(extracted.director.mode, 'duotone')
  assert.equal(extracted.palette.length, 3)
})

test('Spatial arrays, 3D motion paths, and parameter envelopes are pure and deterministic', () => {
  for (const pattern of ARRAY_PATTERNS) {
    const count = pattern === 'single' ? 1 : 7
    const a = resolveArrayInstances({count, pattern, radius: 2.2, arcDeg: 120, step: 1.2, stagger: 0.08}, 9001)
    const b = resolveArrayInstances({count, pattern, radius: 2.2, arcDeg: 120, step: 1.2, stagger: 0.08}, 9001)
    assert.equal(a.length, count, pattern)
    assert.deepEqual(a, b, `${pattern} deterministic`)
    for (const inst of a) {
      assert.ok(inst.offset.every(Number.isFinite))
      assert.ok(inst.rotationOffset.every(Number.isFinite))
      assert.ok(Number.isFinite(inst.delayNorm))
    }
  }

  for (const mode of MOTION_MODES) {
    const spec = {
      mode,
      from: [0, 1.2, -2],
      to: [0, 0.8, 3],
      arcHeight: 1.8,
      swerve: 0.9,
      points: [[0, 1.2, -2], [1.4, 2.2, 0.5], [0, 0.8, 3]],
      orientToPath: true,
      spinDeg: 360,
      detachAt: 0.15,
      ease: 'cubicInOut'
    }
    const s0 = evalMotionAt(spec, [0, 1.2, -2], [0, 0, 0], 0.42)
    const s1 = evalMotionAt(spec, [0, 1.2, -2], [0, 0, 0], 0.42)
    assert.deepEqual(s0, s1, `${mode} pure`)
    assert.ok(s0.position.every(Number.isFinite))
    assert.ok(s0.rotation.every(Number.isFinite))
    const curve = sampleMotionCurve(spec, [0, 1.2, -2], [0, 0, 0], 16, 8)
    if (mode === 'static') assert.equal(curve.points.length, 1)
    else {
      assert.equal(curve.points.length, 17)
      assert.equal(curve.ticks.length, 9)
    }
  }

  for (const preset of ENVELOPE_PRESETS) {
    const env = evalEnvelope({
      fadeIn: 0.15,
      fadeOut: 0.2,
      scalePreset: preset,
      intensityPreset: preset,
      scaleKeys: [[0, 0.3], [0.5, 1.4], [1, 0.8]],
      intensityKeys: [[0, 0.5], [0.4, 1.8], [1, 0.1]],
      decayShift: 0.3
    }, 0.35)
    assert.ok(env.alpha > 0 && env.alpha <= 1)
    assert.ok(env.scale > 0 && Number.isFinite(env.scale))
    assert.ok(env.intensity >= 0 && Number.isFinite(env.intensity))
  }
})

test('Creative input converter covers all 59 blocks, catalog presets in exact & blocks modes, and combat recipes', async () => {
  const groupedIds = CREATIVE_BLOCK_GROUPS.flatMap(g => g.blocks)
  assert.equal(new Set(groupedIds).size, BLOCK_CATALOG.length)
  for (const b of BLOCK_CATALOG) {
    assert.ok(groupedIds.includes(b.id), `Missing ${b.id} in CREATIVE_BLOCK_GROUPS`)
  }

  // Test representative presets across classic, stacked mods, and every major pack family
  const sampleIds = [1, 24, 145, 518, 543, 859, 1001, 1209, 2501, 2746, 3200, 4401, 4503, 4549, 4561, 4601, 4721, 4767, 4773, 4792, 4806]
  // Also add 1 preset from every 80th slot across the entire 4,812+ catalog
  for (let i = 0; i < effects.length; i += 80) sampleIds.push(effects[i].id)

  for (const id of new Set(sampleIds)) {
    for (const mode of ['exact', 'blocks']) {
      const doc = presetToCreativeDoc(id, {mode})
      assert.equal(doc.level, 'composition', `#${id} ${mode}`)
      assert.ok(doc.layers.length >= 1, `#${id} ${mode} has layers`)
      const check = api.validate(doc)
      assert.equal(check.ok, true, `#${id} (${mode}) failed validation: ${JSON.stringify(check.errors)}`)
      const resolved = await api.resolve(doc)
      assert.equal(resolved.level, 'composition')
    }
  }

  // Unpack a preset layer inside an existing Creative composition into native blocks
  const baseDoc = presetToCreativeDoc(4601, {mode: 'exact'})
  const unpacked = unpackLayerToBlocks(baseDoc, baseDoc.layers[0].as)
  assert.equal(api.validate(unpacked).ok, true)
  assert.ok(unpacked.layers.every(l => l.effect.render.kind.startsWith('blk-')))

  // Combat Studio recipe -> Creative composition
  for (const type of ['slash', 'wave', 'beam', 'orb', 'volley', 'lightning', 'meteor']) {
    const cdoc = combatToCreativeDoc({type, count: 3, protector: type === 'beam', seed: 777})
    assert.equal(api.validate(cdoc).ok, true, `combat ${type}`)
  }

  // ensureCreativeComposition upgrades single effect docs and legacy mod stacks
  const single = await api.get(4773)
  const upgraded = ensureCreativeComposition(single)
  assert.equal(upgraded.level, 'composition')
  assert.equal(api.validate(upgraded).ok, true)
})

test('Creative composition instantiates with arrays + trajectories, passes seek determinism, live-recolors at 60fps, and drives 3D X-Ray gizmos', async () => {
  const gizmoSrc = await readFile(path.join(root, 'src/engine/creativeGizmos.js'), 'utf8')
  assert.doesNotMatch(gizmoSrc, /new\s+(?:T\.)?ShaderMaterial/)

  const doc = createBlankCreativeDoc('Arcane Volley Barrage')
  const usedNames = new Set(doc.layers.map(l => l.as))
  const layers:(ReturnType<typeof createBlockLayer>|ReturnType<typeof createPresetLayer>)[]=doc.layers
  layers.push(
    createBlockLayer('blk-crescent-wave', {
      usedNames,
      name: 'fan-blades',
      at: [0.18, 0.72],
      position: [0, 1.2, -1.6],
      colorRole: 'accent',
      duration: doc.duration,
      seed: 551,
      array: {count: 5, pattern: 'fan', radius: 1.5, arcDeg: 85, stagger: 0.08, scaleStep: -0.15},
      motion: {mode: 'arc', from: [0, 1.2, -1.6], to: [0, 1.0, 2.4], arcHeight: 1.1, swerve: 0.4, orientToPath: true, ease: 'expoOut'},
      envelope: {fadeIn: 0.08, fadeOut: 0.2, scalePreset: 'overshoot', intensityPreset: 'burst', decayShift: 0.35}
    }),
    createPresetLayer(543, {
      usedNames,
      at: [0.45, 0.95],
      position: [0, 0.5, 1.8]
    })
  )
  // Lock one layer's color so Smart Color Director leaves it untouched
  doc.layers[0].colorRole = 'locked'
  const lockedOriginal = [...doc.layers[0].effect.palette]

  assert.equal(api.validate(doc).ok, true)
  const inst = await api.instantiate(doc)
  inst.update(0.1)
  inst.update(1.4)

  // Verify seek determinism (forward/backward scrubbing produces identical matrices & uniforms)
  const report = checkSeekDeterminism(inst, doc.duration)
  assert.equal(report.ok, true, report.summary)

  // Verify getLayerStates reports active and inactive (Ghost) layers + motion trajectories
  inst.update(0.05) // t=0.05s -> layers starting at 0.45/0.50 are inactive ghosts!
  const statesEarly = inst.getLayerStates()
  assert.equal(statesEarly.length, doc.layers.length)
  assert.ok(statesEarly.some(s => s.active === true))
  assert.ok(statesEarly.some(s => s.active === false), 'inactive layers emit ghost state')
  const fanState = statesEarly.find(s => s.as === 'fan-blades')
  assert.equal(fanState.clonePositions.length, 5)
  assert.ok(fanState.motionCurve.points.length > 8)

  // Verify 60fps live recolor mutates unlocked layers without rebuilding scene graph, preserving locked layer
  const childCountBefore = inst.group.children.length
  const nextDirector = normalizeColorDirector(CREATIVE_THEMES.find(t => t.key === 'glacial-spire'))
  inst.recolorLive(nextDirector)
  assert.equal(inst.group.children.length, childCountBefore)
  assert.ok('palette' in inst.layers[0] && 'palette' in inst.layers[1])
  assert.deepEqual(inst.layers[0].palette, lockedOriginal)
  assert.notDeepEqual(inst.layers[1].palette, lockedOriginal)

  // Drive 3D Creative X-Ray gizmos across all tools + Dummy rig
  let selectedAs = 'fan-blades'
  const gizmos = createCreativeGizmos({
    getDoc: () => ({raw: doc, resolved: doc}),
    getSelectedLayer: () => selectedAs,
    getDuration: () => doc.duration
  })
  gizmos.setEnabled(true)
  gizmos.setXray(true)
  gizmos.setShowDummy(true)
  for (const tool of ['select', 'move', 'rotate', 'scale', 'path']) {
    gizmos.setTool(tool)
    gizmos.update(inst)
    assert.equal(gizmos.tool, tool)
  }
  assert.equal(gizmos.group.visible, true)
  gizmos.dispose()
  inst.dispose()
})

test('End-to-end exporters convert Creative compositions to Atelier Bevy RON/Rust, live Three.js .mjs, JSON, #doc=, all 4 game engines, and media', async () => {
  const {makeTemplate} = await import('../scripts/assets.mjs')
  const doc = createBlankCreativeDoc('Solar Phoenix Strike')
  doc.layers[1].array = {count: 3, pattern: 'fan', radius: 1.2, arcDeg: 60, stagger: 0.1}

  // 1. Native Atelier Eteru (`game-bevy` / `eteru_particle_contract`) package
  const atelierOut = await api.exportDoc(doc, 'atelier-bevy', {unpack: true})
  assert.match(atelierOut.files[0].name, /^Eteru-AtelierBevy-solar-phoenix-strike\.zip$/)
  const atelierZip = readZip(atelierOut.files[0].data)
  for (const entry of [
    'AtelierBevy/effect_stack.ron',
    'AtelierBevy/spawn_creative_vfx.rs',
    'AtelierBevy/creative_recipe.json',
    'AtelierBevy/README.md',
    'document.vfx.json'
  ]) {
    assert.ok(atelierZip.has(entry), `Missing ${entry} in atelier-bevy zip`)
  }
  const ron = decodeText(atelierZip.get('AtelierBevy/effect_stack.ron'))
  assert.match(ron, /EffectStack/)
  assert.match(ron, /effect_id:\s*CosmicMagic/)
  assert.match(ron, /companion:\s*VortexDisk/)
  const rustCode = decodeText(atelierZip.get('AtelierBevy/spawn_creative_vfx.rs'))
  assert.match(rustCode, /use eteru_particle_contract::/)
  assert.match(rustCode, /pub fn spawn_creative_vfx/)
  assert.match(rustCode, /CreativeLayerTrack/)
  const roundTripFromAtelier = JSON.parse(decodeText(atelierZip.get('document.vfx.json')))
  assert.equal(api.validate(roundTripFromAtelier).ok, true)

  // Single published preset ALSO exports to `atelier-bevy` cleanly
  const presetAtelier = await api.exportDoc(4767, 'atelier-bevy')
  assert.ok(readZip(presetAtelier.files[0].data).has('AtelierBevy/effect_stack.ron'))

  // 2. JSON Project 1:1 round-trip for Creative composition
  const jsonOut = await api.exportDoc(doc, 'json-project')
  assert.match(jsonOut.files[0].name, /\.composition\.json$/)
  const parsedDoc = JSON.parse(jsonOut.files[0].data)
  assert.equal(api.validate(parsedDoc).ok, true)
  assert.equal(parsedDoc.layers[1].array.count, 3)

  // 3. `#doc=` URL Share round-trip
  const hash = encodeDocHash(doc)
  assert.ok(hash.startsWith('#doc='))
  assert.deepEqual(decodeDocHash(hash), doc)

  // 4. Live 3D Three.js ES Module (`.mjs`) imports in Node, runs `createEffect()`, and updates cleanly
  const mjsOut = await api.exportDoc(doc, 'threejs-module', {
    template: await makeTemplate(['blk-runic-ring', 'blk-charge-orb', 'blk-impact-flash', 'blk-shockwave-ring'])
  })
  const tmpDir = path.join(root, '.vfx-workspace', 'test-creative-mjs-' + process.pid)
  await mkdir(tmpDir, {recursive: true})
  try {
    const mjsPath = path.join(tmpDir, mjsOut.files[0].name)
    await writeFile(mjsPath, mjsOut.files[0].data)
    const mod = await import(pathToFileURL(mjsPath).href)
    const fx = mod.createEffect()
    for (const t of [0, 0.6, 1.8, 0.6]) fx.update(t)
    let drawables = 0
    fx.group.traverse(o => { if (o.isMesh || o.isPoints || o.isLine) drawables++ })
    assert.ok(drawables > 0, 'Exported Creative .mjs renders live 3D drawables')
    fx.dispose()
  } finally {
    await rm(tmpDir, {recursive: true, force: true})
  }

  // 5. All baked engine shader targets (`bevy`, `bevy-018`, `godot`, `unity`, `unreal`, `all-engines`)
  const bakeOpts = {frames: fakeFrames, size: 128, columns: 4}
  const bevyZip = readZip((await api.exportDoc(doc, 'bevy', bakeOpts)).files[0].data)
  assert.ok(bevyZip.has('Bevy/effect.wesl'))
  assert.ok(bevyZip.has('AtelierBevy/effect_stack.ron'))
  assert.ok(bevyZip.has('document.vfx.json'))

  const allZip = readZip((await api.exportDoc(doc, 'all-engines', bakeOpts)).files[0].data)
  for (const f of ['Bevy/effect.wesl', 'Godot/effect.gdshader', 'Unity/effect.shader', 'Unreal/effect.hlsl', 'AtelierBevy/effect_stack.ron']) {
    assert.ok(allZip.has(f), `all-engines has ${f}`)
  }
  assert.ok(readZip((await api.exportDoc(doc, 'bevy-018', bakeOpts)).files[0].data).has('Bevy/effect.wgsl'))

  // 6. Media targets (`png`, `png-alpha`, `spritesheet`, `gif`)
  const png = await api.exportDoc(doc, 'png', {frames: fakeFrames, width: 320, height: 180})
  assert.deepEqual(api.pngSize(png.files[0].data), {width: 320, height: 180})
  const alpha = await api.exportDoc(doc, 'png-alpha', {frames: fakeFrames, size: 256})
  assert.deepEqual(api.pngSize(alpha.files[0].data), {width: 256, height: 256})
  const sheet = await api.exportDoc(doc, 'spritesheet', {frames: fakeFrames})
  assert.deepEqual(api.pngSize(sheet.files[0].data), {width: 2048, height: 2048})
  const gif = await api.exportDoc(doc, 'gif', {frames: fakeFrames, width: 384, fps: 12})
  assert.equal(decodeText(gif.files[0].data.subarray(0, 6)), 'GIF89a')
})

test('Creative workspace UI, Open in Creative buttons everywhere, Block Shelf, Smart Color Director, and NLE tracks work in DOM', async () => {
  const {window, document} = parseHTML(readFileSync(path.join(root, 'index.html'), 'utf8'))
  window.HTMLInputElement.prototype.select = function () {}
  window.devicePixelRatio = 1
  Object.defineProperties(document.querySelector('#view'), {clientWidth: {value: 1360}, clientHeight: {value: 900}})
  const ctx = {createRadialGradient() { return this }, addColorStop() {}, fillRect() {}, save() {}, restore() {}, translate() {}, scale() {}, drawImage() {}}
  Object.assign(window.HTMLCanvasElement.prototype, {getContext() { return ctx }})
  let callback:FrameRequestCallback = () => {}, time = 0
  const cache = new Map()
  const localStorage = {getItem: k => cache.get(k), setItem: (k, v) => cache.set(k, v)}
  Object.assign(globalThis, {window, document, devicePixelRatio: 1, innerWidth: 1360, innerHeight: 900, requestAnimationFrame: c => { callback = c }, localStorage})
  globalThis.TestRenderer = class {
    declare r:number
    info = {render: {calls: 4, triangles: 2400}, memory: {geometries: 6, textures: 2}, programs: [{}]}
    getDrawingBufferSize(v) { return v.set(1360, 900) }
    setRenderTarget() {}; shadowMap = {}; setPixelRatio(r) { this.r = r }; getPixelRatio() { return this.r }
    setSize() {}; setClearColor() {}
    render(scene, cam) { scene.updateMatrixWorld(); cam.updateMatrixWorld() }
  }
  const code = (await build({
    entryPoints: [path.join(root, 'src/ui/app.js')],
    absWorkingDir: root,
    target: 'es2022',
    write: false,
    format: 'iife',
    bundle: true,
    define: {'import.meta.url': '"http://localhost/src/export/source.js"'},
    plugins: [{
      name: 'creative-dom-integration',
      setup(b) {
        b.onLoad({filter: /[\\/]src[\\/]loaders\.js$/}, () => ({
          contents: "import './runtime.js'\nexport {ensureKind,ensureKinds,areKindsLoaded,isKindLoaded,loadAllRuntimes} from './core/registry.js'",
          loader: 'js'
        }))
        b.onLoad({filter: /[\\/]scene\.js$/}, args => ({
          contents: readFileSync(args.path, 'utf8').replace('new T.WebGLRenderer', 'new TestRenderer')
        }))
      }
    }]
  })).outputFiles[0].text
  new Function(code)()
  const tick = async () => {
    await new Promise(r => setTimeout(r, 15))
    callback(time += 20)
  }
  const get = sel => {
    const el = document.querySelector(sel)
    assert.ok(el, `Missing selector: ${sel}`)
    return el
  }

  // 1. 4th top-level workspace tab `Creative` is present, and Studio Pro / Rail expose `Open in Creative`
  get('[data-act="switch:creative"]')
  assert.ok(document.querySelector('[data-act^="openCreative"]') || document.querySelector('[data-open-creative]'))

  // 2. Library cards expose `Creative` pill on presets
  get('[data-act="catalog"]').click()
  await tick()
  const creativePills = document.querySelectorAll('[data-open-creative]')
  assert.ok(creativePills.length > 0, 'Library cards render Open in Creative pills')

  // 3. Click `Creative` pill on a library card -> switches to Creative workspace & opens composition
  ;(creativePills[0] as HTMLElement).click()
  await tick()
  await tick()
  assert.equal(document.body.dataset.workspace, 'creative')
  assert.equal(get('#creativeInspector').hidden, false)
  assert.equal(get('#creativeToolbelt').hidden, false)

  // 4. Add a native block from Block Shelf
  const rowsBefore = document.querySelectorAll('.nleLaneRow').length
  assert.ok(rowsBefore >= 1, 'NLE sequencer renders composition track rows')
  get('#creativeShelf [data-cr="shelf"]').click()
  assert.equal(get('#creativeShelf').classList.contains('collapsed'),true)
  get('#creativeShelf [data-cr="shelf"]').click()
  await tick()
  assert.equal(get('#creativeShelf').hidden, false)
  get('[data-cr="shelfMode:blocks"]').click()
  await tick()
  get('#creativeShelf [data-cr="addBlock:blk-runic-ring"]').click()
  await tick()
  await tick()
  const rowsAfter = document.querySelectorAll('.nleLaneRow').length
  assert.equal(rowsAfter, rowsBefore + 1, 'Adding a block creates a new NLE track')

  // 5. Switch Creative Inspector tabs (Layer, Motion, Smart Color, Beats) and apply a Color Theme
  for (const tab of ['motion', 'color', 'director', 'layer']) {
    get(`#creativeInspector [data-cr="tab:${tab}"]`).click()
    await tick()
  }
  get('#creativeInspector [data-cr="tab:color"]').click()
  await tick()
  const themeBtn = get('#creativeInspector [data-cr="theme:glacial-spire"]')
  themeBtn.click()
  await tick()

  // 6. Export dialog in Creative mode offers Atelier Eteru Bevy Native, Engine Shaders, Three.js module & Share URL
  get('[data-act="export"]').click()
  await tick()
  get('#dialog [data-act="save:atelier"]')
  get('#dialog [data-act="save:ports"]')
  get('#dialog [data-act="save:js"]')
  get('#dialog [data-act="shareDoc"]')
})
