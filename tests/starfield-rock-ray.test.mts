import test from 'node:test'
import assert from 'node:assert/strict'
import {Euler,Vector3} from 'three'
import {mulberry32} from '../src/core/rng.js'
import {damageRock,fromStone,rockDistance,stoneFrame,toStone} from '../src/starfield/rockSdf.js'
import {drillDepth,pointOnLine,shotLine,traceStone} from '../src/starfield/rockRay.js'
import {rockImpact} from '../src/starfield/penetration.js'
import {blockRound,coverAlong,moveRocks} from '../src/starfield/obstacles.js'

const eq=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,a+' ≠ '+b)
const at=(x,y=0,z=0)=>({x,y,z})
const stone=(x=10,radius=2,id=0)=>{const value={...at(x),id,radius,hp:10};return value as typeof value & {cuts?:Record<string,number>[]}}
const shot=(id=1,weapon='rail')=>{const value={origin:at(0),time:0,source:0,target:1,power:1,flight:1,serial:id,weapon};return value as typeof value & {rock?:number,pierces?:{entry:ReturnType<typeof at>,exit:ReturnType<typeof at>,at:number,leaveAt:number,retained:number}[],miss?:ReturnType<typeof at>}}

test('the analytic solid shares the XYZ rotation and handedness of the rendered mesh',()=>{
  const rand=mulberry32(41717)
  for(let i=0;i<80;i++){
    const rock={spin:rand()-.5,phase:rand()*6.28},t=rand()*200
    const a=rock.phase+t*rock.spin
    const m=stoneFrame(rock,t)
    const p=new Vector3(rand(),rand(),rand())
    const world=fromStone(m,p.x,p.y,p.z)
    const back=toStone(m,world.x,world.y,world.z)
    eq(p.distanceTo(back),0)
    eq(p.applyEuler(new Euler(a,rock.phase,a*.39)).distanceTo(world),0)
  }
})

test('oblique ray spans match the sampled SDF after overlapping cuts',()=>{
  const rand=mulberry32(2939),coord=()=>rand()*2-1
  let drilled=0,multiple=0
  for(let i=0;i<128;i++){
    const rock={...stone(0,1.6+rand()*2),phase:rand()*6.28,stone:true}
    for(let n=0;n<3;n++)damageRock(rock,0,at(-1,coord(),coord()),at(1,coord(),coord()),2+rand(),.28+rand()*.45)
    const line=shotLine(at(-5,coord(),coord()),at(5,coord(),coord()))
    const trace=traceStone(rock,line,0)
    let cells=0
    const steps=1536
    for(let j=0;j<steps;j++){
      const p=pointOnLine(line,(j+.5)/steps)
      if(rockDistance(rock,0,p.x,p.y,p.z)<0)cells++
    }
    const spans=trace?.spans??[]
    eq(trace?.thickness??0,cells*line.range/steps,(spans.length*.5+1)*line.range/steps)
    if(!trace)continue
    for(const d of spans){
      const p=pointOnLine(line,d/line.range)
      eq(rockDistance(rock,0,p.x,p.y,p.z),0)
    }
    const {x,y,z}=trace.normal
    eq(Math.hypot(x,y,z),1)
    if(spans.length>2)multiple++
    drilled++
  }
  assert.ok(drilled>=100&&multiple>4)
})

test('the projectile skips cavities, spends work only in solid and can travel the full bore',()=>{
  const rock=stone(),line=shotLine(at(0),at(20))
  damageRock(rock,0,at(10,-2),at(0,1),4,.5)
  const hit=traceStone(rock,line,0)
  assert.deepEqual(hit.spans,[8,9.5,10.5,12])
  eq(drillDepth(hit,1),1)
  eq(drillDepth(hit,2),3)
  eq(drillDepth(hit,6),4)
  damageRock(rock,0,at(8),at(1),5,.45)
  assert.equal(traceStone(rock,line,0),null)
  assert.equal(traceStone(rock,shotLine(at(0,2),at(20,2)),0),null)
  assert.equal(traceStone(rock,shotLine(at(0),at(0)),0),null)
  assert.equal(traceStone(stone(),line,0,.4),null)
  eq(traceStone(stone(),shotLine(at(8),at(12)),0).thickness,4)
  eq(traceStone(stone(),shotLine(at(10),at(20)),0).thickness,2)
})

