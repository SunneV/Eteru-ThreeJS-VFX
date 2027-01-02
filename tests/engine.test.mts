import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import lock from '../ids.lock.json' with {type:'json'}
import * as THREE from 'three'
import {effects} from '../src/catalog/collection.js'
import {createVFX, disposeTree, lodForDistance, windAt} from '../src/engine/engine.js'

const shot = effects.find(e => e.kind === 'spirit' && !e.loop)
const shield = effects.find(e => e.kind === 'bastion' && e.loop && e.damage > 0)

function configuration(e, options = {}) {
  return {
    style: 'cinematic', quality: 'auto', wind: 2.4, direction: 72, gusts: 0.28,
    density: 1, turbulence: 1, scale: 1, height: 0, rate: 1, main: true,
    ...e, seed: e.id, ...options
  }
}

function openEffect(t, e, options?) {
  const fx = createVFX(configuration(e, options))
  t.after(() => fx.dispose())
  return fx
}

function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 1e-8, 'Expected ' + expected + ', got ' + value)
}

function uniform(fx, key) {
  let slot
  fx.group.traverse(obj => { slot ??= obj.material?.uniforms?.[key] })
  assert.ok(slot, 'Missing uniform ' + key)
  return slot.value
}

test('wind follows compass direction and gusts remain deterministic under seeking', () => {
  for (const [direction, x, z] of [[0, 0, -3], [90, 3, 0], [180, 0, 3], [270, -3, 0]]) {
    const [wx, wz] = windAt({wind: 3, direction, gusts: 0}, 4.5)
    near(wx, x)
    near(wz, z)
  }
  const state = {wind: 6, direction: 41, gusts: 0.4}
  const sample = windAt(state, 1.75)
  assert.notDeepEqual(windAt(state, 7.6), sample)
  assert.deepEqual(windAt(state, 1.75), sample)
  near(Math.hypot(...windAt({...state, wind: 0}, 1.5)), 0)
})

test('one shots clamp before zero, stop at the end and can be scrubbed backwards', t => {
  const fx = openEffect(t, shot, {energy: 2, rate: 0.75})
  near(fx.duration, shot.duration / 1.5)
  assert.equal(fx.repeat, false)
  fx.update(-1)
  near(uniform(fx, 'age'), 0)
  fx.update(fx.duration * 1.25)
  near(uniform(fx, 'age'), 1)
  assert.equal(fx.group.children[0].visible, false)
  fx.update(fx.duration / 2, [1.25, -2.5])
  near(uniform(fx, 'age'), 0.5)
  assert.equal(fx.group.children[0].visible, true)
  assert.deepEqual(uniform(fx, 'wind').toArray(), [1.25, -2.5])
})

test('repeat replays a shot from its beginning while a static shield keeps its geometry and lighting fixed', t => {
  const replay = openEffect(t, shot, {repeat: true})
  replay.update(replay.duration * 3.25)
  near(uniform(replay, 'age'), 0.25)
  assert.equal(replay.group.children[0].visible, true)

  const loop = openEffect(t, shield,{shieldMode:'still'})
  assert.equal(loop.repeat, true)
  loop.update(loop.duration * 2.6)
  near(uniform(loop, 'clock'), 0)
  near(uniform(loop, 'crack'), shield.damage)
  loop.update(loop.duration * 2.99)
  near(uniform(loop, 'crack'), shield.damage)

  const once = openEffect(t, shield, {repeat: false})
  once.update(once.duration)
  assert.equal(once.group.children[0].visible, false)
})

test('different display refresh rates reach the same shot state at the same timestamp', t => {
  const fx = openEffect(t, shot)
  const target = 1.25
  const expectedWind = windAt(configuration(shot), target)
  for (const hz of [24, 30, 60, 120, 144]) {
    for (let frame = 0; frame < hz * target; frame++) fx.update(frame / hz)
    fx.update(target)
    near(uniform(fx, 'age'), target / fx.duration)
    assert.deepEqual(uniform(fx, 'wind').toArray(), expectedWind)
  }
})

test('distance hysteresis prevents repeated LOD changes near a threshold', () => {
  assert.equal(lodForDistance(0), 0)
  assert.equal(lodForDistance(100), 3)
  for (const [level, edge] of [14.2, 15.95, 17.8].entries()) {
    assert.equal(lodForDistance(edge + 0.1, level), level)
    assert.equal(lodForDistance(edge - 0.1, level + 1), level + 1)
    assert.equal(lodForDistance(edge + 0.5, level), level + 1)
    assert.equal(lodForDistance(edge - 0.5, level + 1), level)
  }
})

