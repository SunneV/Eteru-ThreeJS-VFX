import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {DataUtils} from 'three'
import '../src/runtime.js'
import {entryOf,recordOf,search} from '../src/api/catalog.js'
import {defaultState} from '../src/api/state.js'
import {createVFX} from '../src/engine/engine.js'
import {cameraOf} from '../src/core/registry.js'
import {stormFlight} from '../src/packs/butterflies/storm/flight.js'
import {giantSeats,giantStroke,seatAt} from '../src/packs/butterflies/storm/giant.js'
import {PERCH,PICTURES,SHAPES,STORM,stormPlan,stormRecord} from '../src/packs/butterflies/storm/score.js'
import {dice} from '../src/core/formKit/recipe.js'

const id=5108,few=110
const flown=new Map()
function flight(seed,count=few){
  const key=seed+'/'+count
  if(!flown.has(key))flown.set(key,stormFlight({count,own:stormPlan(seed),seed}))
  return flown.get(key)
}
const at=(f,i,t)=>{const o=(i*f.frames+Math.round(t*60))*4;return f.track.subarray(o,o+4)}

test('the storm stands on the shelf of the butterflies and is found by what it is',()=>{
  const preset=recordOf(id)
  assert.equal(preset.short,'Butterfly Storm')
  assert.equal(preset.cat,recordOf(5105).cat)
  for(const words of ['swarm butterfly','motyle','giant wings'])assert.ok(search(words,{},{limit:60}).items.some(e=>e.id===id),words)
  assert.deepEqual(entryOf(preset).seedDecides,stormRecord.seed)
  assert.ok(preset.contacts.every(c=>c.at>0&&c.at<1&&c.point.every(Number.isFinite)))
})

test('the seed decides how many come, how they whirl, whose outline the giant has and its colours',()=>{
  const plans=Array.from({length:400},(_,i)=>stormPlan(i*7919+3)),[least,most]=stormRecord.seed.count
  assert.deepEqual(stormPlan(3),plans[0])
  assert.ok(plans.every(p=>p.count>=least&&p.count<=most))
  assert.ok(new Set(plans.map(p=>p.count)).size>120)
  assert.equal(new Set(plans.map(p=>p.layout)).size,stormRecord.seed.layout)
  assert.equal(new Set(plans.map(p=>p.shape)).size,SHAPES.length)
  assert.equal(new Set(plans.map(p=>p.picture)).size,PICTURES.length)
  assert.equal(new Set(plans.map(p=>p.direction)).size,2)
})

test('the same seed flies the same way and another one does not',()=>{
  const again=stormFlight({count:few,own:stormPlan(11),seed:11})
  assert.ok(Buffer.from(again.track.buffer).equals(Buffer.from(flight(11).track.buffer)))
  assert.ok(!Buffer.from(flight(12).track.buffer).equals(Buffer.from(again.track.buffer)))
})

test('nobody jumps: places, wings and turns move softly from frame to frame',()=>{
  for(const seed of [0,9,11,4294967295]){
    const f=flight(seed),turns=f.maps.turns.image.data
    assert.ok(f.track.every(Number.isFinite),'finite '+seed)
    let step=0,tip=0,jerk=0,wing=0,turn=0
    for(let i=0;i<f.count;i++){
      for(let k=1;k<f.frames;k++){
        const o=(i*f.frames+k)*4,a=f.track
        const far=Math.hypot(a[o]-a[o-4],a[o+1]-a[o-3],a[o+2]-a[o-2]),t=k/60
        // Seated in the giant they go with the tip of a wing six metres long.
        if(t>STORM.gathers+1&&t<STORM.leaves+1)tip=Math.max(tip,far);else{
          step=Math.max(step,far)
          if(k>1&&t>STORM.bursts+.6&&f.sizes[i*f.slow+(k>>1)])jerk=Math.max(jerk,Math.hypot(...[0,1,2].map(c=>a[o+c]-2*a[o+c-4]+a[o+c-8])))
        }
        wing=Math.max(wing,Math.abs(a[o+3]-a[o-1]))
      }
      for(let k=1;k<f.slow-1;k++){
        const o=(i*2*f.slow+k)*4
        let dot=0,far=0
        for(let c=0;c<4;c++){const x=DataUtils.fromHalfFloat(turns[o+c]);dot+=x*DataUtils.fromHalfFloat(turns[o+c-4]);far+=x*x}
        assert.ok(far>.98&&far<1.02,'unit turn')
        turn=Math.max(turn,2*Math.acos(Math.min(1,Math.abs(dot))))
      }
    }
    assert.ok(step<.55&&tip<1,seed+' moved '+step+' '+tip)
    assert.ok(jerk<.065,seed+' jerked '+jerk)
    assert.ok(wing<1,seed+' folded '+wing)
    assert.ok(turn<.4,seed+' turned '+turn)
  }
})

