import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3,PerspectiveCamera,MathUtils} from 'three'
import '../src/runtime.js'
import {resolve} from '../src/api/index.js'
import {SCENE_BY_ID} from '../src/catalog/scenes.js'
import {actorSolver,createActor} from '../src/actors/index.js'
import {createStage} from '../src/stage/index.js'
import {compileScene,instantiateScene} from '../src/core/scene.js'

const doc=JSON.parse(readFileSync(new URL('../scenes/archmage-gothic-duel.scene.json',import.meta.url),'utf8'))
const actor=name=>doc.actors.find(a=>a.as===name)
const seconds=(actor,phase)=>MathUtils.lerp(...actor.at as [number,number],phase)*doc.duration

test('the first reflection and the airborne finale use the moving sockets in display time',async t=>{
  const schedule=compileScene(await resolve(doc),{actorSolver})
  const scene=instantiateScene(schedule,{createActor,createStage,settings:{style:'cinematic'},lod:0,palette:doc.palette})
  t.after(()=>scene.dispose())
  const point=key=>new Vector3().fromArray(scene.anchors.get(key))
  const attached=(time,name,socket)=>{
    scene.update(time)
    assert.ok(point(name+'.origin').distanceTo(point(socket))<1e-5,name+' floats off the weapon')
  }

  attached(2.12,'ivory_ruby_ignition','ivory_mage.staff_orb')
  const beam=actor('opening_golden_beam')
  const shield=actor('witch_hex_shield')
  const {yaw,pitch,impactAt}=shield.effect.render.params
  const contact=seconds(shield,impactAt)
  // The head of the beam arrives when the glass answers and the hit is felt.
  const felt=doc.impacts.find(h=>h.point===beam.effect.render.params.to)
  assert.ok(Math.abs(contact-felt.at*doc.duration)<.02)
  assert.equal(beam.effect.render.params.to,actor('ricochet_beam').effect.render.params.from)
  scene.update(contact)
  const hit=point(beam.effect.render.params.to)
  const ray=hit.clone().sub(point(beam.effect.render.params.from)).normalize()
  const yawRad=MathUtils.degToRad(yaw),pitchRad=MathUtils.degToRad(pitch)
  const normal=new Vector3(Math.sin(yawRad)*Math.cos(pitchRad),Math.sin(pitchRad),Math.cos(yawRad)*Math.cos(pitchRad))
  const bounced=point(actor('ricochet_beam').effect.render.params.to).sub(hit).normalize()
  assert.ok(ray.reflect(normal).angleTo(bounced)<.01,'the outgoing beam must follow the shield normal')
  attached(3.66,'pillar_ricochet_explosion','pillar_ricochet_sparks.impact')

  scene.update(14.4)
  assert.ok(point('nocturne_witch.weapon_tip').distanceTo(new Vector3(...actor('witch_slam_crack').position))<.05)
  attached(37.5,'crescent_miniature_sun','ivory_mage.staff_orb')
  attached(39.8,'witch_cannon_core','nocturne_witch.staff_orb')
  for(const time of [41.3,42.7,40.6]){
    scene.update(time)
    const {from,to}=actor('climax_dual_beam_clash').effect.render.params
    scene.group.updateMatrixWorld(true)
    const a=point(from),b=point(to)
    for(const [side,target,sign] of [['left',a,-1],['right',b,1]] as const){
      const beam:RenderNode=scene.group.getObjectByName('clash-beam-'+side)
      const span=beam.material.uniforms.uSpan.value
      const start=beam.localToWorld(new Vector3(-span/2,0,0)),meet=beam.localToWorld(new Vector3(span/2,0,0))
      assert.ok(start.distanceTo(target)<1e-4,side+' beam must start at the staff')
      assert.ok((meet.x-target.x)*sign<0,side+' beam must run to the middle')
    }
    assert.ok(Math.abs(a.y-b.y)<.13&&Math.abs(a.x+b.x)<.12&&a.y>5,'both casters must hold the same aerial plane')
  }

  // The camera runs along with the head of the lance, including a backwards seek.
  for(const time of [2.46,2.77,2.62]){
    scene.update(time)
    const {eye,aim,fov}=scene.getCamera(time)
    const camera=new PerspectiveCamera(fov,16/9,.035,100)
    camera.position.fromArray(eye)
    camera.lookAt(...aim as [number,number,number])
    camera.updateMatrixWorld()
    const {from,to}=beam.effect.render.params
    const seen=[.02,.08,.2,.35,.5,.65,.8].map(k=>point(from).lerp(point(to),k).project(camera))
    assert.ok(seen.some(p=>Math.abs(p.x)<.95&&Math.abs(p.y)<.75&&p.z<1),'beam leaves frame at '+time)
  }
})

test('the returning volley matches the moving guard in space and time',()=>{
  const salvo=actor('witch_ice_volley_fx'),wall=actor('ivory_hex_dome')
  const a=salvo.effect.render.params,b=wall.effect.render.params
  assert.equal(a.to,wall.as+'.origin')
  for(const field of ['yaw','count','spread'])assert.equal(a[field],b[field])
  for(const field of ['impactAt','lastImpactAt']){
    assert.ok(Math.abs(seconds(salvo,a[field])-seconds(wall,b[field]))<.001)
  }
})

test('cathedral chapters open at the shot cuts and list effects used by the scene',()=>{
  const entry=SCENE_BY_ID['archmage-gothic-duel']
  assert.equal(entry.duration,doc.duration)
  assert.equal(entry.actorCount,doc.actors.length)
  assert.equal(entry.shotCount,doc.shots.length)
  const blocks=new Set(doc.actors.map(a=>a.use?.replace(/^key:/,'')??a.effect?.render?.kind))
  let previousEnd=0
  for(const chapter of entry.chapters){
    const [start,end]=chapter.timeRange
    assert.equal(start,previousEnd)
    assert.ok(doc.shots.some(s=>Math.abs(s.at[0]*doc.duration-start)<.001),chapter.title)
    for(const block of chapter.blocks)assert.ok(blocks.has(block),block+' missing from scene')
    previousEnd=end
  }
  assert.equal(previousEnd,doc.duration)
})

test('cathedral batches keep fracture pivots and deterministic rubble without a transmission pass',t=>{
  const stage=createStage(doc.stage)
  t.after(()=>stage.dispose())
  const group=stage.group
  const rubble=group.getObjectByName('ceiling_boulders').children[0]
  assert.ok(rubble.isInstancedMesh)
  assert.ok(group.getObjectByName('apse_rose'))
  const capture=time=>{
    stage.update(time)
    group.updateMatrixWorld(true)
    let meshes=0
    group.traverseVisible(obj=>{
      if(!obj.isMesh)return
      assert.ok(!obj.material.transmission)
      assert.ok(!obj.material.isShaderMaterial)
      meshes++
    })
    assert.ok(meshes<35,'avoid one draw per pillar flute or slab')
    return Array.from<number>(rubble.instanceMatrix.array)
  }
  capture(1)
  assert.equal(rubble.count,0)
  const orbit=capture(31.3)
  assert.equal(rubble.count,90)
  const resting=capture(41)
  for(let i=0;i<90;i++)assert.ok(resting[16*i+13]<1.4,'rubble remains suspended after release')
  assert.deepEqual(resting,capture(43))
  assert.deepEqual(orbit,capture(31.3))
  capture(1)
  assert.equal(rubble.count,0)
  assert.equal(stage.fractured,false)
})
