import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {PerspectiveCamera,Vector3,Scene} from 'three'
import {byId} from '../src/catalog/collection.js'
import {cameraOf} from '../src/core/registry.js'
import {createDirector,motionAt} from '../src/engine/director.js'
import {cameraCue,phaseAt,frameAt} from '../src/engine/storyboard.js'
import {sourceSeconds} from '../src/engine/retime.js'
import {createFilm} from '../src/engine/film.js'
import {createVFX} from '../src/engine/engine.js'

const state=(id=4824,patch={})=>({...byId.get(id),seed:id,main:true,style:'cinematic',
  cadence:'native',shot:'auto',viewMode:'cinema',scale:1,rate:1,height:0,density:1,wind:0,
  direction:0,gusts:0,turbulence:1,...patch})
const close=(actual,want)=>assert.ok(Math.abs(actual-want)<1e-8,actual+' != '+want)

test('the Hoshi chart samples the actual lens, displacement and contact blur',()=>{
  const s=state(),track=cameraOf(s).impactTrack(s)
  assert.equal(track.at,.26)
  close(track.hold*s.duration,.135)
  const base=frameAt(s,0)
  for(const t of [0,.08,.56,.77,.78,.85,.92,1.28,1.5,2.38,2.99]){
    const m=motionAt(s,t),sample=track.sample(s,t/s.duration)
    close(sample.fovDeg,frameAt(s,t).lens-base.lens)
    close(sample.shiftM,Math.hypot(m.sway,m.heave,m.dolly))
    close(sample.blur,m.blur)
  }
  assert.ok(motionAt(s,.77).fovDeg>8)
  assert.ok(motionAt(s,.78).fovDeg<-9)
  assert.ok(motionAt(s,.78).pitch<0)
  close(motionAt(s,.78).blur,1)
  close(motionAt({...s,impactBlur:.25},.78).blur,.25)
  assert.ok(motionAt(s,.92).shiftM>.09)
  close(motionAt({...s,shake:0},.92).shiftM,0)
  close(motionAt({...s,travel:0},.78).fovDeg,0)
  close(motionAt(s,2.99).shiftM,0)
  assert.equal(motionAt({...s,shot:'fixed'},.78).blur,undefined)
  for(let id=4817;id<=4825;id++)if(id!==s.id)assert.equal(cameraOf(s).impactTrack(state(id)),null)
})

test('hit stop preserves wall milliseconds, scrub order and the edited endpoint',()=>{
  const edits={phaseTiming:[[.26,.39],[.28,.56]],rate:.5,energy:1.2}
  for(const s of [state(),state(4824,edits),state(4824,{...edits,holdMs:312})]){
    const length=s.duration/(s.rate*s.energy)
    const start=(s.phaseTiming?.[0][1]??.26)*length,stop=start+s.holdMs/1000
    const pose=t=>phaseAt(s,sourceSeconds(s,t))
    close(pose(stop),.26)
    assert.ok(pose(stop+.001)>.26)
    close(pose(start),.26)
    assert.ok(pose(start-.001)<.26)
    close(pose(length),1)
    assert.notDeepEqual(motionAt(s,sourceSeconds(s,start)),motionAt(s,sourceSeconds(s,stop)))
  }
  close(phaseAt(state(4824,{holdMs:0}),.84),.28)
  const stepped=state(4824,{cadence:'8'})
  const trigger=cameraCue(stepped,.26)*3
  close(phaseAt(stepped,trigger),.26)
  close(motionAt(stepped,trigger).blur,1)
  assert.ok(phaseAt(stepped,trigger-.001)<.26)
})

test('the exported emitter actually holds its geometry and resumes without extra time',()=>{
  const s=state(),fx=createVFX(s)
  const pose=t=>{
    fx.update(t,[0,0])
    const out=[]
    fx.group.traverse((o:RenderNode)=>{
      if(o.geometry)out.push(o.geometry.drawRange.count,...o.geometry.attributes.position.array.slice(0,27))
    })
    assert.ok(out.length)
    return out
  }
  try{
    const strike=pose(.78)
    assert.deepEqual(pose(.91),strike)
    assert.notDeepEqual(pose(1.2),strike)
    assert.deepEqual(pose(.81),strike)
    close(fx.duration,3)
    fx.setTransform(1,0,.5)
    assert.deepEqual(pose(1.69),strike)
    assert.notDeepEqual(pose(1.78),strike)
    close(fx.duration,6)
  }finally{fx.dispose()}
})

test('all nine rigs back up in portrait and restore the orbit after a failed draw',()=>{
  const target=new Vector3(0,2.68,0),camera=new PerspectiveCamera(37,16/9,.1,95)
  const direct=createDirector(camera)
  camera.position.set(0,4.52,13.16);camera.lookAt(target)
  const position=camera.position.clone(),rotation=camera.quaternion.clone()
  for(let id=4817;id<=4825;id++){
    const s=state(id)
    let wide
    for(const aspect of [16/9,9/16]){
      camera.aspect=aspect
      camera.updateProjectionMatrix()
      direct(s,.57,target,()=>{
        const dist=camera.position.length()
        if(wide)assert.ok(dist>wide)
        else wide=dist
        const p=new Vector3(0,.07,0).project(camera)
        assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y))<1)
      })
      if(id===4824)direct(s,.08,target,()=>{
        const head=new Vector3(1.8,4.24,-1.32).project(camera)
        assert.ok(Math.max(Math.abs(head.x),Math.abs(head.y))<.88)
      })
    }
  }
  assert.throws(()=>direct(state(),.85,target,()=>{throw Error('interrupted')}),/interrupted/)
  assert.deepEqual(camera.position,position)
  assert.deepEqual(camera.quaternion.toArray(),rotation.toArray())
  close(camera.fov,37);close(camera.far,95)
})

test('radial streaks focus on the projected contact and clear on the next shot',()=>{
  let ray
  const renderer={
    getDrawingBufferSize:d=>d.set(800,450),setRenderTarget(){},
    render(mesh){const v=mesh.material?.uniforms?.impactRay?.value;if(v)ray=v.clone()}
  }
  const film=createFilm(renderer),scene=new Scene(),target=new Vector3(0,2.68,0)
  const camera=new PerspectiveCamera(37,16/9,.1,95),direct=createDirector(camera)
  camera.position.set(0,4.52,13.16);camera.lookAt(target)
  try{
    for(const style of ['cinematic','toon','ink']){
      const s=state(4824,{height:.54,scale:1.4,stretch:1.1,style})
      direct(s,.78,target,m=>{
        film.draw(scene,camera,.78,s,false,m.hit,m.rush,m)
        const origin=new Vector3(...m.contact).multiplyScalar(s.scale)
        origin.y=origin.y*s.stretch+s.height
        origin.project(camera)
        close(ray.x,.5+.5*origin.x);close(ray.y,.5+.5*origin.y);close(ray.z,1)
      })
      film.draw(scene,camera,1.7,s)
      close(ray.z,0)
    }
  }finally{film.dispose()}
})
