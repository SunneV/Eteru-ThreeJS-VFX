import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {Group} from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {formOf,runtimeOf} from '../src/core/registry.js'
import {defaultState} from '../src/api/state.js'
import {versionsOf,withVersion} from '../src/catalog/versions.js'
import {redraws} from '../src/catalog/authored.js'
import {plantFor} from '../src/packs/grove/variants.js'
import {entries} from '../src/packs/grove/garden/list.js'
import {reviews,firstReviews} from '../scripts/grove-review/reviews.js'
import {studyArea} from '../scripts/grove-review/framing.js'

const ids=redraws[0].layeredCrown
const revised=entries.filter(e=>ids.includes(e.id))
const shape=p=>[p.branches,p.sprays,p.clouds,p.accents,p.extent]

test('a revised crown is opt-in and does not replace a published specimen',()=>{
  assert.equal(revised.length,7)
  assert.deepEqual(revised.map(e=>e.key).sort(),Object.keys(firstReviews).sort())
  for(const {id,key,variant} of entries){
    const a=defaultState(id),has=ids.includes(id)
    assert.equal(a.form,undefined)
    assert.deepEqual(versionsOf(id),has?[1,2]:[1])
    const old=plantFor(variant,id,1,false)
    assert.equal(plantFor(variant,id),old,key)
    if(!has)continue
    const next=withVersion(a,2)
    assert.equal(next.form,'layeredCrown')
    assert.equal(withVersion(next,1).form,undefined)
    for(const k of ['id','variant','seed','growthStage','snowLoad','duration','colors']){
      assert.deepEqual(next[k],a[k],key+' '+k)
    }
    const updated=plantFor(variant,id,1,true)
    assert.notDeepEqual(shape(old),shape(updated),key)
    assert.equal(plantFor(variant,id),old,key)
    assert.notDeepEqual(reviews[key],firstReviews[key])
  }
})

test('the seed rebuilds both editions after cache eviction, in either order',()=>{
  for(const {id,key,variant} of revised){
    const get=(seed,version)=>plantFor(variant,seed,2,version===2)
    const a=get(id,1),b=get(id,2)
    assert.notDeepEqual(shape(b),shape(get(0,2)),key)
    for(let i=1;i<=13;i++)get(i,i%2+1)
    const again=get(id,2)
    assert.notEqual(again,b)
    assert.deepEqual(shape(again),shape(b),key)
    assert.deepEqual(shape(get(id,1)),shape(a),key)
  }
})

test('paired views have a common pivot and lens, from root to crown',()=>{
  for(const {variant,key} of revised){
    const first=plantFor(variant,11,1,false),second=plantFor(variant,11,1,true)
    for(const focus of [0,1,2,3]){
      const a=studyArea(first,focus,second),b=studyArea(second,focus,first)
      assert.deepEqual(a.target,b.target,key)
      for(const aspect of [.44,1,16/9])for(const polar of [.012,1.42,2.48]){
        const view=[.14,polar,{fov:35,aspect}]
        const distance=a.fit(...view)
        assert.ok(Number.isFinite(distance)&&distance>0,key)
        assert.equal(distance,b.fit(...view),key)
      }
    }
  }
})

function build(s,lod,form){
  const group=new Group()
  const render=form?formOf(s.form):runtimeOf(s.kind).render
  const tick=render(group,{...s,density:1,lod,naturalLight:.45,snowLoad:1})
  tick(3.2,2.4,0)
  // Snow sits directly on pleated and feathered palm blades. Trees
  // with needle sprays or lobes have an extra layer of rounded caps.
  if(!group.getObjectByName('Snow')){
    const blades=group.getObjectByName('Sprays')
    assert.ok(blades.material.defines.BLADE)
    assert.equal(blades.material.uniforms.snow.value,1)
    assert.ok(blades.geometry.attributes.pigment.array.some((x,i)=>i%4===3&&x>0))
  }
  const sizes=[]
  for(const {geometry:g,name,visible} of group.children){
    if(!visible)continue
    sizes.push([name,g.attributes.position.count*(g.instanceCount??1)])
    assert.ok(g.attributes.position.array.every(Number.isFinite),name)
  }
  disposeTree(group)
  return sizes
}

test('Studio, export and distant views use the same seven recipes within the geometry budget',()=>{
  const cost=sizes=>sizes.reduce((n,[,vertices])=>n+vertices,0)
  for(const {id,key,group} of revised){
    const before={...defaultState(id),growthStage:2}
    const s=withVersion(before,2)
    const high=build(s,0,true),low=build(s,2,true)
    assert.deepEqual(build(s,0,false),high,key)
    assert.notDeepEqual(build(before,0,false),high,key)
    assert.ok(high.length<=12&&cost(high)<=110000,key)
    assert.ok(cost(low)>0&&cost(low)<.4*cost(high),key)
    assert.equal(high.some(([name])=>name==='Snow'),group!=='palms',key)
  }
})
