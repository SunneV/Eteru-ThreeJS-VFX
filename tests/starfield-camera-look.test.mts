import test from 'node:test'
import assert from 'node:assert/strict'
import {director} from '../src/starfield/camera.js'
import {battleFor} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {angleTo,degrees,wrap} from '../src/starfield/tactics.js'
import {yard} from '../src/starfield/catalog.js'

const screen=[1920,1080,{x:180,y:0,width:1740,height:1080,side:300}]

function trial(key='shrike',heading=0,tracked=false){
  const rig=director(),battle=battleFor(campaign({ship:key,ships:[key]}),0)
  const [pilot,enemy]=battle.units
  battle.rocks=[]
  battle.acquired=tracked
  pilot.x=pilot.z=pilot.y=pilot.turn=pilot.velocity=enemy.velocity=0
  pilot.heading=heading
  enemy.x=32*Math.cos(heading)
  enemy.z=32*Math.sin(heading)
  rig.resize(...screen as Parameters<typeof rig.resize>)
  const frame=(dt=1/60,wall=dt)=>rig.tactical(battle,dt,0,wall)
  frame(0)
  const rear=()=>wrap(angleTo(pilot,rig.camera.position)-Math.PI)
  return {rig,pilot,frame,rear}
}

test('small helm corrections leave the camera steady with or without a target, even on a HUD resize',()=>{
  for(const tracked of [false,true])for(const key of ['shrike','monolith','meridian']){
    const start=179*degrees
    const {rig,pilot,frame}=trial(key,start,tracked)
    const {camera}=rig,position=camera.position.clone(),direction=camera.quaternion.clone(),fov=camera.fov
    for(let i=1;i<=180;i++){
      pilot.heading=wrap(start+3.75*degrees*Math.sin(.11*i))
      pilot.turn=.43*Math.cos(.11*i)
      if(i%17===0)rig.resize(...screen as Parameters<typeof rig.resize>)
      frame()
      assert.ok(camera.position.distanceTo(position)<1e-7,key)
      assert.ok(camera.quaternion.angleTo(direction)<1e-6,key)
      assert.equal(camera.fov,fov)
    }
  }
})

test('the hull turns first, then the boom catches up and acquires a new resting heading',()=>{
  for(const fps of [30,60,120])for(const sign of [-1,1]){
    const start=sign*178*degrees
    const {pilot,frame,rear}=trial('shrike',start)
    pilot.turn=sign*30*degrees
    for(let i=1;i<=fps;i++){
      pilot.heading=wrap(start+i*pilot.turn/fps)
      frame(1/fps)
      const swept=sign*wrap(rear()-start)
      if(i/fps<=.13)assert.ok(Math.abs(swept)<1e-6)
      // The camera trails by about nine degrees, including the bank.
      if(i===fps)assert.ok(swept>19*degrees&&swept<23*degrees)
    }
    pilot.turn=0
    for(let i=0;i<fps*3;i++)frame(1/fps)
    const final=pilot.heading
    assert.ok(Math.abs(wrap(rear()-final))<1e-5)
    pilot.heading=wrap(final-sign*3.6*degrees)
    for(let i=0;i<fps;i++)frame(1/fps)
    assert.ok(Math.abs(wrap(rear()-final))<1e-5)
  }
})

test('holding the wheel keeps a world bearing while steering, then returns to the live stern in real time',()=>{
  for(const {key} of yard){
    const {rig,pilot,frame,rear}=trial(key)
    const home=rear(),orbit=rig.orbit
    orbit.hold(pilot)
    orbit.drag(425,58)
    const tick=()=>frame(1/240,1/60)
    tick()
    const survey=rear()
    assert.ok(Math.abs(wrap(survey-home))>2.65,key)
    for(let i=0;i<120;i++){
      pilot.heading=wrap(pilot.heading+.007)
      pilot.x+=.018
      pilot.z-=.007
      tick()
      assert.ok(Math.abs(wrap(rear()-survey))<1e-6,key)
    }
    const p=rig.project(pilot.x,pilot.y,pilot.z,{})
    assert.ok(p.visible&&Math.abs(p.x-1050)<.01&&Math.abs(p.y-540)<.01,key)
    orbit.release()
    let last=rear()
    for(let i=0;i<60;i++){
      tick()
      assert.ok(Math.abs(wrap(rear()-last))<.12,key)
      last=rear()
    }
    assert.ok(Math.abs(wrap(rear()-survey))>1.3,key)
    for(let i=0;i<180;i++)frame()
    assert.ok(Math.abs(wrap(rear()-home-pilot.heading))<.001,key)
    orbit.hold(pilot)
    orbit.drag(80,-1000)
    frame()
    assert.ok(rig.camera.position.y>pilot.y)
    rig.chart()
    assert.ok(!orbit.held)
    rig.reset()
    frame()
    assert.ok(Math.abs(wrap(rear()-home-pilot.heading))<.001,key)
  }
})
