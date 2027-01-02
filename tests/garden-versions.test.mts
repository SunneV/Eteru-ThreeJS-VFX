import type {RenderNode} from '../src/core/renderNode.js'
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
import {versionOf,versionsOf,withVersion} from '../src/catalog/versions.js'
import {readVariation,variationLink} from '../src/ui/variation.js'
import {plantFor} from '../src/packs/grove/variants.js'
import {entries} from '../src/packs/grove/garden/list.js'
import {reviews} from '../scripts/grove-review/reviews.js'
import {studyArea} from '../scripts/grove-review/framing.js'

const shape=p=>[p.branches,p.sprays,p.clouds,p.accents,p.twigs,p.extent]

test('all garden presets open directly in their only edition and keep one review each',()=>{
  assert.equal(entries.length,80)
  assert.deepEqual(entries.map(e=>e.key).sort(),Object.keys(reviews).sort())
  for(const {id,key,variant} of entries){
    const s=defaultState(id)
    assert.equal(s.form,'layeredCrown',key)
    assert.equal(s.variant,variant,key)
    assert.deepEqual(versionsOf(id),[1])
    assert.equal(versionOf(s),1)
    assert.deepEqual(withVersion(s,1),s,key)
    // Links to an earlier revision still restore the exact seed. A link
    // created today must drop the obsolete query parameter.
    const url=new URL('https://example.test/?v=2&seed=3859417292')
    readVariation(s,url.searchParams)
    assert.equal(s.seed,3859417292,key)
    assert.equal(s.form,'layeredCrown',key)
    const clean=new URL(variationLink(s,url.href,true)).searchParams
    assert.equal(clean.get('seed'),'3859417292')
    assert.ok(!clean.has('v'))
  }
  for(const id of [4928,4929,4930]){
    assert.equal(defaultState(id).form,undefined)
    assert.deepEqual(versionsOf(id),[1])
  }
})

test('the same specimen returns after cache eviction and a change of seed',()=>{
  for(const {id,key,variant} of entries){
    const get=seed=>plantFor(variant,seed,2)
    const first=get(id)
    assert.equal(first,get(id))
    assert.notDeepEqual(shape(first),shape(get(0)),key)
    for(let i=1;i<=13;i++)get(i)
    const again=get(id)
    assert.notEqual(again,first)
    assert.deepEqual(shape(again),shape(first),key)
  }
})

