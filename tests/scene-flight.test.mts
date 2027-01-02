import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {sceneFlight} from '../src/engine/sceneFlight.js'

function setup(t){
  const before={window:globalThis.window,document:globalThis.document}
  Object.assign(globalThis,{window:new EventTarget()})
  Object.assign(globalThis,{document:new EventTarget()})
  const canvas=Object.assign(new EventTarget(),{style:{} as Record<string,string>,dataset:{} as Record<string,string>,clientHeight:540})
  const controls={enabled:true},camera=new PerspectiveCamera(47,1,.05,900)
  camera.position.set(1,2,6)
  const flight=sceneFlight(canvas,controls,()=>{})
  t.after(()=>{
    flight.dispose()
    for(const [k,v] of Object.entries(before))if(v===undefined)delete globalThis[k];else globalThis[k]=v
  })
  const press=(code,options={})=>flight.key({code,preventDefault(){},...options})
  const event=(el,name,data={})=>el.dispatchEvent(Object.assign(new Event(name,{cancelable:true}),data))
  function drive(fps,...keys){
    flight.stop()
    flight.remember(camera,4)
    flight.start()
    for(const key of keys)press(key)
    for(let i=0;i<fps;i++)flight.step(1/fps)
    return new Vector3().fromArray(flight.pose.eye).sub(camera.position)
  }
  return {canvas,controls,camera,flight,press,event,drive}
}

test('flight inherits the displayed lens, direction and roll, then restores orbit',t=>{
  const {camera,controls,flight,canvas}=setup(t)
  assert.equal(flight.start(),false)
  camera.lookAt(12,5,-11)
  camera.rotateZ(.24)
  flight.remember(camera)
  canvas.dataset.recording='1'
  assert.equal(flight.start(),false)
  delete canvas.dataset.recording
  assert.ok(flight.start())
  assert.equal(controls.enabled,false)
  const {eye,aim,roll,fov}=flight.pose
  const pose=new PerspectiveCamera()
  pose.position.fromArray(eye)
  pose.lookAt(...aim as [number,number,number])
  pose.rotateZ(roll*Math.PI/180)
  assert.equal(fov,camera.fov)
  assert.deepEqual(eye,camera.position.toArray())
  assert.ok(camera.quaternion.angleTo(pose.quaternion)<1e-6)
  flight.reset()
  assert.equal(flight.pose,null)
  assert.ok(controls.enabled)
  assert.equal(flight.start(),false)
})

test('flight speed is independent of frame rate and diagonal input',t=>{
  const {drive}=setup(t)
  const fast=drive(120,'KeyW','ShiftLeft')
  const forward=drive(30,'KeyW')
  assert.ok(forward.z<0&&Math.abs(forward.z*3.5-fast.z)<1e-9)
  assert.ok(forward.distanceTo(drive(120,'KeyW'))<1e-9)
  const diagonal=drive(60,'KeyD','KeyE','KeyW')
  assert.ok(diagonal.x>0&&diagonal.y>0&&diagonal.z<0)
  assert.ok(Math.abs(diagonal.length()-forward.length())<1e-9)
  assert.ok(diagonal.add(drive(60,'KeyA','KeyQ','KeyS')).length()<1e-9)
})

test('drag and wheel work while paused, release and focus changes stop lingering movement',t=>{
  const {canvas,flight,drive,event,press}=setup(t)
  drive(30)
  assert.equal(press('KeyW',{ctrlKey:true}),false)
  assert.equal(press('KeyA',{target:{closest:()=>true}}),false)
  event(canvas,'pointerdown',{button:2,clientX:0,clientY:0,pointerId:10})
  event(canvas,'pointermove',{clientX:120,clientY:-40,pointerId:10})
  assert.ok(flight.pose.aim[0]>1&&flight.pose.aim[1]>2)
  event(canvas,'wheel',{deltaY:-90,deltaMode:0})
  assert.ok(flight.pose.eye[0]>1)
  press('KeyQ')
  flight.step(.02)
  event(window,'blur')
  const prev=[...flight.pose.eye]
  flight.step(.03)
  assert.deepEqual(flight.pose.eye,prev)
  assert.equal(canvas.style.cursor,'')
  press('KeyD')
  event(document,'keyup',{code:'KeyD'})
  flight.step(.02)
  assert.deepEqual(flight.pose.eye,prev)
  Object.assign(document,{activeElement:{matches:()=>true}})
  press('KeyW')
  flight.step(.02)
  assert.deepEqual(flight.pose.eye,prev)
  flight.dispose()
  assert.equal(event(canvas,'wheel',{deltaY:10}),true)
})
