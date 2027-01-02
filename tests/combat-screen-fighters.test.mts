import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createSpaceCombat} from '../src/combat/space/runtime.js'
import {deployments} from '../src/combat/space/plan.js'
import {eclipseRail} from '../src/combat/space/eclipse.js'
import {screenFlights} from '../src/combat/space/screenFlight.js'
import {screenCover} from '../src/combat/space/screenCover.js'
import {strikePlan} from '../src/combat/space/screenShots.js'
import {fighterScreen} from '../src/combat/space/swarm.js'
import {disposeTree} from '../src/core/dispose.js'

const vec=()=>new T.Vector3(),quat=()=>new T.Quaternion()
const near=(a,b)=>assert.ok(a.distanceTo(b)<1e-5,JSON.stringify({a,b}))

function take(t,config){
  const scene=createSpaceCombat(config)
  t.after(()=>scene.dispose())
  const {plan}=scene,{actors}=scene.ships
  const wing=scene.group.getObjectByName('Fighter screen')
  const pilots=screenFlights(plan,actors)
  return {scene,plan,actors,pilots,wing}
}

test('the raid sends four flights of three on converging, turning and over/under runs',t=>{
  const {plan,pilots,actors}=take(t,{...deployments.raid,seed:269})
  assert.equal(pilots.length,12)
  for(const ship of plan.left)assert.equal(pilots.filter(p=>p.carrier===ship.id).length,3)
  assert.equal(new Set(pilots.map(p=>p.formation)).size,3)
  const p=vec(),q=quat(),center=vec(),inv=quat(),direction=vec()
  let high=-Infinity,low=Infinity
  for(const pilot of pilots){
    const target=actors[pilot.target]
    assert.ok(pilot.left&&pilot.scale<.8)
    let front=false,aft=false,inbound=false,outbound=false
    for(let i=0;i<=96;i++){
      const time=pilot.launch+(plan.duration-pilot.launch)*i/96
      pilot.sample(time,p,q)
      target.flight.at(time,center,inv)
      p.sub(center).applyQuaternion(inv.invert()).divide(target.radii)
      assert.ok(p.length()>1,'crossed the target hull')
      if(p.x>1)front=true
      if(p.x<-1)aft=true
      high=Math.max(high,p.y)
      low=Math.min(low,p.y)
      const dx=direction.set(1,0,0).applyQuaternion(q).x
      if(dx>.66)inbound=true
      if(dx<-.66)outbound=true
    }
    assert.ok(front&&aft&&inbound&&outbound)
  }
  assert.ok(high>1.3&&low<-1.3)
})

test('Eclipse opens two cold launch lanes and ignites the nozzles clear of the doors',t=>{
  const {scene,pilots,actors,wing}=take(t,{...deployments.eclipse,seed:247})
  const p=vec(),center=vec(),q=quat(),[x,y,z]=eclipseRail
  const launches=pilots.filter(p=>actors[p.carrier].unit.key==='eclipse')
  assert.equal(launches.length,6)
  for(const pilot of launches){
    const ship=actors[pilot.carrier]
    ship.flight.at(pilot.launch,center,q)
    pilot.sample(pilot.launch,p)
    near(p.sub(center).applyQuaternion(q.invert()),new T.Vector3(x,y,pilot.lane*z))
    assert.equal(pilot.throttle(pilot.launch+.067),0)
    const warming=pilot.throttle(pilot.launch+.23)
    assert.ok(warming>0&&warming<pilot.throttle(pilot.launch+.56))
  }
  const first=launches[0]
  const lamps:RenderNode=wing.children[1],wake=(wing.children.at(-1) as RenderNode).geometry.attributes.wake
  scene.update(first.launch+.054)
  assert.equal(lamps.instanceColor.getX(0),0)
  assert.equal(Math.abs(wake.getW(0)),0)
  scene.update(first.launch+.57)
  assert.ok(lamps.instanceColor.getX(0)>.55)
  assert.ok(Math.abs(wake.getW(0))>.55)
})

function actualContact(mesh,origin,hit){
  const shell=new T.Mesh(mesh.geometry,mesh.material)
  const ray=new T.Raycaster(origin,hit.clone().sub(origin).normalize())
  const first=ray.intersectObject(shell,false)[0]
  assert.ok(first)
  near(first.point,hit)
}

