import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {createEmberSky} from '../src/survival/count/sky.js'
import {createRun,simulate} from '../src/survival/simulation.js'
import {inviteCount,roarAt,arrivalTime} from '../src/survival/count/arrival.js'
import {prepareDash} from '../src/survival/movement.js'
import {triggerUltimate} from '../src/survival/ultimate.js'
import {buyChest} from '../src/survival/progression.js'
import {createSurvivalCamera} from '../src/survival/camera.js'
import {spawnChest,spawnEnemy} from '../src/survival/entities.js'
import {wallContact} from '../src/survival/arena.js'

const boss='boss_count'
test('the Graveyard finale plays once and suspends the fight until the camera is back',()=>{
  const r=createRun({ultimateId:'angel'})
  const cues=[],notices=[],rings=[]
  r.fx={cue:id=>cues.push(id),ring:(...args)=>rings.push(args)}
  r.notify=s=>notices.push(s)
  r.elapsed=314.999
  r.ultimaCharge=100
  r.runCoins=100
  const chest=spawnChest(r,'gold',r.x+.43,r.z)
  const foe=r.enemies[0]
  r.input.x=.86
  assert.ok(prepareDash(r))
  simulate(r,.016)
  assert.ok(r.arrival)
  assert.equal(r.dashPreview,null)
  assert.ok(!prepareDash(r)&&!triggerUltimate(r)&&!buyChest(r))
  assert.ok(!chest.opened)
  const {elapsed,airTime,hp,x}=r
  const c=r.arrival,e=r.boss
  assert.ok(e.ward>0&&e.isBoss)
  const px=foe.x,h=e.hp
  let depth=c.depth
  for(let i=0;r.arrival&&i<Math.ceil(arrivalTime/.021)+1;i++){
    simulate(r,.021)
    assert.ok(c.depth>=depth)
    depth=c.depth
    assert.equal(cues.filter(v=>v==='roar').length,Number(c.age>=roarAt))
    assert.equal(r.elapsed,elapsed)
    assert.equal(r.hp,hp)
    assert.equal(r.x,x)
    assert.equal(foe.x,px)
    assert.equal(e.hp,h)
    assert.equal(e.windup,0)
    assert.equal(r.stepTime,0)
  }
  assert.equal(c.age,arrivalTime)
  assert.ok(!r.arrival&&r.airTime-airTime>arrivalTime-.02)
  assert.equal(rings.length,1)
  assert.equal(cues.filter(v=>v==='threshold').length,1)
  assert.deepEqual(notices,[])
  assert.ok(!inviteCount(r,boss))
  assert.ok(!e.lift&&r.invuln>.5)
  r.fx=null
  simulate(r,.02)
  assert.ok(r.x>x&&r.elapsed>elapsed)
  assert.equal(r.enemies.filter(e=>e.isBoss).length,1)
})

test('the entrance waits for spells and dodges and finds a clear landing in front of cover',()=>{
  const r=createRun({arena:false})
  r.walls.push({x:-6,z:-6,hx:1.55,hz:1.34,height:5})
  r.dash={}
  assert.equal(inviteCount(r,boss),false)
  r.cast=r.dash
  r.dash=null
  assert.equal(inviteCount(r,boss),false)
  r.cast=null
  assert.equal(inviteCount(r,boss),true)
  const c=r.arrival
  assert.notEqual(c.yaw,Math.PI/4)
  while(r.arrival)simulate(r,.05)
  const {x,z,radius}=r.boss
  assert.ok(wallContact(r.walls,c.x,0,c.z,x,0,z,radius)>1)
  assert.ok(Math.abs(Math.hypot(x-r.x,z-r.z)-7.18)<.001)
})

test('the cinematic meets the follow camera at the saved zoom, including narrow windows',()=>{
  for(const [w,h,zoom] of [[1440,810,12],[390,844,27],[2560,1080,36]]){
    const r=createRun({arena:false}),a=createSurvivalCamera(),b=createSurvivalCamera()
    for(const rig of [a,b]){
      rig.resize(w,h)
      rig.setZoom(zoom)
      rig.reset(r,'play')
    }
    assert.ok(inviteCount(r,boss))
    let far=0
    for(let i=0;r.arrival&&i<Math.ceil(arrivalTime*60)+1;i++){
      simulate(r,1/60)
      a.update(r,1/60,'play',false)
      b.update({...r,arrival:null},1/60,'play',false)
      far=Math.max(far,a.camera.position.distanceTo(b.camera.position))
      assert.ok(a.camera.matrixWorld.elements.every(Number.isFinite))
    }
    assert.ok(far>3)
    assert.equal(a.camera.fov,b.camera.fov)
    assert.deepEqual(a.camera.matrixWorld.elements,b.camera.matrixWorld.elements)
  }
})

