import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import '../src/runtime.js'
import * as api from '../src/api/index.js'
import {SCENE_CATEGORIES,SCENES,SCENE_BY_ID,queryScenes,sceneCategoryCounts,sceneStages} from '../src/catalog/scenes.js'
import {actorSolver,createActor,planActorBinding,solvePose} from '../src/actors/index.js'
import {createStage} from '../src/stage/index.js'
import {compileScene,instantiateScene} from '../src/core/scene.js'

const root=fileURLToPath(new URL('../',import.meta.url))

test('dedicated Scene Catalog registers both showcase choreographies and query API filters cleanly',()=>{
  assert.equal(SCENES.length,2)
  assert.equal(SCENES[0].id,'archmage-gothic-duel')
  assert.equal(SCENES[1].id,'meadow-aqueduct-duel')
  assert.ok(SCENE_BY_ID['archmage-gothic-duel'])
  assert.ok(SCENE_BY_ID['meadow-aqueduct-duel'])
  assert.equal(SCENES[0].chapters.length,13)
  assert.equal(SCENES[0].duration,44.0)
  assert.equal(SCENES[1].chapters.length,12)
  assert.equal(SCENES[1].duration,62.4)

  const stages=sceneStages()
  assert.equal(stages.length,2)
  const counts=sceneCategoryCounts(new Set(['meadow-aqueduct-duel']))
  assert.equal(counts.all,2)
  assert.equal(counts.favorites,1)
  assert.equal(counts['anime-duels'],2)
  assert.equal(queryScenes({query:'butterfly'}).length,1)
  assert.equal(queryScenes({sort:'longest'})[0].id,'meadow-aqueduct-duel')
  assert.equal(queryScenes({sort:'shortest'})[0].id,'archmage-gothic-duel')
  assert.ok(SCENE_CATEGORIES.some(([k])=>k==='anime-duels'))

  const sceneFiles=readdirSync(path.join(root,'scenes')).filter(f=>f.endsWith('.json')).sort()
  assert.deepEqual(sceneFiles,['archmage-gothic-duel.scene.json','meadow-aqueduct-duel.scene.json'])

  const exScenes=readdirSync(path.join(root,'examples')).filter(f=>f.endsWith('.scene.json'))
  assert.deepEqual(exScenes,[],'no other scene JSONs allowed in examples/')
})

test('both showcase scenes validate, resolve, compile, and run deterministically with smooth camera & actors',async()=>{
  {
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
    assert.ok(c2.fov<=42&&Number.isFinite(c2.fov))

    inst.update(41.5,[0,0])
    const lights=inst.getLights()
    assert.ok(lights.length>=2,'climax beam clash emits multi-color lighting')
    inst.update(43.2,[0,0])
    assert.ok(inst.getPostFx().whiteout>0.5,'climax peaks in whiteout')
    inst.update(43.95,[0,0])
    assert.ok(inst.getPostFx().fadeBlack>0.5,'ends with theatrical fade to black')
    inst.dispose()
  }

  {
    const doc=JSON.parse(await readFile(path.join(root,'scenes/meadow-aqueduct-duel.scene.json'),'utf8'))
    const v=api.validate(doc)
    assert.equal(v.ok,true,'meadow validation errors: '+JSON.stringify(v.errors))
    const resolved=await api.resolve(doc)
    const sched=compileScene(resolved,{actorSolver})
    assert.equal(sched.shots.length,27)

    const inst=instantiateScene(sched,{createActor,createStage,settings:{style:'cinematic'},lod:0,palette:doc.palette})
    for(const t of [0.5,5.0,8.8,18.2,24.0,33.2,37.4,42.5,58.5]){
      const cam=inst.getCamera(t)
      assert.ok(cam.eye.every(Number.isFinite)&&cam.aim.every(Number.isFinite),'cam finite @ '+t)
      inst.update(t,[0,0])
    }
    inst.update(37.65,[0,0])
    assert.ok(inst.getPostFx().whiteout>=0.5,'nuclear dome impact frame peaks in whiteout')
    inst.update(62.1,[0,0])
    assert.ok(inst.getPostFx().fadeBlack>0.5,'ends with theatrical fade to black')
    inst.dispose()
  }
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
