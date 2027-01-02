import test from 'node:test'
import assert from 'node:assert/strict'
import {createSurvivalCamera} from '../src/survival/camera.js'
import {createRun,simulate} from '../src/survival/simulation.js'
import {advanceMovement,prepareDash,releaseDash} from '../src/survival/movement.js'
import {rebuild} from '../src/survival/progression.js'
import {hit} from '../src/survival/damage.js'
import {spawnEnemy} from '../src/survival/entities.js'

function motion(fps,spam=1,enabled=true){
  const rig=createSurvivalCamera()
  const run=createRun({arena:false})
  rig.resize(1920,1080)
  rig.reset(run,'play')
  rig.update(run,1/fps,'play',enabled)
  const pin=rig.project(0,.78,0).clone()
  let max=0,total=0,kicks=0,previous=0
  for(let i=0;i<5*fps;i++){
    for(let n=0;n<spam;n++)rig.kick(.35,1,-1)
    rig.update(run,1/fps,'play',enabled)
    const p=rig.project(0,.78,0)
    const d=Math.hypot(p.x-pin.x,p.y-pin.y)
    max=Math.max(max,d)
    total+=d*d
    if(rig.post.impact>previous)kicks++
    previous=rig.post.impact
  }
  return {rms:Math.sqrt(total/(fps*5)),max,kicks}
}
test('a barrage merges into the strongest action and settles between impulses',()=>{
  for(const fps of [30,60,144]){
    const swarm=motion(fps,100)
    assert.deepEqual(swarm,motion(fps))
    assert.ok(swarm.max>1&&swarm.max<4)
    assert.ok(swarm.rms<1)
    assert.ok(swarm.kicks<=21)
    assert.equal(motion(fps,2,false).max,0)
  }
})
test('consecutive critical hits never change the gameplay clock or interrupt motion',()=>{
  for(const fps of [30,60,144]){
    const r=createRun({arena:false})
    r.stats.critChance=.9
    r.input.x=1
    r.rng=()=>0
    const e=spawnEnemy(r,'zombie',12,0)
    e.maxHp=e.hp=1e6
    for(let i=0;i<fps;i++){
      hit(r,e,'slash',1,0,1,0)
      simulate(r,1/fps)
      assert.equal(r.stepTime,1/fps)
    }
    assert.ok(Math.abs(r.elapsed-1)<1e-10)
    assert.ok(r.x>3)
  }
})

test('an upright phone shows the sides, and a pinch zooms within the limits of the wheel',()=>{
  const reach=(w,h,ratio=1)=>{
    const rig=createSurvivalCamera(),r=createRun({arena:false})
    rig.resize(w,h)
    rig.pinch(ratio)
    rig.reset(r,'play')
    rig.update(r,1/60,'play',false)
    const p=rig.project(1,0,-1),step=(p.x-w/2)/Math.SQRT2
    return w/2/step
  }
  assert.ok(reach(390,844)>4.4,'metres to each side of the hero: '+reach(390,844))
  assert.ok(reach(390,844,1.4)>reach(390,844)*1.25)
  assert.ok(reach(390,844,.7)<reach(390,844)*.8)
  assert.equal(reach(390,844,50),reach(390,844,500))
  const rig=createSurvivalCamera(),r=createRun({arena:false})
  rig.resize(844,390)
  rig.reset(r,'play')
  rig.update(r,1/60,'play',false)
  assert.equal(rig.camera.fov,34)
})

test('long held teleports fit both endpoints, release eases the lens back and taps leave it still',()=>{
  for(const [w,h] of [[1920,1080],[390,844],[800,720]]){
    const rig=createSurvivalCamera()
    rig.resize(w,h)
    rig.setZoom(12)
    for(let i=0;i<16;i++){
      const r=createRun({arena:false})
      r.dashLevel=3
      r.dashPowers={longstep:3,aftershock:3}
      rebuild(r)
      r.aimAngle=i*Math.PI/8
      rig.reset(r,'play')
      const draw=()=>rig.update(r,1/60,'play',false)
      draw()
      const eye=rig.camera.position
      const start=eye.clone()
      prepareDash(r)
      for(let f=0;f<=65;f++){
        r.holdTime=f/60
        draw()
        if(f===7)assert.ok(eye.distanceTo(start)<1e-5)
      }
      const d=r.dashPreview
      for(const [x,z] of [[0,0],[d.bx,d.bz]]){
        const p=rig.project(x,0,z)
        assert.ok(p.x>w*.03&&p.x<w*.97&&p.y>h*.03&&p.y<h*.97,[w,i,p.x,p.y].join(' '))
      }
      const before=eye.clone()
      releaseDash(r)
      advanceMovement(r,1/60)
      draw()
      assert.ok(eye.distanceTo(before)<.12*before.distanceTo(start))
      for(let f=0;f<160;f++){
        advanceMovement(r,1/60)
        draw()
      }
      start.x+=d.bx
      start.z+=d.bz
      assert.ok(eye.distanceTo(start)<.001)
    }
  }
})