test('they sleep unseen, all join the giant and one stays before the eye',()=>{
  for(const seed of [0,9,11]){
    const f=flight(seed),own=stormPlan(seed),stroke=giantStroke(),{places}=giantSeats(few,own,dice(seed,701)),sit=new Float32Array(9)
    for(let i=0;i<few;i++){
      assert.ok(f.sizes[i*f.slow]<.01,'seen at the start')
      assert.ok(f.sizes[i*f.slow+Math.round((STORM.take-.05)*30)]<.004,'seen at the end')
      for(const moment of [STORM.raises+.15,STORM.beats,STORM.again]){
        const t=Math.round(moment*60)/60
        seatAt(places[i],stroke,t,sit)
        const p=at(f,i,t)
        assert.ok(Math.hypot(p[0]-sit[0],p[1]-sit[1],p[2]-sit[2])<.02,seed+' is off its place at '+t)
      }
    }
    const p=at(f,0,STORM.stays+.4)
    assert.ok(Math.hypot(...PERCH.map((x,k)=>p[k]-x))<.35,'the last one is elsewhere')
    assert.ok(at(f,0,STORM.stays-.12)[3]>1.1&&at(f,0,STORM.stays+.2)[3]<.7,'it does not open its wings')
  }
})

test('less detail draws fewer of them and every picture leaves the card once',()=>{
  const state={...defaultState(id),seed:11,density:1},sizes=[]
  for(const lod of [0,1,2]){
    const fx=createVFX({...state,lod}),calls=new Map()
    fx.update(stormRecord.previewAt)
    let copies=0
    fx.group.traverse((m:RenderNode)=>{
      if(m.name.startsWith('Butterflies of'))copies=m.geometry.instanceCount
      for(const {value} of Object.values(m.material?.uniforms??{})){
        // The printed pages belong to their render target.
        if(!value?.isTexture||value.isRenderTargetTexture||value.userData.shared||calls.has(value))continue
        calls.set(value,0);value.addEventListener('dispose',()=>calls.set(value,calls.get(value)+1))
      }
    })
    fx.dispose();fx.dispose()
    assert.ok(calls.size>=4,'maps '+calls.size)
    for(const [map,times] of calls)assert.equal(times,1,(map.name||map.constructor.name)+' '+map.image?.width)
    sizes.push(copies)
  }
  assert.ok(sizes[0]>=720&&sizes[1]<.5*sizes[0]&&sizes[2]<.25*sizes[0],sizes.join(' '))
})

test('the camera path is finite and never dives under the lake',()=>{
  const state={...defaultState(id),viewMode:'cinematic'},camera=cameraOf(state)
  for(let p=0;p<=1;p+=.02){
    const {eye,aim,lens,half}=camera.frame(state,p)
    assert.ok([...eye,...aim,lens,half].every(Number.isFinite)&&eye[1]>.3,'at '+p)
  }
})

test('WebGL: an empty start and end, the same picture after a seek',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async t=>{
  const {createRenderer}=await import('../mcp/render/browser.mjs')
  const renderer=createRenderer({root:fileURLToPath(new URL('../',import.meta.url)),profiles:'build/butterflystorm/browser'})
  t.after(()=>renderer.close())
  const coverage=f=>{let a=0;for(let i=3;i<f.data.length;i+=4)a+=f.data[i];return a/(255*f.width*f.height)}
  const shot=(seed,times,lod=0)=>renderer.render({settings:{...defaultState(id),seed,lod,density:1},times,width:216,height:126,transparent:true})
  const [frame,end,start,again]=await shot(11,[stormRecord.previewAt,STORM.take-1/60,0,stormRecord.previewAt])
  assert.ok(coverage(frame)>.04,'empty preview')
  assert.ok(coverage(start)<.003&&coverage(end)<.003,'visible at the seam')
  assert.ok(frame.data.every((c,j)=>c===again.data[j]),'changed after a seek')
  const [other]=await shot(12,[stormRecord.previewAt])
  assert.ok(other.data.some((c,j)=>c!==frame.data[j]),'ignored the seed')
})
