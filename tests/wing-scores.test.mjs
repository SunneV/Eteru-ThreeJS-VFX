import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import '../src/runtime.js'
import {byId} from '../src/catalog/collection.js'
import {scoreFlights} from '../src/shared/spirit/flights.js'
import {gestureWindows} from '../src/shared/spiritTechniques.js'
import {gestureFlights} from '../src/packs/gesture/flights.js'
import {gesture} from '../src/packs/gesture/renderer.js'
import {spirit} from '../src/packs/spirit/index.js'
import {curse} from '../src/packs/curse/index.js'
import {breath} from '../src/packs/breath/index.js'
import {disposeTree} from '../src/core/dispose.js'

const draws={spirit,curse,breath,gesture}
const inked=[2843,2849,2891,2894,3542,3546,3820,3835,3838,3847,3873,3889,3892,3894,3900]
const painted=[3301,3303,3310,3344,3350,3355,3358,3362,3365,3376,3383,3387,3390,3400]
const plansOf=r=>r.kind==='gesture'?gestureFlights(r).list.map(f=>f.plan):scoreFlights(r,gestureWindows(r)).list.filter(f=>!f.sails).map(f=>f.flight.plan)
function built(r,look){
  const group=new Group(),draw=draws[r.kind](group,{density:1,quality:'high',style:'cinematic',lod:0,...r})
  try{draw(.4*r.duration,.2,-.1);return look(group.children)}finally{disposeTree(group)}
}

test('every pair of wings strokes, the heaviest stroke while it stands open',()=>{
  for(const id of [...inked,...painted]){
    const plans=plansOf(byId.get(id))
    assert.ok(plans.length,`${id} has no flight`)
    for(const {strokes,unfolds,seconds,leaves} of plans){
      const [land]=strokes.reduce((a,b)=>b[2]>a[2]?b:a)
      assert.ok(land>.6*unfolds&&land<.75*seconds&&leaves<seconds,`${id}: ${land.toFixed(2)} of ${seconds.toFixed(2)} s`)
    }
  }
})

test('a moth beats faster than a crane and the seed is the rhythm',()=>{
  const pace=id=>Math.min(...plansOf(byId.get(id)).at(-1).strokes.map(s=>s[1]))/(id===2849?1.75:1)
  assert.ok(pace(2849)<.45*pace(3310),`${pace(2849).toFixed(2)} and ${pace(3310).toFixed(2)} s`)
  for(const id of [2849,3390]){
    const rhythms=new Set([1,2,3,4,5,6].map(seed=>JSON.stringify(plansOf({...byId.get(id),seed}).map(p=>p.strokes))))
    assert.equal(rhythms.size,6,String(id))
  }
})

test('only scores with wings or a quill pay for a flight',()=>{
  for(const id of [2801,2880,3501,3801,3302,3304,3318,3337])built(byId.get(id),meshes=>{
    for(const {geometry,material} of meshes){
      assert.ok(!geometry.attributes.air&&!material.vertexShader.includes('wingMap'),String(id))
      assert.ok(!Object.keys(material.uniforms).some(k=>/Map$/.test(k)),String(id))
    }
  })
})

test('feathers and their motes stay finite, above the ground and the same after a second build',()=>{
  for(const id of [2843,2876,2894,3546,3847])for(const lod of [0,3]){
    const read=()=>built({...byId.get(id),lod},meshes=>meshes.map(m=>[m.geometry.attributes.position,m.geometry.attributes.air,m.geometry.attributes.flight].filter(Boolean).map(a=>a.array.slice())))
    const first=read(),air=first[0][1]
    assert.ok(air.some(x=>x!==0),`${id} is not carried`)
    for(const parts of first)for(const array of parts)assert.ok(array.every(Number.isFinite),String(id))
    for(let i=1;i<first[1][0].length;i+=3)assert.ok(first[1][0][i]>0,`${id}: a mote under the ground`)
    assert.deepEqual(read(),first)
  }
})