test('a full crowd clears before the downbeat without awarding kills or removing earned loot',()=>{
  const r=createRun({arena:false,seed:123})
  for(let i=0;i<128;i++)spawnEnemy(r,'zombie',i%12,Math.floor(i/12))
  r.elapsed=315
  const chest=spawnChest(r,'gold',3,2)
  const loot={x:1,z:0,value:13}
  r.pickups.push(loot)
  r.reap.active=true
  r.runCoins=31
  r.kills=201
  for(const list of [...r.threats,r.swings,r.pulses,r.fireOrbs,r.shades])list.push({})
  assert.ok(inviteCount(r,boss))
  assert.equal(r.arrival.crowd.length,128)
  assert.deepEqual(r.enemies,[r.boss])
  assert.equal(r.reap.active,false)
  for(const list of [...r.threats,r.swings,r.pulses,r.fireOrbs,r.shades])assert.equal(list.length,0)
  for(let i=0;i<69;i++)simulate(r,1/60)
  assert.equal(r.arrival.crowd,null)
  assert.equal(r.arrival.open,0)
  assert.equal(r.elapsed,315)
  assert.equal(r.runCoins,31)
  assert.equal(r.kills,201)
  assert.equal(r.chests[0],chest)
  assert.equal(r.pickups[0],loot)
})

test('the lens approaches the portal and pulls out for the wings even if the gate is behind the hero',()=>{
  for(const yaw of [0,Math.PI*.25,Math.PI,Math.PI*1.25,Math.PI*1.5]){
    const r=createRun({arena:false}),rig=createSurvivalCamera()
    rig.resize(1440,810)
    rig.reset(r,'play')
    rig.update(r,1/120,'play',false)
    inviteCount(r,boss)
    const c=r.arrival
    const {sin,cos,hypot}=Math
    c.yaw=yaw
    c.dx=sin(yaw);c.dz=cos(yaw)
    c.x=-9.6*c.dx;c.z=-9.6*c.dz
    const eye=rig.camera.position
    let close,wide
    while(r.arrival){
      const last=eye.clone()
      simulate(r,1/120)
      rig.update(r,1/120,'play',false)
      assert.ok(eye.distanceTo(last)<1.07)
      if(!r.arrival||c.blend<1)continue
      const range=hypot(eye.x-r.boss.x,eye.z-r.boss.z)
      assert.ok(range>5&&eye.y>1)
      if(!close&&c.depth>=0)close=range
      if(!wide&&c.age>=roarAt)wide=range
    }
    assert.ok(close<6.2&&wide>9,close+' / '+wide)
  }
})

test('the Count sky stays behind the arena on both passes through the camera blend',()=>{
  const group=new Group(),sky=createEmberSky(group)
  const {camera}=createSurvivalCamera()
  camera.position.set(6,7,8)
  for(const blend of [0,.17,.35,.64,1,.64,.35,.17,0]){
    sky({age:1.42,yaw:.7,blend,roar:0},camera)
    let drawn=0
    group.traverseVisible((node:RenderNode)=>{
      if(!node.isMesh)return
      drawn++
      assert.equal(node.material.depthTest,true)
      assert.ok(node.position.equals(camera.position))
      assert.equal(node.material.uniforms.strength.value,blend)
    })
    assert.equal(drawn,blend>0?1:0)
  }
  sky(null,camera)
  assert.ok(group.children.every(node=>!node.visible))
})

test('the camera clears the hero before the Count steps across the threshold',()=>{
  for(const [w,h] of [[1920,1080],[390,844]]){
    const r=createRun({arena:false}),rig=createSurvivalCamera()
    rig.resize(w,h)
    rig.reset(r,'play')
    rig.update(r,1/60,'play',false)
    inviteCount(r,boss)
    const head=new Vector3()
    let frames=0
    for(let i=0;r.arrival&&i<arrivalTime*60;i++){
      simulate(r,1/60)
      rig.update(r,1/60,'play',false)
      const t=r.arrival?.shot
      if(!t||t<1.38||t>1.92)continue
      head.set(r.x,1.66,r.z).project(rig.camera)
      assert.ok(head.z>=1||Math.abs(head.x)>.7||head.y<-.78,JSON.stringify({w,t,head}))
      frames++
    }
    assert.ok(frames>35)
  }
})
