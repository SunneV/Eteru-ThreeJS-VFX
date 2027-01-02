import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {PerspectiveCamera,Vector3} from 'three'
import {effects,byId} from '../src/catalog/collection.js'
import {contacts} from '../src/engine/events/index.js'
import {shotPlan} from '../src/effects/ballistics/plan.js'
import {cameraCue,cameraPhase,cameraTime,frameAt,phaseAt,shotList} from '../src/engine/storyboard.js'
import {motionAt,createDirector} from '../src/engine/director.js'
import {createVFX} from '../src/engine/engine.js'

const options={style:'cinematic',height:0,density:1,rate:1,seed:1,scale:1,wind:2.4,gusts:.28,direction:72,main:true,
  turbulence:1,viewMode:'cinema',shot:'auto',shake:.54,travel:.74,smoothing:.68,cadence:'native',quality:'auto'}
const state=(id,changes={})=>({...options,...effects[id-1],seed:id,...changes})
test('every animated family has an English camera sequence with ordered, addressable cues',()=>{
  const families=new Set()
  for(const s of effects){
    const cfg=state(s.id)
    const list=shotList(cfg)
    if(s.shieldMode==='still'||s.shieldMode==='powered'){
      assert.equal(list.length,0,'#'+s.id)
      assert.ok(shotList({...cfg,shieldMode:'impact'}).length>=2,'#'+s.id)
      continue
    }
    assert.ok(list.length>=2,'#'+s.id)
    families.add(s.kind)
    for(const [i,[at,label]] of list.entries()){
      assert.ok(label&&Number.isFinite(at)&&at<1&&(i===0?at===0:at>list[i-1][0]),'#'+s.id)
    }
    assert.equal(shotList({...cfg,viewMode:'normal'}).length,0)
    assert.equal(shotList({...cfg,shot:'fixed'}).length,0)
  }
  assert.ok(families.size>=82)
})
test('camera clocks move independently between stepped poses and keep physical cuts causal',()=>{
  for(const id of [4549,4561,4601,4641,4767,4773]){
    const s=state(id,{style:'toon',cadence:'8',cameraCadence:'native'})
    const t=.28
    assert.equal(phaseAt(s,t),phaseAt(s,t+.01))
    assert.ok(cameraPhase(s,t)<cameraPhase(s,t+.01))
    assert.notDeepEqual(frameAt(s,t),frameAt(s,t+.01),'#'+id)
    const locked={...s,cameraCadence:'effect'}
    assert.deepEqual(frameAt(locked,t),frameAt(locked,t+.01))
    const explicit={...s,cameraCadence:'12',cadence:'native'}
    assert.equal(cameraTime(explicit,t),.25)
    assert.deepEqual(frameAt(explicit,t),frameAt(explicit,t+.01))
    const at=id===4549?contacts(s)[0].at:s.cine.hit
    const trigger=cameraCue(s,at)*s.duration
    assert.ok(cameraPhase(s,trigger-.001)<at,'#'+id)
    assert.ok(cameraPhase(s,trigger+.001)>=at,'#'+id)
    assert.ok(phaseAt(s,trigger+.001)>=at-1e-8)
  }
  for(const id of [21,251,3501,4101]){
    const s=state(id,{cadence:'8'})
    assert.notDeepEqual(motionAt(s,.28),motionAt(s,.29))
    assert.deepEqual(motionAt({...s,cameraCadence:'12'},.28),motionAt({...s,cameraCadence:'12'},.29))
  }
})
test('a stepped arrow can be held while the smooth camera follows its exact trajectory',()=>{
  const c=new PerspectiveCamera(37,16/9,.1,95),target=new Vector3(0,2.68,0),direct=createDirector(c)
  c.position.set(0,4.52,13.16);c.lookAt(target)
  const s=state(351,{cadence:'8'}),fx=createVFX(s)
  const subject=fx.group.getObjectByName('Flight anchor')
  assert.ok(subject)
  const pose=(t,cameraCadence)=>{
    fx.update(t)
    return direct({...s,cameraCadence},t,target,()=>c.matrixWorld.toArray(),subject)
  }
  try{
    assert.notDeepEqual(pose(.91,'native'),pose(.93,'native'))
    assert.deepEqual(pose(.91,'12'),pose(.91+1/1000,'12'))
    assert.deepEqual(pose(.91,'effect'),pose(.93,'effect'))
  }finally{fx.dispose()}
})
test('volley breach and rebound shots use the real contact clocks and stay in shot',()=>{
  const s=state(4549),shots=shotPlan(s)
  const breach=contacts(s).find(e=>e.breach)
  assert.ok(shotList(s).some(([p])=>p===breach.at))
  assert.ok(shotList(s).some(([p])=>p===shots.at(-1).hit/s.duration))
  assert.equal(shotList(state(4641))[2][0],byId.get(4641).phases[2][0])
  for(const aspect of [16/9,1,9/16]){
    const c=new PerspectiveCamera(37,aspect,.1,95),target=new Vector3(0,2.68,0),direct=createDirector(c)
    c.position.set(0,4.52,13.16);c.lookAt(target)
    for(let id=4549;id<=4560;id++){
      const v=state(id)
      for(const event of contacts(v)){
        const point=new Vector3(...event.point)
        direct(v,v.duration*event.at+.012,target,()=>{
          point.project(c)
          assert.ok(Math.max(Math.abs(point.x),Math.abs(point.y))<1,'#'+id+' '+point.toArray())
        })
      }
    }
  }
})

test('electrical discharges separate ground, contact and elevated profiles',async()=>{
  const {electricCatalog}=await import('../src/packs/electric/catalog.js')
  const rows=electricCatalog()
  for(const entry of rows){
    const s={...options,...entry}
    assert.equal(s.kind,'electric')
    const cues=shotList(s)
    assert.ok(cues.length>=2)
    for(const [at] of cues){
      const m=motionAt(s,at*s.duration)
      assert.ok([m.zoom,m.yaw,m.lift].every(Number.isFinite),'#'+s.id)
    }
    const mid=motionAt(s,s.duration*.6)
    if([4798,4802].includes(s.id)){
      assert.ok(mid.lift>9&&mid.aim<-1.7)
      assert.equal(motionAt({...s,viewMode:'normal'},s.duration*.6).lift,0)
    }
    if(!contacts(s).length)assert.equal(mid.hit,0)
  }
  assert.ok(motionAt({...options,...rows[6]},rows[6].duration*.33).pan<0)
  assert.ok(motionAt({...options,...rows[6]},rows[6].duration*.61).pan>0)
})