test('projectile profile, calibre, grazing chord and split energy determine penetration',()=>{
  const pierces=(weapon,size,thickness,props={})=>rockImpact(shot(1,weapon),{size,...props},thickness,1,0).through
  for(const [size,max] of [['S',1.62],['M',2.95],['L',4.76],['XL',6.85]] as const){
    assert.ok(pierces('rail',size,max-.02))
    assert.ok(!pierces('rail',size,max))
    assert.ok(pierces('rail',size,max,{grade:1}))
    assert.ok(!pierces('rail',size,max-.02,{burst:3}))
    assert.ok(!pierces('torpedo',size,.1))
  }
  assert.ok(pierces('torpedo','L',1.7,{model:'katran'}))
  assert.ok(!pierces('ion','XL',1))
  const line=shotLine(at(0),at(20)),edge=shotLine(at(0,1.88),at(20,1.88))
  assert.ok(!pierces('rail','S',traceStone(stone(),line,0).thickness))
  assert.ok(pierces('rail','S',traceStone(stone(),edge,0).thickness))
})

test('successive obstacles consume the remaining work once, in flight order',()=>{
  const baseB={rocks:[stone(17,2,0),stone(6,1,1),stone(11,.8,2)],time:0,events:[]}
  const b:typeof baseB & {rockImpacts?:import('../src/starfield/battle.js').RockImpact[]}=baseB
  const round=shot()
  assert.equal(blockRound(b,round,at(20),{size:'XL'}),true)
  assert.deepEqual(b.rockImpacts.map(e=>e.rock),[1,2,0])
  assert.equal(round.rock,0)
  assert.equal(round.pierces.length,2)
  const [a,c]=round.pierces
  assert.ok(a.retained>c.retained&&c.retained>0)
  eq(b.rockImpacts[1].power,a.retained)
  eq(b.rockImpacts[2].power,c.retained)
  eq(round.flight,.75)
  eq(round.miss.x,15)
  assert.ok(a.at<a.leaveAt&&a.leaveAt<c.at&&c.leaveAt<round.flight)
  assert.ok(b.rocks.every(r=>r.hp===10&&!r.cuts))
  b.time=.25
  moveRocks(b,.25)
  assert.ok(b.rocks[1].cuts.length===1)
  assert.equal(b.rocks[0].cuts,undefined)
  b.time=1
  moveRocks(b,.75)
  assert.deepEqual(b.events.map(e=>e.through),[true,true,false])
  assert.equal(b.rockImpacts.length,0)
  assert.deepEqual(coverAlong(b,shotLine(at(0),at(20))).map(e=>e.rock.id),[0])
})

test('arrival time controls both the predicted and the real tunnel through a moving solid',()=>{
  const baseRock={...stone(10,1.5),vx:.29,vz:-.3,phase:.81,spin:.083,stone:true}
    const rock:typeof baseRock & {cuts?:Record<string,number>[]}=baseRock
  const baseB={rocks:[rock],time:0,events:[]}
  const b:typeof baseB & {rockImpacts?:import('../src/starfield/battle.js').RockImpact[]}=baseB
  const round=shot()
  assert.equal(blockRound(b,round,at(20),{size:'XL'}),false)
  const [hit]=b.rockImpacts
  assert.ok(hit.at>0&&hit.leaveAt>hit.at)
  assert.equal(coverAlong(b,shotLine(at(0),at(20),.5)).length,1)
  assert.deepEqual(coverAlong(b,shotLine(at(0),at(20),1),1,2),[])
  assert.equal(rock.cuts,undefined)
  b.time=hit.at
  moveRocks(b,b.time)
  assert.equal(rock.cuts.length,1)
  const p=hit.point
  assert.ok(rockDistance(rock,b.time,p.x,p.y,p.z)>.1)
  assert.equal(traceStone(rock,shotLine(p,at(20),1-hit.at),hit.at),null)
})
