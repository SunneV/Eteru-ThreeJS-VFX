import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import '../src/runtime.js'
import {defaultState} from '../src/api/state.js'
import {createVFX} from '../src/engine/engine.js'
import {gateContact} from '../src/engine/events/flames.js'
import {babylonCatalog} from '../src/packs/babylon/catalog.js'

const shrine=babylonCatalog().find(s=>s.short==='Sand Stair')
const settings=defaultState(shrine.id)
const stone='Sand Stair · gilded relief',sand='Sand Stair · impact sand'

function take(options,verify){
  const fx=createVFX({...settings,...options})
  try{
    verify(phase=>{
      fx.update(fx.duration*phase)
      const mesh:RenderNode=fx.group.getObjectByName(stone),grains:RenderNode=fx.group.getObjectByName(sand)
      const {course,footing,carving}=mesh.geometry.attributes
      const {birth}=grains.geometry.attributes
      const {center,air}=grains.material.uniforms
      const top=Array.from({length:course.count},(_,i)=>course.getY(i))
      return {treads:top.slice(0,7),ribs:top.slice(7),feet:[...footing.array],trim:[...carving.array],
        strike:center.value.toArray(),wind:air.value.toArray(),seeds:[...birth.array.slice(0,12)],particles:birth.count}
    })
  }finally{fx.dispose()}
}

test('Sand Stair raises the stepped shrine, locks the wall from its centre and drops its outer ribs first',()=>{
  assert.equal(shrine.id,4412)
  assert.deepEqual(babylonCatalog().filter(s=>s.source==='steps'&&s.flight==='rake'&&s.impact==='wall'),[shrine])
  take({},frame=>{
    const raised=frame(.36),contact=frame(gateContact),rise=frame(.61)
    const full=frame(.735),fall=frame(.875)
    assert.ok(raised.treads.every((h,i,a)=>h>0&&(!i||h<a[i-1])))
    assert.ok(contact.ribs.every(h=>h===0))
    assert.ok(rise.ribs[5]>3&&rise.ribs[0]===0&&rise.ribs.at(-1)===0)
    assert.ok(full.treads.every(h=>h===0)&&full.ribs.every(h=>h>1))
    assert.ok(fall.ribs[5]>3&&fall.ribs[0]<1&&fall.ribs.at(-1)<1)
    assert.ok(frame(.98).ribs.every(h=>h===0))
    assert.deepEqual(frame(.735),full)
    assert.deepEqual(frame(.36),raised)
  })
})

test('grain budget and wind do not move the strike and seed variation survives low detail',()=>{
  const pose=options=>{
    let result
    take(options,frame=>{result=frame(.714)})
    return result
  }
  const main=pose({seed:0}),next=pose({seed:9471}),low=pose({seed:9471,lod:3,quality:'eco',direction:217})
  assert.deepEqual(main.strike,next.strike)
  assert.deepEqual(next.strike,low.strike)
  assert.notDeepEqual(main.trim,next.trim)
  assert.notDeepEqual(main.seeds,next.seeds)
  assert.notDeepEqual(next.wind,low.wind)
  assert.ok(low.particles<next.particles)
  for(const key of ['ribs','feet','trim','seeds'])assert.deepEqual(low[key],next[key])
})

test('WebGL: the wall, wind and falling sand replay identically after a seek',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async context=>{
  const {createRenderer}=await import('../mcp/render/browser.mjs')
  const root=fileURLToPath(new URL('../',import.meta.url))
  const renderer=createRenderer({root,profiles:'build/sand-stair/browser'})
  context.after(()=>renderer.close())
  for(const seed of [settings.seed,0,4294967295]){
    const [rise,peak,fall,back,end]=await renderer.render({settings:{...settings,seed,viewMode:'normal',
      mood:'none',shake:0},width:320,height:200,transparent:true,
      times:[.61,.735,.87,.735,.87].map(p=>p*settings.duration)})
    assert.equal(Buffer.compare(peak.data,back.data),0)
    assert.equal(Buffer.compare(fall.data,end.data),0)
    assert.notEqual(Buffer.compare(rise.data,peak.data),0)
    assert.notEqual(Buffer.compare(fall.data,peak.data),0)
  }
})
