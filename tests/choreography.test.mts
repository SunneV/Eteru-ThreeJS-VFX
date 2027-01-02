import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'
import '../src/runtime.js'
import {createActor,actorSolver} from '../src/actors/index.js'
import {createStage} from '../src/stage/index.js'
import {compileScene,instantiateScene} from '../src/core/scene.js'
import {resolve,actionPlan,previewSettings,contextTags,CONTEXT_FILTERS} from '../src/api/index.js'
import {defaultState} from '../src/api/state.js'
import {effects,idOfKey} from '../src/catalog/collection.js'
import {createActionPreview} from '../src/actors/preview.js'
import {practiceInput} from '../src/ui/practice.js'

const vector=p=>new T.Vector3().fromArray(p)
const load=async file=>resolve(JSON.parse(await readFile(new URL('../scenes/'+file+'.scene.json',import.meta.url),'utf8')))
const sides:Record<string,[name:string,at:number][]>= {
  'archmage-gothic-duel':[
    ['opening_golden_beam',2.93],['hat_graze_laser',9.38],['golden_homing_ribbons',13.59],['ivory_inferno_torrent',19.85],
    ['witch_ice_volley_fx',6.9],['violet_counterwound_helix_fx',27.62],['climax_dual_beam_clash',41.3]
  ],
  'meadow-aqueduct-duel':[
    ['prism_barrage',5.35],['crimson_tracking_beam',8.28],['aerial_crimson_orbs',11.52],
    ['aerial_dusk_zoltraak',13.15],['flame_torrent_plume',14.75],
    ['pointblank_dusk_zoltraak',33.06],['staff_tip_beam_clash',34.22],['ivory_countershot',35.12]
  ]
}
for(const [file,shots] of Object.entries(sides)){
  test(file+' keeps every clip boundary continuous, even at the last tick of a loop',async t=>{
    const doc=await load(file)
    for(const spec of doc.actors.filter(a=>a.rig)){
      const rig=createActor(spec,{duration:doc.duration})
      t.after(()=>rig.dispose())
      for(const {at} of spec.rig.motions.slice(1)){
        const time=at[0]*doc.duration
        for(const socket of ['origin','head','staff_orb']){
          const before=vector(rig.sampleSocket(socket,time-.00002))
          const exact=vector(rig.sampleSocket(socket,time))
          const after=vector(rig.sampleSocket(socket,time+.00002))
          assert.ok(Math.max(before.distanceTo(exact),after.distanceTo(exact))<.005,spec.as+' '+socket+' jumps at '+time)
        }
      }
    }
  })
  test(file+' aims down the shaft, independent of camera or seek order',async t=>{
    const doc=await load(file)
    const scene=instantiateScene(compileScene(doc,{actorSolver}),{createActor,createStage,style:'cinematic',lod:0,palette:doc.palette})
    t.after(()=>scene.dispose())
    const point=key=>vector(scene.anchors.get(key))
    const samples=shots.flatMap(([name,at]):[string,number][]=>{
      const [a,b]=doc.actors.find(x=>x.as===name).at
      return [[name,at],...Array.from({length:9},(_,i):[string,number]=>[name,doc.duration*(a+(b-a)*(i+1)/10)])]
    })
    for(const [name,time] of samples.toReversed()){
      const spec=doc.actors.find(a=>a.as===name)
      const p=spec.effect.render.params
      scene.update(time,[0,0])
      const orb=point(p.from),hand=point(p.from.split('.')[0]+'.hand_R')
      const axis=orb.clone().sub(hand).normalize()
      const yaw=p.yaw*Math.PI/180,pitch=p.pitch*Math.PI/180
      const goal=p.to?point(p.to).sub(orb).normalize():new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
      const angle=axis.angleTo(goal)*180/Math.PI
      assert.ok(angle<1.5,name+' angle '+angle+'°')
      scene.getCamera(time)
      assert.ok(point(p.from).distanceTo(orb)<1e-6)
      // Two opposed beams leave their own orb and meet between the mages.
      const left:RenderNode=scene.group.getObjectByName(name).getObjectByName('clash-beam-left')
      if(left){
        scene.group.updateMatrixWorld(true)
        const half=left.material.uniforms.uSpan.value/2
        const line=new T.Line3(orb,point(p.to)),meet=left.localToWorld(new T.Vector3(half,0,0))
        assert.ok(left.localToWorld(new T.Vector3(-half,0,0)).distanceTo(orb)<1e-4)
        assert.ok(line.closestPointToPoint(meet,true,new T.Vector3()).distanceTo(meet)<.12,name+' meets off the line at '+time)
      }
    }
  })
}

