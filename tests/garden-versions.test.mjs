import test from 'node:test'
import {createHash} from 'node:crypto'
import {windAt} from '../src/engine/engine.js'
import {railFit} from '../src/packs/grove/garden/framing.js'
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
  assert.equal(revised.length,entries.length)
  assert.deepEqual([...ids].sort(),entries.map(e=>e.id).sort())
  assert.deepEqual(Object.keys(reviews).sort(),Object.keys(firstReviews).sort())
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
    for(const focus of [0,1,2,3,4]){
      const a=studyArea(first,focus,second),b=studyArea(second,focus,first)
      assert.deepEqual(a.target,b.target,key)
      assert.equal(a.pitch,b.pitch,key)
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
  const tick=render(group,{density:1,...s,lod,naturalLight:.45,snowLoad:1})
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

test('Studio, export and distant views use the same revised recipes within the geometry budget',()=>{
  const cost=sizes=>sizes.reduce((n,[,vertices])=>n+vertices,0)
  for(const {id,key} of revised){
    const before={...defaultState(id),growthStage:2}
    const s=withVersion(before,2)
    const high=build(s,0,true),low=build(s,2,true)
    assert.deepEqual(build(s,0,false),high,key)
    assert.notDeepEqual(build(before,0,false),high,key)
    assert.ok(high.length<=12&&cost(high)<=110000,key)
    assert.ok(cost(low)>0&&cost(low)<.4*cost(high),key)
    for(const pass of [high,low]){
      assert.ok(pass.some(([name,n])=>n>0&&(name==='Snow'||name==='Sprays')),key)
    }
  }
})

// Freeze only structural values. Round lengths before hashing so small
// changes in transcendental functions do not become platform differences.
function structure(plant){
  const paths=parts=>parts.map(p=>[p.path,p.base??p.width,p.tip??p.count,p.form??p.bark])
  const shapes=parts=>parts.map(p=>[p.at,p.radii??p.radius,p.form])
  return [paths(plant.branches),paths(plant.sprays),shapes(plant.clouds),shapes(plant.accents)]
}

function layoutSignature(group){
  const rows=entries.filter(s=>s.group===group).map(s=>structure(plantFor(s.variant,s.id,1,false)))
  const data=JSON.stringify(rows,(_k,v)=>typeof v==='number'?Math.round(v*100000):v)
  return createHash('sha256').update(data).digest('hex').slice(0,20)
}

test('published V1 branch, leaf and flower positions match the original catalogue',()=>{
  const published={
    conifers:'459691028735a2e1513a',
    sculpted:'0829ce41bafb96e73ea8',
    broadleaf:'f6410a3381d6d64c3c62',
    orchard:'d6a446f7f0f762d29010',
    palms:'0608c3e06dac970e4b1f',
    exotic:'f35efc9379b13fa551bc',
    shrubs:'10f981a62023c4d02fef',
    flowers:'fbedd0b2f700a33cf308',
    ancients:'3f66be85ceb974871d12',
    cliffs:'2950d78c5b098beade3d'
  }
  for(const [group,expected] of Object.entries(published))assert.equal(layoutSignature(group),expected,group)
})

test('revised connecting wood shares its tip load with every shoot at the fork',()=>{
  let count=0
  for(const {variant,key} of revised){
    const p=plantFor(variant,undefined,1,true),joints=new Map()
    for(const twig of p.twigs)for(const [i,point] of twig.path.entries()){
      const address=point.join(',')
      const state=[twig.weights[i],...twig.rig[i]]
      if(joints.has(address)){
        assert.deepEqual(state,joints.get(address),key)
        count++
      }else joints.set(address,state)
    }
  }
  assert.ok(count>1000)
})

test('Studio gusts close at the playback rate and the rail fits the peak once',()=>{
  const s=withVersion(defaultState(5119),2)
  for(const rate of [.5,1,1.25,2]){
    const settings={...s,rate,direction:143,gusts:.76}
    const period=s.duration/(s.energy*rate)
    assert.deepEqual(windAt(settings,0),windAt(settings,period))
    assert.notDeepEqual(windAt(settings,0),windAt(settings,period*.27))
    const [x,z]=windAt(settings,0),[a,b]=windAt(settings,period-.001)
    assert.ok(Math.hypot(x-a,z-b)<.01)
  }
  for(const {variant,key} of revised){
    const p=plantFor(variant,undefined,1,true)
    const {fit}=studyArea(p,0)
    const view=[.14,1.435,{fov:35,aspect:.53}]
    assert.ok(fit(...view,4.8)>=fit(...view,0),key)
    const a=railFit(p,false,4.8,280,.28)
    assert.equal(a,railFit(p,false,4.8,280,.28),key)
    assert.notEqual(a,railFit(p,false,4.8,90,.28),key)
    assert.ok(a.half>0&&a.fitAspect>0,key)
  }
})

test('double density leaves room for full snow and an optional depth pass',()=>{
  for(const {id,key,variant} of revised){
    const base=withVersion(defaultState(id),2)
    const s={...base,growthStage:2,density:2}
    const sum=passes=>passes.reduce((v,[,count])=>v+count,0)
    const full=sum(build(s,0,true)),far=sum(build(s,2,true))
    assert.ok(full<=110000&&far<.4*full,key+' '+full+' / '+far)
    if(variant%8===3){
      const young={...s,seed:42,growthStage:0}
      assert.ok(sum(build(young,0,true))<=110000,key)
    }
  }
})

test('the three hanging broadleaf trees keep their own blade margins across detail levels',()=>{
  for(const [id,kind] of [[5116,6],[5117,8],[5119,7]])for(const lod of [0,2]){
    const s=withVersion(defaultState(id),2),group=new Group()
    const draw=formOf(s.form)
    draw(group,{...s,density:1,lod})(2.9,2.4,0)
    const {pigment}=group.getObjectByName('Sprays').geometry.attributes
    const tags=new Set()
    for(let i=0;i<pigment.count;i++){
      const blade=pigment.getX(i)
      if(blade>5.85)tags.add(blade)
    }
    assert.deepEqual([...tags],[kind+(lod===0?0:.25)],String(id))
    disposeTree(group)
  }
})
