import type {RenderNode} from '../src/core/renderNode.js'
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
  assert.equal(Object.keys(SCENE_BY_ID).length,SCENES.length)
  for(const entry of SCENES)assert.equal(entry.file,'scenes/'+entry.id+'.scene.json')
  assert.equal(SCENES[0].id,'archmage-gothic-duel')
  assert.equal(SCENES[1].id,'meadow-aqueduct-duel')
  assert.ok(SCENE_BY_ID['archmage-gothic-duel'])
  assert.ok(SCENE_BY_ID['meadow-aqueduct-duel'])
  assert.equal(SCENES[0].chapters.length,14)
  assert.equal(SCENES[0].duration,52)
  assert.equal(SCENES[1].chapters.length,12)
  assert.equal(SCENES[1].duration,62.4)

  const showcase=SCENES.slice(0,2)
  assert.equal(sceneStages(showcase).length,2)
  const counts=sceneCategoryCounts(new Set(['meadow-aqueduct-duel']),showcase)
  assert.equal(counts.all,2)
  assert.equal(counts.favorites,1)
  assert.equal(counts['anime-duels'],2)
  assert.equal(queryScenes({query:'butterfly'},showcase).length,1)
  assert.equal(queryScenes({sort:'longest'},showcase)[0].id,'meadow-aqueduct-duel')
  assert.equal(queryScenes({sort:'shortest'},showcase)[0].id,'archmage-gothic-duel')
  assert.ok(SCENE_CATEGORIES.some(([k])=>k==='anime-duels'))

  const sceneFiles=readdirSync(path.join(root,'scenes')).filter(f=>f.endsWith('.json')).sort()
  assert.deepEqual(sceneFiles,SCENES.map(entry=>entry.id+'.scene.json').sort())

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
    assert.equal(sched.shots.length,SCENE_BY_ID['archmage-gothic-duel'].shotCount)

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
    let peak=0
    for(let t=43.9;t<44.8;t+=.05){
      inst.update(t,[0,0])
      peak=Math.max(peak,inst.getPostFx().whiteout)
    }
    assert.ok(peak>.2&&peak<.6,'the nova is bright and still shows its shape: '+peak)
    inst.update(51.8,[0,0])
    assert.ok(inst.getPostFx().fadeBlack>0.5,'ends with theatrical fade to black')
    inst.dispose()
  }

  {
    const doc=JSON.parse(await readFile(path.join(root,'scenes/meadow-aqueduct-duel.scene.json'),'utf8'))
    const v=api.validate(doc)
    assert.equal(v.ok,true,'meadow validation errors: '+JSON.stringify(v.errors))
    const resolved=await api.resolve(doc)
    const sched=compileScene(resolved,{actorSolver})
    const catalog=SCENE_BY_ID['meadow-aqueduct-duel']
    assert.equal(sched.shots.length,catalog.shotCount)
    // The bursts and scars of the hits come on top of what the author placed.
    assert.equal(sched.actors.filter(a=>!a.impact).length,catalog.actorCount)
    assert.equal(sched.duration,catalog.duration)

    const inst=instantiateScene(sched,{createActor,createStage,settings:{style:'cinematic'},lod:0,palette:doc.palette})
    for(const t of [0.5,5.0,8.8,18.2,24.0,33.2,37.4,42.5,58.5]){
      const cam=inst.getCamera(t)
      assert.ok(cam.eye.every(Number.isFinite)&&cam.aim.every(Number.isFinite),'cam finite @ '+t)
      inst.update(t,[0,0])
    }
    // The fire itself is the light of the blast. A white or inked frame over it would hide its shape.
    let white=0,ink=0
    for(let t=36.5;t<38;t+=.05){
      inst.update(t,[0,0])
      const post=inst.getPostFx();white=Math.max(white,post.whiteout);ink=Math.max(ink,post.impactInk??0)
    }
    assert.ok(white>0&&white<.2&&ink<.4,'the great blast shows its fire, white '+white+', ink '+ink)
    inst.update(62.1,[0,0])
    assert.ok(inst.getPostFx().fadeBlack>0.5,'ends with theatrical fade to black')
    inst.dispose()
  }
})