test('the counter roll blends the final heading once, without an extra spin',async t=>{
  const doc=await load('meadow-aqueduct-duel')
  const mage=createActor(doc.actors.find(a=>a.as==='ivory_mage'),{duration:doc.duration})
  t.after(()=>mage.dispose())
  let prev
  for(let i=0;i<20;i++){
    const hand=vector(mage.sampleSocket('hand_R',33.95+i*.01))
    if(prev)assert.ok(prev.distanceTo(hand)<.105,'hand jumps '+prev.distanceTo(hand)+' m in 10 ms')
    prev=hand
  }
})

test('the actor, the contact edge and the counter sword meet at every combo beat',t=>{
  for(const [mode,count] of [['rush',3],['launch',4],['duel',3]] as const){
    const base=defaultState(idOfKey('classic:katana-draw'))
    const s=previewSettings(base,mode,'counter')
    const plan=actionPlan(s,mode,14,'katana','counter')
    const preview=createActionPreview(plan,s)
    t.after(()=>preview.dispose())
    assert.equal(plan.events.length,count)
    for(const at of plan.events.toReversed()){
      preview.update(at,{group:new T.Group()},new T.PointLight())
      const tip=vector(preview.actor.getSocket('weapon_tip'))
      const edge=vector(preview.actor.getSocket('weapon_base')).lerp(tip,.86)
      const guard=vector(preview.target.getSocket('weapon_mid'))
      assert.ok(guard.distanceTo(edge)<1e-5,mode+' '+at+' m '+guard.distanceTo(edge))
    }
  }
})

test('unarmed contacts follow the visible striking limb',t=>{
  for(const [key,socket,node] of [['classic:monks-fist','hand_R','dummy_hand_R'],['classic:spinning-kick','foot_R','dummy_kick_R']]){
    const s=defaultState(idOfKey(key))
    const plan=actionPlan(s)
    const preview=createActionPreview(plan,s)
    t.after(()=>preview.dispose())
    assert.equal(plan.socket,socket)
    preview.update(plan.events[0],{group:new T.Group()},new T.PointLight())
    const limb=preview.actor.group.getObjectByName(node)
    assert.ok(limb.visible)
    const point=limb.getWorldPosition(new T.Vector3())
    assert.ok(point.distanceTo(vector(preview.actor.getSocket(socket)))<1e-5)
    assert.ok(point.distanceTo(vector(preview.actor.sampleSocket(socket,s.duration*plan.events[0],s.duration)))<1e-5)
  }
})

test('practice input releases held attacks, queues rapid clicks, normalizes diagonals and cancels focus loss',()=>{
  const player=practiceInput()
  player.key('KeyD',true);player.key('KeyW',true)
  player.press()
  for(let i=0;i<60;i++)player.advance(1/60,1)
  assert.equal(player.frame.charge,1)
  assert.ok(player.frame.x===player.frame.z&&Math.hypot(player.frame.x,player.frame.z)<=5.6)
  player.release()
  assert.equal(player.frame.power,2)
  player.press();player.release()
  for(let i=0;i<50;i++)player.advance(1/60,1)
  assert.equal(player.frame.hits,2)
  player.cancel()
  const x=player.frame.x
  player.advance(.05,1)
  assert.equal(player.frame.x,x)
})

test('the picker and MCP share a complete vocabulary for every published action',()=>{
  for(const row of effects){
    const tags=contextTags(row)
    for(const [key,allowed] of Object.entries(CONTEXT_FILTERS))assert.ok(Object.hasOwn(allowed,tags[key]),row.id+' '+key)
  }
})
