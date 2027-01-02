import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/blocks/runtime.js'
import {combatToCreativeDoc} from '../src/catalog/creativeConvert.js'
import {createComposition} from '../src/core/compose.js'
import {blockBuilderOf,createBlockContext,defaultsForBlock} from '../src/core/blocks.js'
import {createCombat} from '../src/combat/runtime.js'
import {planCombat,powers} from '../src/combat/plan.js'
import {validate} from '../src/core/document/validate.js'

const kind='blk-angelic-strike'
const palette=['#785127','#ffab26','#ffe59a']
const seed=214
function build(params={},duration=7.24){
  const ctx=createBlockContext({palette,seed,duration})
  const clip=blockBuilderOf(kind)(ctx,{...defaultsForBlock(kind),...params})
  return {ctx,clip,take:clip.take}
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' differs from '+b)

test('each power keeps the special combat timeline, eye, aim and hero pose in Creative',()=>{
  for(const power of Object.keys(powers)){
    const config={type:'special',power,seed,colors:palette,variant:'angelic',impact:'launch',force:154}
    const doc=combatToCreativeDoc(config)
    const plan=planCombat(config)
    assert.equal(doc.layers.length,1)
    assert.equal(doc.layers[0].effect.render.kind,kind)
    assert.equal(doc.layers[0].effect.render.params.power,power)
    assert.ok(validate(doc).ok)
    near(doc.duration,plan.duration)
    near(doc.beats.find(b=>b.id==='impact').at,plan.events[0].contact/plan.duration)
    const combat=createCombat(config)
    const fx=createComposition(doc)
    let camera
    fx.group.traverse(o=>{if(o.userData.blockCamera)camera=o.userData.blockCamera})
    for(const t of [plan.beats[0].angel.hover,plan.events[0].contact+.012]){
      combat.update(t)
      fx.update(t)
      fx.group.updateMatrixWorld(true)
      const frame=camera(1.7)
      const original=combat.getCamera(t,1.7)
      near(frame.fov,original.fov)
      for(const field of ['eye','aim'])frame[field].forEach((value,i)=>near(value,original[field][i]))
      const hero=fx.group.getObjectByName(combat.cast.hero.rig.group.name)
      hero.position.toArray().forEach((value,i)=>near(value,combat.cast.hero.rig.group.position.getComponent(i)))
    }
    fx.dispose()
    combat.dispose()
  }
})

test('angel options preserve a three-color input, retime a take and release the camera',()=>{
  for(const wingMotion of ['falcon','flutter','butterfly']){
    const {ctx,clip,take}=build({wings:false,impactFx:false,hostVisible:false,wingMotion},10)
    const recipe=JSON.parse(take.previewKey)
    assert.equal(recipe.wingMotion,wingMotion)
    assert.deepEqual(recipe.colors.slice(0,4),[...palette,'#fffce9'])
    clip.update(4)
    assert.ok(take.angel.roots.every(wing=>!wing.visible))
    assert.equal(take.cast.hero.rig.group.visible,false)
    const eye=ctx.group.userData.blockCamera(1.4).eye
    const expected=take.getCamera(.4*take.duration,1.4).eye
    eye.forEach((v,i)=>near(v,expected[i]))
    clip.update(take.plan.events[0].contact/take.duration*10)
    assert.equal(take.getPostFx().impact,0)
    clip.dispose()
    assert.equal(ctx.group.children.length,0)
    assert.equal(ctx.group.userData.blockCamera,undefined)
  }
})

test('body, wings and stage scale independently and a seek preserves the wing locations',()=>{
  const base=build(),larger=build({wingSpan:1.35,sceneScale:1.7,bodyScale:1.1})
  base.clip.update(2.1)
  larger.clip.update(2.1)
  const target=larger.take.angel.roots[0],source=base.take.angel.roots[0]
  assert.ok(target.visible&&source.visible)
  assert.notDeepEqual(target.children[0].instanceMatrix.array,source.children[0].instanceMatrix.array)
  near(larger.take.cast.hero.rig.group.scale.x,base.take.cast.hero.rig.group.scale.x*1.1)
  const frame=larger.ctx.group.userData.blockCamera(1.5)
  const rest=base.ctx.group.userData.blockCamera(1.5)
  frame.aim.forEach((v,i)=>near(v,rest.aim[i]*1.7))
  const before=target.position.clone()
  larger.clip.update(3.43)
  larger.clip.update(2.1)
  near(target.position.distanceTo(before),0)
  base.clip.dispose()
  larger.clip.dispose()
})
