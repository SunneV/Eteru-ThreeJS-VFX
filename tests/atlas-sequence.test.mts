import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Vector3} from 'three'
import {atlas} from '../src/packs/atlas/pack.js'
import {atlasTime} from '../src/packs/atlas/timing.js'
import {pointerTrack} from '../src/packs/atlas/pointer.js'
import {release,sweep,tracer,root,width} from '../src/packs/atlas/starFlow.js'
import {lcg} from '../src/core/rng.js'

test('changing speed never reverses time or moves contact cues',()=>{
  for(const s of atlas){
    assert.equal(atlasTime(s,0),0)
    assert.equal(atlasTime(s,1),1)
    if(s.hit)assert.equal(atlasTime(s,s.hit),s.hit)
    for(let i=1;i<=200;i++)assert.ok(atlasTime(s,i/200)>atlasTime(s,(i-1)/200),s.title)
  }
})

test('the blade unravels from its actual cross-section and the same tracers settle into a flower',()=>{
  const values=Float32Array.from({length:4096},lcg(18)),rand=i=>values[i&4095]
  const at=(i,t)=>{
    const p=new Vector3()
    tracer(i,t,rand,p)
    return p
  }
  for(let i=0;i<256;i++){
    const p=at(i,0)
    assert.ok(Math.abs(p.x-root)<=width(p.y))
    assert.ok(at(i,release(p.y)-.06).distanceTo(p)<1e-6)
    assert.ok(at(i,4).distanceTo(p)>1.2)
    for(const t of [1,2.1,4,6.5,7.65,10.3,13.18,19.12]){
      assert.ok(at(i,t-.0001).distanceTo(at(i,t+.0001))<.01)
    }
  }
  assert.equal(sweep(13.18),-1.45)
  assert.ok(Math.abs(sweep(17.7)-3.57)<1e-6)
})

test('interactive effects pick in local space, remember motion and discard future samples after a seek',()=>{
  for(const ground of [true,false]){
    const group=new Group(),frame:{pointer?:import('three').Vector3,history?:(at:number)=>import('three').Vector3|null}={},camera=new PerspectiveCamera(45,1,.1,100)
    group.position.x=2
    group.scale.setScalar(1.7)
    camera.position.set(2,4,6)
    camera.lookAt(2,0,0)
    camera.updateMatrixWorld()
    const sample=pointerTrack(group,frame,ground)
    group.userData.aimRay(camera,{x:0,y:0})
    sample(.5)
    assert.ok(frame.pointer.length()<1e-6)
    group.userData.aimRay(camera,{x:.5,y:0})
    sample(1)
    assert.ok(frame.pointer.x>.5)
    assert.ok(frame.history(.25).x>0)
    group.userData.aimRay(camera,null)
    sample(1.2)
    assert.equal(frame.pointer,null)
    assert.ok(frame.history(.2).x>.5)
    sample(.3)
    assert.equal(frame.history(0),null)
  }
})
