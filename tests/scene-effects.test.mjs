import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Vector3} from 'three'
import '../src/runtime.js'
import {resolve,actionPlan,compatibleModes,lookup} from '../src/api/index.js'
import {SCENES} from '../src/catalog/scenes.js'
import {sceneEffects} from '../src/catalog/sceneEffects.js'
import {compileScene,instantiateScene} from '../src/core/scene.js'
import {actorSolver,createActor} from '../src/actors/index.js'
import {createStage} from '../src/stage/index.js'
import {createHandlers} from '../mcp/tools.mjs'

test('the scene catalog and MCP round-trip inline effects and references with no duplicate IDs',async()=>{
  const api=createHandlers({})
  const first=(await api.vfx_search({scope:'scene-effects',limit:100})).data
  const entries=[...first.items]
  let cursor=first.next
  for(let page=1;page<Math.ceil(first.total/100);page++){
    assert.ok(cursor)
    const result=(await api.vfx_search({scope:'scene-effects',cursor,limit:100})).data
    entries.push(...result.items)
    cursor=result.next
  }
  assert.equal(cursor,null)
  assert.equal(entries.length,first.total)
  assert.equal(entries.filter(e=>e.scene==='archmage-gothic-duel').length,77)
  assert.equal(entries.filter(e=>e.scene==='meadow-aqueduct-duel').length,38)
  assert.equal(new Set(entries.map(e=>e.ref)).size,entries.length)
  const {items}= (await api.vfx_search({scope:'scene-effects',query:'emerald flight aura'})).data
  const {data}=await api.vfx_get({ref:items[0].ref,resolve:true})
  assert.equal(data.actor.effect.render.params.from,'nocturne_witch.chest')
  assert.equal(data.previewUrl,items[0].previewUrl)
  await assert.rejects(api.vfx_get({ref:'scene-fx:../secrets'}))
  assert.ok(entries.some(e=>e.presetId))
  assert.ok(entries.every(e=>e.seconds>0&&e.palette.length>=3))
})
test('graph Solo preserves the source and moving target of the opening beam',async t=>{
  const raw=JSON.parse(await readFile(new URL('../scenes/archmage-gothic-duel.scene.json',import.meta.url)))
  const beam=raw.actors.find(a=>a.as==='opening_golden_beam')
  const {from,to}=beam.effect.render.params
  const frames=[]
  for(const solo of [false,true]){
    beam.solo=solo
    const scene=instantiateScene(compileScene(await resolve(raw),{actorSolver}),{createActor,createStage,lod:0,palette:raw.palette})
    t.after(()=>scene.dispose())
    scene.update(2.93)
    const source=scene.anchors.get(from),target=scene.anchors.get(to)
    assert.ok(source&&target)
    assert.equal(scene.group.getObjectByName(beam.as).visible,true)
    assert.equal(scene.group.getObjectByName(to.split('.')[0]).visible,!solo)
    frames.push({source,target})
  }
  assert.deepEqual(frames[0],frames[1])
})

test('interactive and server motion choices agree',()=>{
  const sword=lookup('key:classic:katana-draw')
  assert.ok(compatibleModes(sword).includes('launch'))
  assert.throws(()=>actionPlan(sword,'bow'),/Unsupported motion/)
})
for(const entry of SCENES)test(entry.name+' can isolate each layer without losing its sockets',async t=>{
  const raw=JSON.parse(await readFile(new URL('../'+entry.file,import.meta.url)))
  const list=sceneEffects(entry,raw)
  assert.equal(list.length,raw.actors.filter(a=>!a.rig).length)
  const schedule=compileScene(await resolve(raw),{actorSolver})
  const scene=instantiateScene(schedule,{createActor,createStage,lod:0,palette:raw.palette})
  t.after(()=>scene.dispose())
  for(const item of list){
    const time=(item.start+item.end)*.5
    scene.isolate(null)
    scene.update(time)
    const source=item.source&&scene.anchors.get(item.source)
    const window=scene.isolate(item.actor)
    assert.equal(window[0]*raw.duration,item.start)
    scene.update(time)
    assert.deepEqual(scene.anchors.get(item.source)??'',source??'')
    const camera=scene.getCamera(time)
    assert.ok([...camera.eye,...camera.aim].every(Number.isFinite),item.name)
    const visible=list.filter(e=>scene.group.getObjectByName(e.actor)?.visible)
    assert.deepEqual(visible.map(e=>e.actor),[item.actor])
  }
  scene.isolate(null)
  assert.throws(()=>scene.isolate('missing'),/Unknown scene effect/)
  if(entry.id!=='archmage-gothic-duel')return
  const slash=raw.actors.find(a=>a.as==='emerald_wind_slash')
  const hit=raw.duration*(slash.at[0]+.82*(slash.at[1]-slash.at[0]))
  scene.update(hit)
  const center=scene.group.getObjectByName('crescent-blade').getWorldPosition(new Vector3())
  assert.ok(center.distanceTo(new Vector3().fromArray(scene.anchors.get('ivory_hex_dome.origin')))<1e-4)
  const homing=raw.actors.find(a=>a.as==='golden_homing_ribbons')
  scene.update(raw.duration*(homing.at[0]+.88*(homing.at[1]-homing.at[0])))
  const heads=scene.group.getObjectByName('homing-heads')
  const first=new Vector3().fromBufferAttribute(heads.geometry.attributes.aHead,0)
  assert.ok(heads.localToWorld(first).distanceTo(new Vector3().fromArray(scene.anchors.get('nocturne_witch.chest')))<1e-4)
  const aura=scene.group.getObjectByName('nocturne_emerald_flight_aura').getObjectByName('flight-aura')
  function sample(time){
    scene.update(time)
    assert.ok(aura.visible)
    const pos=aura.geometry.attributes.position
    assert.ok(pos.array.every(Number.isFinite))
    return pos.array.slice()
  }
  const before=sample(26.57)
  sample(24.67)
  assert.deepEqual(sample(26.57),before)
})
