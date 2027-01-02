import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import '../src/runtime.js'
import * as api from '../src/api/index.js'
import {createStage} from '../src/stage/index.js'

const slug='archmage-gothic-duel'
const source=JSON.parse(readFileSync(new URL('../scenes/'+slug+'.scene.json',import.meta.url),'utf8'))
const ctx={library:{get:ref=>ref==='scene:'+slug?source:null}}
const sceneFx=actor=>'scene-fx:'+slug+'/'+actor

test('every duel effect loads as a standalone draft without the source rig or stage',async()=>{
  const before=JSON.stringify(source)
  for(const a of source.actors.filter(a=>!a.rig)){
    const doc=await api.get(sceneFx(a.as),ctx)
    assert.ok(api.validate(doc).ok,a.as)
    assert.ok(['composition','effect'].includes(doc.level))
    assert.equal(doc.id,undefined)
    assert.doesNotMatch(JSON.stringify(doc),/ivory_mage\.|nocturne_witch\.|stage\./)
    if(a.with?.palette)assert.deepEqual(doc.palette,a.with.palette)
    if(a.with?.duration)assert.equal(doc.duration,a.with.duration)
    if(a.effect?.render.params?.from)assert.equal(doc.render.params.from,undefined)
    const fx=await api.instantiate(JSON.parse(JSON.stringify(doc)))
    try{
      for(const p of [.1,.68,.3]){
        fx.update(fx.duration*p,[0,0])
        fx.group.updateMatrixWorld(true)
        fx.group.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),a.as))
      }
    }finally{fx.dispose()}
  }
  assert.equal(JSON.stringify(source),before)
})

test('the draft can be edited, rebound and resolved as a second scene',async()=>{
  const doc=await api.extractSceneEffect(source,'opening_golden_beam')
  assert.equal(doc.render.kind,'blk-force-beam')
  const params=doc.render.params
  params.from='mage.staff_orb'
  params.to='target.chest'
  const second={format:api.FORMAT,level:'scene',name:'Rebound beam',duration:3,actors:[
    {as:'mage',rig:{type:'mage'}},{as:'target',rig:{type:'knight'}},{as:'beam',effect:doc}
  ]}
  const result=await api.resolve(second)
  assert.equal(result.actors[2].effect.render.params.to,'target.chest')
  await assert.rejects(api.get(sceneFx('ivory_mage'),ctx),{code:'not_found'})
  await assert.rejects(api.get(sceneFx('../other'),ctx),{code:'invalid'})
  await assert.rejects(api.get(sceneFx('missing'),ctx),{code:'not_found'})
})

test('the pull follows the projected palm focus in simulation time and freezes at release',async t=>{
  let observed
  const fx=await api.instantiate(source,{createStage(spec,opts){
    const stage=createStage(spec,opts)
    const update=stage.update
    stage.update=(...args)=>{observed=args[3];update(...args)}
    return stage
  }})
  t.after(()=>fx.dispose())
  const boulders=fx.group.getObjectByName('ceiling_boulders')
  const batch:RenderNode=boulders.children.find((b:RenderNode)=>b.isInstancedMesh)
  const displayToSim=fx.schedule.displayToSim
  const at=t=>{
    fx.update(t)
    return batch?Array.from(batch.instanceMatrix.array):boulders.children.map(b=>b.position.toArray())
  }
  const after=at(35)
  assert.equal(batch?.count??boulders.children.length,90)
  const focus=t=>fx.anchors.sample('ivory_mage.gravity_focus',displayToSim(t))
  const release=observed.releaseAt
  assert.ok(Math.abs(release-displayToSim(34))<1e-4)
  assert.deepEqual(observed.center,fx.anchors.sample('ivory_mage.gravity_focus',release))
  at(31)
  assert.equal(observed.center,null)
  at(32.5)
  assert.deepEqual(observed.center,focus(32.5))
  assert.deepEqual(observed.center,fx.anchors.get('black_hole_abyssal_fx.origin'))
  assert.ok(observed.center[0]-fx.anchors.get('ivory_mage.hand_L')[0]>3)
  const center=observed.center
  at(33)
  assert.notDeepEqual(observed.center,center)
  assert.deepEqual(at(35),after)
  const bad=structuredClone(source)
  bad.stage.params.gravityField='missing'
  assert.equal(api.validate(bad).ok,false)
  const broken=structuredClone(source)
  broken.fields.find(f=>f.type==='attractor').anchor='missing.hand_L'
  assert.equal(api.validate(broken).ok,false)
})