test('meadow navigation and contact planes stay synchronized with actor animation',async t=>{
  const scene=SCENE_BY_ID['meadow-aqueduct-duel']
  const doc=JSON.parse(await readFile(path.join(root,scene.file),'utf8'))
  const sched=compileScene(await api.resolve(doc),{actorSolver})
  const inst=instantiateScene(sched,{createActor,createStage,settings:{style:'cinematic'},lod:0,palette:doc.palette})
  t.after(()=>inst.dispose())
  const actor=name=>sched.actors.find(a=>a.as===name)
  const props=name=>actor(name).doc.render.params
  const object=name=>inst.group.getObjectByName(name)
  const time=(a,phase)=>(a.at[0]+(a.at[1]-a.at[0])*phase)*sched.duration
  const close=(a,b)=>assert.ok(Math.abs(a-b)<0.001,a+' differs from '+b)

  for(const [i,chapter] of scene.chapters.entries()){
    const [start,end]=chapter.timeRange
    close(start,scene.chapters[i-1]?.timeRange[1]??0)
    assert.ok(sched.shots.some(s=>Math.abs(s.at[0]*sched.duration-start)<0.001),chapter.title)
    assert.ok(end>start)
  }
  close(scene.chapters.at(-1).timeRange[1],sched.duration)
  close(sched.displayToSim(sched.duration),sched.duration)
  for(const [i,shot] of sched.shots.entries()){
    close(shot.at[0],sched.shots[i-1]?.at[1]??0)
    const frame=inst.getCamera((shot.at[0]+shot.at[1])*sched.duration/2)
    const distance=Math.hypot(...frame.eye.map((n,k)=>n-frame.aim[k]))
    if(shot.aim==='ivory_mage.eye_L'){
      // An eye insert uses a surface socket. Check all three points against
      // the head radius and ensure the lens is outside the visible hemisphere.
      for(const u of [.01,.5,.99]){
        const seconds=time(shot,u),camera=inst.getCamera(seconds)
        const eye=inst.anchors.sample(shot.aim,sched.displayToSim(seconds))
        const center=inst.anchors.sample('ivory_mage.head',sched.displayToSim(seconds))
        const direction=camera.eye.map((v,k)=>v-eye[k])
        const outward=eye.map((v,k)=>v-center[k])
        assert.ok(Math.hypot(...direction)>.45)
        assert.ok(direction.reduce((sum,v,k)=>sum+v*outward[k],0)>0)
        eye.forEach((v,k)=>close(v,camera.aim[k]))
      }
    }else if(typeof shot.aim==='string')assert.ok(distance>=2,shot.as+' clips the dummy')
  }
  close(sched.shots.at(-1).at[1],1)

  for(const [name,seconds] of [['dusk_ignition_flare',3.9],['crimson_staff_charge',7.23],['ambush_lethal_charge',32.5]]){
    inst.update(seconds,[0,0])
    const target=inst.anchors.get(actor(name).anchor)
    const local=actor(name).doc.anchors.origin
    const pos=object(name).localToWorld(object(name).position.clone().fromArray(local)).toArray()
    for(let k=0;k<3;k++){
      close(pos[k],target[k])
      close(inst.anchors.get(name+'.origin')[k],target[k])
    }
  }

  const salvo=actor('prism_barrage'),wall=actor('ivory_absorb_hex')
  const attack=props(salvo.as),shield=props(wall.as)
  assert.equal(attack.from,'dusk_mage.staff_orb')
  assert.equal(attack.to,wall.as+'.origin')
  assert.equal(shield.shape,'wall')
  for(const key of ['yaw','pitch','count','spread'])assert.equal(attack[key],shield[key])
  for(const key of ['impactAt','lastImpactAt'])close(time(salvo,attack[key]),time(wall,shield[key]))
  // Every shot leaves the orb where it is at its own moment and ends on the glass.
  const {muzzle,goal,shots}=(object(salvo.as).getObjectByName('Heads') as RenderNode).material.uniforms
  inst.update(time(salvo,.3),[0,0])
  for(let i=0;i<attack.count;i++){
    const phase=attack.impactAt+(attack.lastImpactAt-attack.impactAt)*i/(attack.count-1)
    close(shots.value[i].x,phase)
    const orb=inst.anchors.sample(attack.from,sched.displayToSim(time(salvo,.3))+(phase-.3)*(salvo.at[1]-salvo.at[0])*sched.duration-shots.value[i].y)
    muzzle.value[i].toArray().forEach((v,k)=>close(v,orb[k]))
    close(goal.value[i].x,wall.position[0])
    assert.ok(Math.hypot(goal.value[i].y-wall.position[1],goal.value[i].z-wall.position[2])<=shield.spread+0.001)
  }
  // The mirror throws the beam back by the law of reflection.
  const tilted=props('ivory_midair_hex'),beam=props('aerial_dusk_zoltraak'),back=props('mirror_return')
  assert.equal(tilted.shape,'wall')
  assert.equal(back.from,beam.to)
  const way=({yaw,pitch})=>{const y=yaw*Math.PI/180,p=pitch*Math.PI/180;return [Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)]}
  const moment=sched.displayToSim(13.1),from=inst.anchors.sample(beam.from,moment),at=actor('ivory_midair_hex').position
  const span=Math.hypot(...at.map((v,k)=>v-from[k])),coming=at.map((v,k)=>(v-from[k])/span),normal=way(tilted)
  const along=2*coming.reduce((s,v,k)=>s+v*normal[k],0),leaving=way(back)
  assert.ok(coming.reduce((s,v,k)=>s+(v-along*normal[k])*leaving[k],0)>.995,'the reflection leaves the mirror line')
  const amber=actor('dusk_break_hex_shatter')
  assert.equal(props(amber.as).shape,'single')
  close(sched.outcome.breakAt,time(amber,props(amber.as).impactAt))
  inst.update(53,[0,0])
  assert.equal(object('dusk_mage').visible,false)
  assert.equal(object('ivory_mage').visible,true)
  inst.update(6,[0,0])
  assert.equal(object('dusk_mage').visible,true)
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
