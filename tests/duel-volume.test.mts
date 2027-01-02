import type {RenderNode} from '../src/core/renderNode.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {writeFile,unlink} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import '../src/runtime.js'
import {exportDoc,extractSceneEffect,instantiate,validate} from '../src/api/index.js'
import {motionRails} from '../src/core/rails.js'
import {solvePose} from '../src/actors/clips.js'

const load=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url),'utf8'))
const source=load('scenes/archmage-gothic-duel.scene.json')
const demo=load('examples/furnace-breath.effect.json')

test('a standalone block module builds a native effect with its original shader',async t=>{
  const {makeTemplate}=await import('../scripts/assets.mjs')
  const result=await exportDoc(demo,'threejs-module',{loadTemplate:makeTemplate})
  const file=new URL('../tmp-furnace-'+randomUUID()+'.mjs',import.meta.url)
  await writeFile(file,result.files[0].data,{flag:'wx'})
  t.after(()=>unlink(file))
  const {createEffect}=await import(file.href)
  const fx=createEffect()
  t.after(()=>fx.dispose())
  fx.update(1.6)
  assert.ok(fx.group.getObjectByName('furnace-breath').material.uniforms.uReach.value>0)
})

test('Furnace Breath retains the moving socket and supports seek, LOD and texture disposal',async t=>{
  assert.equal(validate(demo).ok,true)
  const doc=await extractSceneEffect(source,'ivory_inferno_torrent')
  assert.equal(doc.render.params.breath,true)
  assert.equal(doc.render.params.quenchSource,undefined)
  const fx=await instantiate(demo)
  t.after(()=>fx.dispose())
  const box=()=>fx.group.getObjectByName('furnace-breath')
  const sample=time=>{
    fx.update(time)
    const uniforms=(box() as RenderNode).material.uniforms
    return [uniforms.uReach.value,uniforms.uWidth.value,uniforms.uEnv.value,uniforms.uPressure.value]
  }
  const first=sample(2.42)
  sample(3.84)
  sample(.085)
  assert.deepEqual(sample(2.42),first)
  assert.equal(first[3],0)
  assert.equal(sample(demo.duration)[2],0)
  let released=0
  ;(box() as RenderNode).material.uniforms.uEddies.value.addEventListener('dispose',()=>released++)
  fx.setLOD(2)
  assert.equal(released,1)
  assert.deepEqual(sample(2.42),first)
})

test('the moving water front can cool the plume, a distant or absent front cannot',async t=>{
  const scene=structuredClone(source)
  const flame=scene.actors.find(x=>x.as==='ivory_inferno_torrent')
  const coil=scene.actors.find(x=>x.as==='water_serpent_dome')
  scene.actors=[flame,coil]
  delete scene.stage
  delete scene.fields
  delete scene.outcome
  delete scene.links
  delete scene.shots
  delete scene.timeWarp
  scene.duration=4
  flame.at=[0,1]
  coil.at=[.35,.96]
  delete coil.anchor
  coil.position=[0,0,0]
  Object.assign(coil.effect.render.params,{coilHeight:4,radius:2.4,turns:1.55})
  Object.assign(flame.effect.render.params,{from:'',to:'',pitch:0,yaw:90,plumeReach:6,radius:2})
  const check=async doc=>{
    const fx=await instantiate(doc)
    t.after(()=>fx.dispose())
    return time=>{
      fx.update(time)
      return (fx.group.getObjectByName('furnace-breath') as RenderNode).material.uniforms.uPressure.value
    }
  }
  const value=await check(scene)
  assert.equal(value(.9),0)
  const peak=value(2.84)
  assert.ok(peak>.1)
  value(.4)
  assert.equal(value(2.84),peak)
  coil.position=[40,0,0]
  assert.equal((await check(scene))(2.84),0)
  scene.actors=[flame]
  assert.equal((await check(scene))(2.84),0)
})

test('reparameterized camera and character rails keep duration, endpoints and input data',()=>{
  const original=JSON.stringify(source)
  const {actors,shots}=motionRails(source)
  const check=(a,b)=>{
    assert.deepEqual(a.at,b.at)
    assert.deepEqual(a.path[0],b.path[0])
    assert.deepEqual(a.path.at(-1),b.path.at(-1))
  }
  for(const [i,s] of shots.entries())if(s.path)check(s,source.shots[i])
  for(const [i,a] of actors.entries())for(const [j,m] of (a.rig?.motions??[]).entries()){
    if(m.path)check(m,source.actors[i].rig.motions[j])
  }
  assert.equal(JSON.stringify(source),original)
})

test('a repeating flight gesture keeps moving through the cycle seam and settles at its destination',()=>{
  const motions=[{clip:'aerial_glide_chase',at:[0,1],from:[0,0,0],to:[8,0,0],speed:2}]
  const x=t=>solvePose(motions,t,[0,0,0],[0,0,0],1,'staff',4).rootPosition[0]
  assert.ok(Math.abs(x(.4999)-x(.5001))<.01)
  assert.equal(x(.5),4)
  assert.equal(x(1),8)
  const {actors}=motionRails(source)
  assert.equal(actors.find(a=>a.rig).rig.motionSeconds,source.duration)
})

test('classic and ornate actors share a clock, weapon socket and camera',async t=>{
  const scene=structuredClone(source)
  scene.stage.params.classicActors=true
  assert.equal(validate(scene).ok,true)
  const fx=await instantiate(scene)
  t.after(()=>fx.dispose())
  fx.update(17.78)
  const count=()=>{
    let n=0
    fx.group.traverseVisible((node:RenderNode)=>{if(node.isMesh)n++})
    return n
  }
  const camera=fx.getCamera(17.78)
  const socket=()=>fx.anchors.get('ivory_mage.staff_orb').slice()
  const start=socket(),simple=count()
  assert.equal(fx.classicActors,true)
  fx.setClassicActors(false)
  fx.update(17.78)
  assert.ok(count()>simple)
  assert.deepEqual(socket(),start)
  assert.deepEqual(fx.getCamera(17.78),camera)
  fx.setClassicActors(true)
  fx.update(17.78)
  assert.equal(count(),simple)
  assert.deepEqual(socket(),start)
})