test('both snow views use the same pivot and lens, from root to crown',()=>{
  for(const {variant,key} of entries){
    const plant=plantFor(variant,11,1)
    for(const focus of [0,1,2,3,4]){
      const a=studyArea(plant,focus),b=studyArea(plant,focus)
      assert.ok(a.target.every(Number.isFinite)&&Number.isFinite(a.pitch),key)
      assert.deepEqual(a.target,b.target,key)
      for(const aspect of [.44,1,16/9])for(const polar of [.012,1.42,2.48]){
        const view=[.14,polar,{fov:35,aspect},4.3]
        const distance=a.fit(...view as Parameters<typeof a.fit>)
        assert.ok(Number.isFinite(distance)&&distance>0,key)
        assert.equal(distance,b.fit(...view as Parameters<typeof b.fit>),key)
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
    const blades:RenderNode=group.getObjectByName('Sprays')
    assert.ok(blades.material.defines.BLADE)
    assert.equal(blades.material.uniforms.snow.value,1)
    assert.ok(blades.geometry.attributes.pigment.array.some((x,i)=>i%4===3&&x>0))
  }
  const sizes=[]
  for(const {geometry:g,name,visible} of group.children as import('../src/core/renderNode.js').RenderNode[]){
    if(!visible)continue
    sizes.push([name,g.attributes.position.count*(g.instanceCount??1)])
    assert.ok(g.attributes.position.array.every(Number.isFinite),name)
  }
  disposeTree(group)
  return sizes
}

test('Studio, export and distant views use one recipe within the geometry budget',()=>{
  const cost=sizes=>sizes.reduce((n,[,vertices])=>n+vertices,0)
  for(const {id,key} of entries){
    const s={...defaultState(id),growthStage:2}
    const high=build(s,0,true),low=build(s,2,true)
    assert.deepEqual(build(s,0,false),high,key)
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
  const rows=entries.filter(s=>s.group===group).map(s=>structure(plantFor(s.variant,s.id,1)))
  const data=JSON.stringify(rows,(_k,v)=>typeof v==='number'?Math.round(v*100000):v)
  return createHash('sha256').update(data).digest('hex').slice(0,20)
}

test('the single catalogue preserves the approved branch, leaf and flower positions',()=>{
  // Captured from the approved layouts before collapsing the two editions.
  const published={
    conifers:'803f81b2b1475c278889',
    sculpted:'4ac6ce4037c90cd9b96d',
    broadleaf:'320c6a10b4f55d3f90ca',
    orchard:'e77997b91b260392155f',
    palms:'1708d6174f9ab9c0c1a1',
    exotic:'edf3fb3ee7c689562699',
    shrubs:'d24adfd8fe2c69eb922b',
    flowers:'6624089ba50e5ffc9cfa',
    ancients:'124a6c611badc5a1e668',
    cliffs:'5ddb46b63508524362b6'
  }
  for(const [group,expected] of Object.entries(published))assert.equal(layoutSignature(group),expected,group)
})

test('connecting wood shares its tip load with every shoot at the fork',()=>{
  let count=0
  for(const {variant,key} of entries){
    const p=plantFor(variant),joints=new Map()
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
  const s=defaultState(5119)
  for(const rate of [.5,1,1.25,2]){
    const settings={...s,rate,direction:143,gusts:.76}
    const period=s.duration/(s.energy*rate)
    assert.deepEqual(windAt(settings,0),windAt(settings,period))
    assert.notDeepEqual(windAt(settings,0),windAt(settings,period*.27))
    const [x,z]=windAt(settings,0),[a,b]=windAt(settings,period-.001)
    assert.ok(Math.hypot(x-a,z-b)<.01)
  }
  for(const {variant,key} of entries){
    const p=plantFor(variant)
    const {fit}=studyArea(p,0)
    const view=[.14,1.435,{fov:35,aspect:.53}]
    assert.ok(fit(...view as [number,number],4.8)>=fit(...view as [number,number],0),key)
    const a=railFit(p,false,4.8,280,.28)
    assert.equal(a,railFit(p,false,4.8,280,.28),key)
    assert.notEqual(a,railFit(p,false,4.8,90,.28),key)
    assert.ok(a.half>0&&a.fitAspect>0,key)
  }
})

test('double density leaves room for full snow and an optional depth pass',()=>{
  for(const {id,key,variant} of entries){
    const base=defaultState(id)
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
    const s=defaultState(id),group=new Group()
    const draw=formOf(s.form)
    draw(group,{...s,density:1,lod})(2.9,2.4,0)
    const {pigment}=(group.getObjectByName('Sprays') as RenderNode).geometry.attributes
    const tags=new Set()
    for(let i=0;i<pigment.count;i++){
      const blade=pigment.getX(i)
      if(blade>5.85)tags.add(blade)
    }
    assert.deepEqual([...tags],[kind+(lod===0?0:.25)],String(id))
    disposeTree(group)
  }
})

test('WebGL: one specimen drives the snow comparison and keeps its load on exit',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:90000
},async t=>{
  const {launch}=await import('../scripts/cdp.mjs')
  const {build}=await import('esbuild')
  const {fileURLToPath}=await import('node:url')
  const entry=fileURLToPath(new URL('../scripts/grove-review/stage.js',import.meta.url))
  const bundle=await build({entryPoints:[entry],bundle:true,format:'iife',globalName:'Garden',write:false})
  const browser=await launch({profile:'build/garden/review'})
  t.after(()=>browser.close())
  const page=await browser.page()
  const check=await page.evaluate(bundle.outputFiles[0].text+`
    (()=>{
      const canvas=()=>document.createElement('canvas')
      const a=canvas(),b=canvas(),study=Garden.study(a)
      study.resize(327,354,1.25,b)
      study.open({variant:9,seed:3859417292,stage:2,natural:.45,snow:1})
      const specimen=study.model
      const snapshot=()=>{
        study.draw(2.45,4.3)
        return b.toDataURL()
      }
      const wet=snapshot()
      study.snow(0)
      const dry=snapshot()
      const scratch=canvas()
      scratch.width=a.width
      scratch.height=a.height
      scratch.getContext('2d').drawImage(a,0,0)
      const match=dry===scratch.toDataURL()
      study.snow(1)
      snapshot()
      study.resize(654,354,1.25)
      study.draw(2.45,4.3)
      const same=specimen===study.model
      const loaded=specimen.getObjectByName('Snow').visible
      study.dispose()
      return {same,match,loaded,different:wet!==dry}
    })()`)
  assert.deepEqual(page.errors,[])
  assert.deepEqual(check,{same:true,match:true,loaded:true,different:true})
})
