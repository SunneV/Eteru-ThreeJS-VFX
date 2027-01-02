import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {pyreHold} from '../src/engine/events/flames.js'
import {mythosCatalog} from '../src/packs/mythos/catalog.js'
import {pyre} from '../src/packs/pyre/index.js'
import {pyreCatalog} from '../src/packs/pyre/catalog.js'
import {ritualCatalog} from '../src/packs/ritual/catalog.js'
import {mythos} from '../src/shared/mythos.js'
import {flies,looseFeathers,scoreFlights} from '../src/shared/mythosFlights.js'
import {spellContacts} from '../src/shared/spellContacts.js'
import {wingPlan} from '../src/shared/wings/index.js'

const spells=[...mythosCatalog(),...pyreCatalog(),...ritualCatalog()],cues=r=>r.score.split(/[ +]/)
const winged=spells.filter(r=>cues(r).some(flies)),holdOf=r=>r.kind==='pyre'?pyreHold(r.variant):null
const build=(r,more={})=>{
  const group=new T.Group(),full={style:'cinematic',quality:'high',lod:0,...r,...more},tick=r.kind==='pyre'?pyre(group,full):mythos(group,full,{fallback:mythosCatalog})
  return {group,tick,meshes:group.children}
}
const programs=r=>{const {group,meshes}=build(r),text=meshes.map((m:RenderNode)=>m.material.vertexShader).join('\n');disposeTree(group);return text}

test('every spell with wings or feathers flies them, the others keep their shaders',()=>{
  assert.ok(winged.length>50)
  for(const r of winged.filter((_,i)=>i%5===0))assert.match(programs(r),/vec3 airborne\(/,r.short)
  for(const r of spells.filter(r=>!winged.includes(r)).filter((_,i)=>i%23===0))assert.doesNotMatch(programs(r),/airborne|heart|flew|flown/,r.short)
})

test('the heaviest stroke lands on the blow of the spell',()=>{
  let struck=0
  for(const r of winged){
    const hold=holdOf(r),{list,clock}=scoreFlights(r,r.score,hold)
    const blows=spellContacts()(r).map(e=>[clock(e.at),e.power])
    for(const f of list)if(f.form==='wing'){
      // The plan the flight was made from is read back from its own numbers.
      const inside=blows.filter(([at])=>at>f.from+Math.max(.5,.17*f.seconds)&&at<f.from+.64*f.seconds).sort((a,b)=>b[1]-a[1])
      if(!inside.length||hold)continue
      const at=inside[0][0]-f.from,plan=wingPlan({seed:1,seconds:f.seconds,opens:.02*f.seconds,hits:f.hits,leaves:.64*f.seconds,size:4.7})
      assert.ok(Math.abs(f.hits[0]-at)<.01,r.short)
      assert.equal(plan.strokes.reduce((a,b)=>b[2]>a[2]?b:a)[0],f.hits[0])
      struck++
    }
  }
  assert.ok(struck>=4)
})

test('a pause stops the wings and the stroke comes after it',()=>{
  const r=winged.find(r=>holdOf(r)&&cues(r).includes('bird')),hold=holdOf(r),{group,tick,meshes}=build(r),flown=(meshes[0] as RenderNode).material.uniforms.flown
  const at=x=>{tick(x*r.duration);return flown.value}
  const before=at(hold[0]-.01),held=at(hold[0]+.02)
  assert.ok(before<held)
  assert.equal(at(hold[0]+hold[1]-.02),held)
  // Afterwards they move at the pace of the clock again.
  const a=at(hold[0]+hold[1]+.05),b=at(hold[0]+hold[1]+.1)
  assert.ok(Math.abs((b-a)/(.05*r.duration)-1)<.02)
  const {list}=scoreFlights(r,r.score,hold),wing=list.find(f=>f.form==='wing')
  assert.ok(wing.from+wing.hits[0]>held&&wing.from+wing.hits[0]<held+.5)
  assert.equal(at(hold[0]-.01),before)
  disposeTree(group)
})

test('loose feathers hang apart and coarser levels are cheaper',()=>{
  const some=looseFeathers(3211),other=looseFeathers(3212)
  assert.ok(some.length<=31)
  assert.notDeepEqual(some.map(f=>f.middle),other.map(f=>f.middle))
  for(const f of some)assert.ok(f.middle[1]>.6&&f.middle[1]<4.2)
  const r=winged.find(r=>cues(r).includes('bird')&&cues(r).includes('feather'))
  const costs=[0,1,2,3].map(lod=>{
    const {group,meshes}=build(r,{lod}),n=meshes.reduce((sum,m:RenderNode)=>sum+(m.geometry.index?.count??m.geometry.attributes.position.count)*(m.geometry.instanceCount<1e9?m.geometry.instanceCount:1),0)
    for(const m of meshes)for(const [name,a] of Object.entries((m as RenderNode).geometry.attributes))assert.ok(a.array.every(Number.isFinite),name)
    disposeTree(group)
    return n
  })
  for(let i=1;i<4;i++)assert.ok(costs[i]<costs[i-1],costs.join())
})