test('LOD switches preserve transform and time, reuse one cached level and release the evicted level', () => {
  const fx = createVFX(configuration(shot))
  const scene = new THREE.Scene()
  scene.add(fx.group)
  const high = fx.group.children[0]
  const geometry = (high.getObjectByProperty('isMesh', true) as RenderNode).geometry
  let releases = 0
  geometry.addEventListener('dispose', () => releases++)
  try {
    fx.setTransform(1.7, 0.41, 2)
    near(fx.duration, shot.duration / 2)
    fx.update(fx.duration * 0.33, [4, -1])
    fx.setLOD(15)
    assert.equal(fx.lod, 3)
    const low = fx.group.children[0]
    assert.equal(fx.group.children.length, 1)
    assert.notEqual(high, low)
    assert.ok((low.getObjectByProperty('isMesh', true) as RenderNode).geometry.index.count < geometry.index.count)
    near(low.scale.x, shot.size * 1.7)
    near(low.position.y, 0.41)
    near(uniform(fx, 'age'), 0.33)
    assert.deepEqual(uniform(fx, 'wind').toArray(), [4, -1])
    fx.setLOD(-1)
    assert.equal(fx.group.children[0], high)
    assert.equal(releases, 0)
    fx.setLOD(1)
    fx.setLOD(2)
    assert.equal(releases, 1)
    fx.setDistance(100)
    assert.equal(fx.lod, 3)
  } finally {
    fx.dispose()
  }
  assert.equal(fx.group.parent, null)
  assert.equal(releases, 1)
})

test('shared meshes, textures, materials and instances are disposed exactly once', () => {
  const scene = new THREE.Scene()
  const root = new THREE.Group()
  scene.add(root)
  const texture = new THREE.Texture()
  const material = new THREE.MeshBasicMaterial({map: texture})
  const shader = new THREE.ShaderMaterial({uniforms: {shared: {value: texture}}})
  const geometry = new THREE.BoxGeometry()
  const instance = new THREE.InstancedMesh(geometry, material, 2)
  root.add(instance, new THREE.Mesh(geometry, [material, shader]))
  const counters = [geometry, material, shader, texture, instance].map((resource:import('../src/core/renderNode.js').DisposeSource) => {
    const count = {value: 0}
    resource.addEventListener('dispose', () => count.value++)
    return count
  })
  disposeTree(root)
  assert.deepEqual(counters.map(count => count.value), [1, 1, 1, 1, 1])
  assert.equal(root.parent, null)
})

function finiteArray(values, label) {
  for (let i = 0; i < values.length; i++) {
    if (!Number.isFinite(values[i])) assert.fail(label + '[' + i + '] = ' + values[i])
  }
}

function checkSample(fx, seconds, label, checkGeometry) {
  fx.update(seconds)
  fx.group.updateMatrixWorld(true)
  let draws = 0
  fx.group.traverse(obj => {
    finiteArray(obj.matrixWorld.elements, label + ' matrix')
    if (!obj.geometry) return
    draws++
    if (checkGeometry) {
      for (const [key, attribute] of Object.entries<import('three').BufferAttribute>(obj.geometry.attributes)) {
        finiteArray(attribute.array, label + ' ' + key)
      }
    }
    if (obj.instanceMatrix) finiteArray(obj.instanceMatrix.array, label + ' instance transform')
    for (const material of [obj.material].flat()) {
      for (const [key, slot] of Object.entries<import('three').IUniform>(material.uniforms ?? {})) {
        const value = slot.value
        if (typeof value === 'number') assert.ok(Number.isFinite(value), label + ' ' + key)
        if (value?.isVector2 || value?.isVector3 || value?.isVector4 || value?.isColor) {
          finiteArray(value.toArray(), label + ' ' + key)
        }
      }
    }
  })
  assert.ok(draws > 0, label + ' empty scene')
}

// Rotate styles within each pack and keep LOD low for the CPU-only test suite.
test('all published presets produce finite geometry and animation data', () => {
  const styles = ['cinematic', 'natural', 'stylized', 'toon', 'cartoon', 'ink']
  for (const e of effects) {
    if (!Object.hasOwn(lock,e.id)) continue
    const style = styles[(e.variant??e.id) % styles.length]
    const label = '#' + e.id + ' ' + e.kind + ' ' + style
    const fx = createVFX(configuration(e, {style, lod: 3}))
    try {
      checkSample(fx, fx.duration * 0.43, label, true)
      checkSample(fx, fx.duration * 0.97, label, false)
    } finally {
      fx.dispose()
    }
  }
})
