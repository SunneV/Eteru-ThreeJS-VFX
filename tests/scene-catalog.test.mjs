import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import '../src/runtime.js'
import * as api from '../src/api/index.js'
import {SCENES,SCENE_BY_ID} from '../src/catalog/scenes.js'
import {actorSolver,createActor,planActorBinding,solvePose} from '../src/actors/index.js'
import {createStage} from '../src/stage/index.js'
import {compileScene,instantiateScene} from '../src/core/scene.js'

const root=fileURLToPath(new URL('../',import.meta.url))

test('dedicated Scene Catalog contains ONLY Archmage Gothic Duel and no extra scenes exist in examples/ or scenes/',()=>{
  assert.equal(SCENES.length,1)
  assert.equal(SCENES[0].id,'archmage-gothic-duel')
  assert.ok(SCENE_BY_ID['archmage-gothic-duel'])
  assert.equal(SCENES[0].chapters.length,13)
  assert.equal(SCENES[0].duration,44.0)

  const sceneFiles=readdirSync(path.join(root,'scenes')).filter(f=>f.endsWith('.json'))
  assert.deepEqual(sceneFiles,['archmage-gothic-duel.scene.json'])

  const exScenes=readdirSync(path.join(root,'examples')).filter(f=>f.endsWith('.scene.json'))
  assert.deepEqual(exScenes,[],'no other scene JSONs allowed in examples/')
})

test('archmage-gothic-duel validates, resolves, compiles, and runs deterministically with smooth camera & actors',async()=>{
  const doc=JSON.parse(await readFile(path.join(root,'scenes/archmage-gothic-duel.scene.json'),'utf8'))
  const v=api.validate(doc)
  assert.equal(v.ok,true,'validation errors: '+JSON.stringify(v.errors))
  const resolved=await api.resolve(doc)
  const sched=compileScene(resolved,{actorSolver})
  assert.equal(sched.shots.length,32)

  const inst=instantiateScene(sched,{createActor,createStage,settings:{style:'cinematic'},lod:0,palette:doc.palette})
  const c0=inst.getCamera(12.2)
  const c1=inst.getCamera(25.2)
  const c2=inst.getCamera(36.4)
  assert.ok(c0.eye.every(Number.isFinite)&&c0.aim.every(Number.isFinite))
  assert.ok(c1.roll!==undefined&&Number.isFinite(c1.roll))
  assert.ok(c2.fov<38&&Number.isFinite(c2.fov))

  inst.update(41.5,[0,0])
  const lights=inst.getLights()
  assert.ok(lights.length>=2,'climax beam clash emits multi-color lighting')
  inst.update(43.2,[0,0])
  assert.ok(inst.getPostFx().whiteout>0.5,'climax peaks in whiteout')
  inst.update(43.95,[0,0])
  assert.ok(inst.getPostFx().fadeBlack>0.5,'ends with theatrical fade to black')
  inst.dispose()
})

test('solvePose Catmull-Rom blending glides continuously across adjacent motion clips',()=>{
  const motions=[
    {clip:'mage_standoff_breath',at:[0,0.4],from:[-4,0,0],to:[-4,0,0],yaw:1.57},
    {clip:'hex_shield_sprint',at:[0.4,1.0],from:[-4,0,0],to:[0,0,0],yaw:1.57}
  ]
  const pBefore=solvePose(motions,0.398,[0,0,0],[0,0,0],1,'crescent_staff')
  const pAt=solvePose(motions,0.402,[0,0,0],[0,0,0],1,'crescent_staff')
  const pAfter=solvePose(motions,0.45,[0,0,0],[0,0,0],1,'crescent_staff')
  assert.ok(Math.hypot(pAt.rootPosition[0]-pBefore.rootPosition[0],pAt.rootPosition[1]-pBefore.rootPosition[1],pAt.rootPosition[2]-pBefore.rootPosition[2])<0.08)
  assert.ok(Math.abs(pAt.bones.upperArmR[0]-pBefore.bones.upperArmR[0])<0.15)
  assert.equal(pAfter.cloak.length,6)
  assert.equal(pAfter.hairL.length,4)
  assert.equal(pAfter.hairR.length,4)
})

test('planActorBinding binds effect types to live sockets and event timings',()=>{
  assert.equal(planActorBinding({kind:'babylon'},'off'),null)

  const slash=planActorBinding({type:'slash',kind:'blade',element:'Fire',duration:2.0},'auto',[{at:0.36,type:'cut',power:1}])
  assert.equal(slash.bindMode,'blade_sweep')
  assert.equal(slash.socket,'weapon_mid')
  assert.equal(slash.rig.weapon,'sword')

  const beam=planActorBinding({type:'beam',kind:'blk-beam-tube',element:'Light',duration:2.5},'auto',[{at:0.22,type:'impact',power:1}])
  assert.equal(beam.bindMode,'muzzle_socket')
  assert.equal(beam.socket,'staff_orb')
  assert.equal(beam.rig.weapon,'crescent_staff')

  const brk=planActorBinding({type:'barrier',kind:'bastion',shieldMode:'break',duration:3.0},'auto',[{at:0.42,type:'break',power:1}])
  assert.equal(brk.bindMode,'center_shield')
  assert.equal(brk.rig.motions.length,2)
  assert.equal(brk.rig.motions[0].clip,'guard_raise')
  assert.equal(brk.rig.motions[1].clip,'stagger_knockback')
})