test('shots leave both hardpoints, hit active fields, reach exposed armor and genuinely miss',t=>{
  const {plan,actors,pilots}=take(t,deployments.line)
  const events=strikePlan(plan,actors,pilots)
  assert.deepEqual(new Set(events.map(e=>e.outcome)),new Set(['shield','miss','hull']))
  assert.deepEqual(new Set(events.map(e=>e.barrel)),new Set([-1,1]))
  const p=vec(),q=quat(),center=vec(),local=vec()
  for(const shot of events){
    const {pilot,launch,contact,target,barrel,from,to,outcome}=shot
    assert.ok(launch>pilot.launch&&contact>launch&&contact<target.unit.destroyed)
    pilot.sample(launch,p,q)
    near(local.set(.343,.021,.425*barrel).multiplyScalar(pilot.scale).applyQuaternion(q).add(p),from)
    target.flight.at(contact,center,q)
    near(local.copy(shot.local).applyQuaternion(q).add(center),to)
    const origin=from.clone().sub(center).applyQuaternion(q.invert())
    const radius=local.copy(shot.local).divide(target.radii).length()
    if(outcome==='shield')assert.ok(Math.abs(radius-1)<1e-6)
    if(outcome==='hull')actualContact(target.armor,origin,shot.local)
    if(outcome==='miss'){
      assert.ok(radius>1.04)
      for(let j=0;j<=12;j++){
        const u=j/12
        target.flight.at(launch+(contact-launch)*u,center,q)
        local.lerpVectors(from,to,u).sub(center).applyQuaternion(q.invert()).divide(target.radii)
        assert.ok(local.length()>1)
      }
    }
  }
})

test('the four point-defence stations lead their target at launch and hit the actual fighter skin',t=>{
  const {scene,plan,actors,pilots,wing}=take(t,deployments.raid)
  const hull:RenderNode=wing.children[0]
  for(const pilot of pilots)pilot.armor=new T.Mesh(hull.geometry,hull.material)
  const events=[]
  screenCover(plan,actors,pilots,events)
  assert.equal(new Set(events.map(shot=>shot.index)).size,4)
  assert.ok(events.some(shot=>shot.outcome==='miss'))
  assert.ok(events.some(shot=>shot.outcome==='fighter'))
  const p=vec(),q=quat()
  for(const shot of events){
    const {pilot,launch,target,contact,from,to,index}=shot
    scene.update(launch)
    const station=target.guns.filter(g=>g.cover)[index]
    assert.equal(station.cover.pulse,1)
    const aim=station.cover.target
    const muzzle=station.pivot.clone().applyQuaternion(target.group.quaternion).add(target.group.position)
    muzzle.addScaledVector(p.subVectors(aim,muzzle).normalize(),station.size*(1-.185))
    near(muzzle,from)
    pilot.sample(contact,p,q)
    if(shot.outcome==='miss'){
      assert.ok(to.distanceTo(p)>1)
      continue
    }
    const local=to.clone().sub(p).applyQuaternion(q.invert()).divideScalar(pilot.scale)
    actualContact(hull,from.clone().sub(p).applyQuaternion(q).divideScalar(pilot.scale),local)
  }
  const muted=[]
  screenCover({...plan,config:{...plan.config,returnFire:false}},actors,pilots,muted)
  assert.equal(muted.length,0)
})

test('secondary fire flies without an escort and its local field wave follows the rotating hull',t=>{
  const {plan,actors,scene}=take(t,{...deployments.duel,screen:0})
  const target=scene.ships.defender
  const local=vec().set(target.radii.x,0,0),normal=vec().set(1,0,0)
  const launch=1.2,contact=1.6
  const q=quat(),center=vec()
  target.flight.at(contact,center,q)
  const from=vec().set(-9,2,1),to=local.clone().applyQuaternion(q).add(center)
  const group=new T.Group()
  t.after(()=>disposeTree(group))
  const event={from,to,launch,contact,outcome:'shield',local,target,normal,cover:true,left:true,pilot:{launch,index:0}}
  const update=fighterScreen(group,plan,actors,[event])
  const mesh:RenderNode=group.children[0],geo=mesh.geometry
  const {position,wake}=geo.attributes
  function pose(time){
    scene.update(time)
    update(time)
    assert.ok(geo.drawRange.count<=geo.index.count)
    return position.array.slice()
  }
  pose(launch-.03)
  assert.equal(mesh.visible,false)
  const half=pose((launch+contact)*.5)
  assert.equal(mesh.visible,true)
  near(vec().fromBufferAttribute(position,0),from.clone().lerp(to,.5))
  pose(contact+.072)
  const inverse=target.group.quaternion.clone().invert()
  let facets=0
  for(let i=0;i<position.count;i++){
    if(wake.getZ(i)<2)continue
    const site=vec().fromBufferAttribute(position,i).sub(target.group.position).applyQuaternion(inverse)
    assert.ok(Math.abs(site.divide(target.radii).length()-1.004)<1e-5)
    facets++
  }
  assert.ok(facets>=12)
  pose(contact+.55)
  assert.equal(mesh.visible,false)
  assert.deepEqual(pose((launch+contact)*.5),half)
})
