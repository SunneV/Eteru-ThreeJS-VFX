import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3,PerspectiveCamera} from 'three'
import '../src/runtime.js'
import {instantiate,validate} from '../src/api/index.js'

const load=name=>JSON.parse(readFileSync(new URL('../scenes/'+name+'.scene.json',import.meta.url),'utf8'))
const duel=load('archmage-gothic-duel')
const meadow=load('meadow-aqueduct-duel')
const layer=(doc,name)=>doc.actors.find(a=>a.as===name)
const pos=(fx,name)=>fx.group.getObjectByName(name).getWorldPosition(new Vector3())
const point=(fx,name,time)=>fx.anchors.sample(name,fx.schedule.displayToSim(time))

test('the wall clears both weapons until it shatters and deflects the volley on its moving face',async t=>{
  const fx=await instantiate(duel)
  t.after(()=>fx.dispose())
  const wall=layer(duel,'ivory_hex_dome')
  const [a,b]=wall.at.map(x=>duel.duration*x)
  const end=a+(b-a)*(wall.effect.render.params.breachAt+.08)
  for(let n=0;n<=(b-a)*120;n++){
    const time=a+n/120
    const front=point(fx,'ivory_hex_dome.origin',time)[0]
    const {eye,aim}=fx.getCamera(time)
    assert.ok(eye[0]>front+1.5,'camera must remain in front of the wall at '+time)
    assert.ok(eye[0]-aim[0]>Math.abs(eye[2]-aim[2]),'charge must be seen head-on at '+time)
    for(const part of ['head','chest','hand_L','hand_R','weapon_tip','staff_orb']){
      assert.ok(front-point(fx,'ivory_mage.'+part,time)[0]>.34,part+' at '+time)
    }
    if(time<end)assert.ok(point(fx,'nocturne_witch.weapon_tip',time)[0]>front,'incoming staff at '+time)
  }
  // Every shot of the volley ends on the wall where it is at that moment.
  const volley=layer(duel,'witch_ice_volley_fx'),[from,to]=volley.at.map(x=>x*duel.duration)
  const {goal,shots}=(fx.group.getObjectByName('witch_ice_volley_fx').getObjectByName('Heads') as RenderNode).material.uniforms
  for(const time of [6.78,7.63,7.29]){
    fx.update(time)
    for(let i=0;i<volley.effect.render.params.count;i++){
      const hit=from+(to-from)*shots.value[i].x
      // The mark of a hit rides on with the wall.
      const front=fx.anchors.sample('ivory_hex_dome.origin',fx.schedule.displayToSim(Math.max(hit,time)))[0]
      assert.ok(Math.abs(goal.value[i].x-front)<.06,'shot '+i+' misses the wall at '+time)
    }
  }
})

test('the palm projects the horizon clear of the caster, and the closing camera frames both mages',async t=>{
  const fx=await instantiate(duel)
  t.after(()=>fx.dispose())
  for(let frame=0;frame<=195;frame++){
    const time=32+frame/120
    const focus=point(fx,'black_hole_abyssal_fx.origin',time)
    for(const part of ['head','hand_L','chest','staff_orb']){
      const body=point(fx,'ivory_mage.'+part,time)
      assert.ok(new Vector3(...focus).distanceTo(new Vector3(...body))>1.65,part+' at '+time)
    }
  }
  for(const time of [33.8,34,34.4,34.8,35,35.35]){
    const center=point(fx,'twin_counter_vortex.origin',time)
    assert.ok(point(fx,'nocturne_witch.chest',time)[0]-center[0]>2.5)
  }
  // The wide shots of the clash hold both mages, each close shot its own.
  const seen={'32_symmetrical_beam_clash':['ivory_mage','nocturne_witch'],'33_ivory_holds':['ivory_mage'],'34_witch_holds':['nocturne_witch'],'35_core_swells':['ivory_mage','nocturne_witch']}
  for(let n=0;n<=174;n++){
    const time=40.65+n/60
    const {eye,aim,roll,fov,shot}=fx.getCamera(time)
    const cam=new PerspectiveCamera(fov,16/9,.03,1000)
    cam.position.fromArray(eye)
    cam.lookAt(...aim as [number,number,number])
    cam.rotateZ(roll*Math.PI/180)
    cam.updateMatrixWorld()
    for(const name of seen[shot.as]){
      const p=new Vector3(...point(fx,name+'.head',time)).project(cam)
      assert.ok(Math.abs(p.x)<.94&&Math.abs(p.y)<.9,name+' leaves frame at '+time)
    }
  }
})

test('the duels open in full costume, Classic brings the plain figures back',async t=>{
  const fx=await instantiate(duel)
  t.after(()=>fx.dispose())
  assert.equal(fx.classicActors,false)
  assert.equal(meadow.stage.params.classicActors,false)
  fx.update(7.5)
  for(const id of ['ivory_mage','nocturne_witch']){
    fx.setClassicActors(true)
    const root=fx.group.getObjectByName(id)
    const before=new Map()
    root.traverseVisible((obj:RenderNode)=>{if(obj.isMesh)before.set(obj,[obj.material,obj.scale.clone()])})
    fx.setClassicActors(false)
    let added=0
    root.traverseVisible((obj:RenderNode)=>{
      if(!obj.isMesh||before.has(obj))return
      assert.equal(obj.userData.costume,true)
      let parent=obj.parent
      while(parent&&!/^(dummy_torso_pivot|dummy_head_pivot|mage_costume|weapon_hilt)$/.test(parent.name))parent=parent.parent
      assert.ok(parent,'clothing must belong to a part of the body')
      added++
    })
    // The costume covers the plain figure, it never changes it.
    fx.setClassicActors(true)
    for(const [mesh,[material,scale]] of before){
      assert.equal(mesh.material,material)
      assert.ok(mesh.scale.equals(scale))
      assert.ok(mesh.visible)
    }
    assert.ok(added>0)
  }
})

test('the butterfly keeps contact with the moving stamen for the entire hold at different scales',async t=>{
  assert.ok(validate(meadow).ok)
  const actor=layer(meadow,'finale_butterfly_flower')
  const effect=actor.effect
  for(const [flowerScale,butterflyScale] of [[1,.78],[.55,1.3],[1.8,.4]]){
    const doc=structuredClone(effect)
    doc.format=meadow.format
    doc.name='Flower landing'
    Object.assign(doc.render.params,{flowerScale,butterflyScale})
    const fx=await instantiate(doc)
    t.after(()=>fx.dispose())
    const root=fx.group
    root.position.set(-5,3,7)
    root.rotation.set(.16,-.45,.12)
    root.scale.setScalar(1.7)
    const pollen:RenderNode=root.getObjectByName('stamen')
    const body:RenderNode=root.getObjectByName('butterfly-body')
    const sample=phase=>{
      fx.update(phase*doc.duration)
      root.updateMatrixWorld(true)
      const distance=pos(fx,'stamen').distanceTo(pos(fx,'butterfly-body'))
      const contact=pollen.geometry.parameters.radius*pollen.getWorldScale(new Vector3()).x+
        body.geometry.parameters.radius*body.getWorldScale(new Vector3()).x
      return distance-contact
    }
    const land=doc.render.params.landAt
    assert.ok(sample(land-.18)>.01)
    for(const phase of [land,land+.025,.85,.98,.69,1,land]){
      assert.ok(Math.abs(sample(phase))<1e-6,'perch gap at '+phase)
    }
  }
})
