import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {classes} from '../src/combat/space/classes.js'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {createOrdnance} from '../src/starfield/ordnance.js'
import {pointOnLine,shotLine,traceStone} from '../src/starfield/rockRay.js'
import {sampleTrail} from '../src/starfield/dustTrails.js'
import {arsenal} from '../src/starfield/arsenal.js'
import {demonstration} from '../src/starfield/gunnery.js'

const vector=(...v)=>new T.Vector3(...v)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`)
const same=(a,b)=>near(a.distanceTo(b),0)
function range(t,id,options={},units?){
  const scene=new T.Group()
  const actors=[-12,13].map((x,id)=>{
    const unit=units?.[id]??{id,x,z:0,key:id?'caldera':'rampart',heading:id?Math.PI:0,hp:100}
    const group=new T.Group()
    group.position.set(unit.x,unit.y??0,unit.z)
    if(units)group.rotation.y=-unit.heading
    const radii=units?vector(...classes[unit.key].radii):vector(3,2,2)
    const result={unit,group,radii,fieldId:5017}
    return result as typeof result & {guns?:Record<string,unknown>}
  })
  const fx=createOrdnance(scene,actors)
  t.after(()=>fx.dispose())
  const event={id,serial:1,source:0,target:1,time:11,flight:2.3,power:.72,
    magnitude:1.62,from:vector(-11,.5,.75),...options}
  fx.shot(event)
  const round=scene.getObjectByName('Battery discharge')
  const get=name=>round.getObjectByName(name)
  const u=(get('Muzzle and payload') as RenderNode).material.uniforms
  const world=p=>p.clone().multiplyScalar(round.scale.x).add(round.position)
  const run=elapsed=>fx.update(event.time+elapsed)
  return {scene,actors,fx,event,round,get,u,world,run}
}

test('one visible shot crosses all four moving rock surfaces on the simulation clock',t=>{
  for(const [id,profile] of [[5029,'laser'],[5030,'twin'],[5041,'rail'],[5038,'rocket'],[5042,'crescent']]){
    const line=shotLine(vector(-10,1,1.3),vector(11,-.8,-1),2.3)
    const pierces=[.77,.5,.32,.14].map((retained,i)=>{
      const near=.08+i*.18,far=near+.07
      return {entry:pointOnLine(line,near),exit:pointOnLine(line,far),
        at:11+near*line.flight,leaveAt:11+far*line.flight,retained}
    })
    const {fx,event,u,round,run,world,get}=range(t,id,{pierces})
    const sample=time=>sampleTrail(vector(),round,u,profile,0,time-event.time-event.flight)
    run(.05)
    assert.equal(u.passages.value,4)
    for(const surface of pierces){
      const {at,leaveAt,entry,exit,retained}=surface
      same(sample(at),entry)
      same(sample(leaveAt),exit)
      same(sample((at+leaveAt)/2),vector().lerpVectors(entry,exit,.5))
      fx.update(leaveAt)
      near(u.strength.value,Math.sqrt(retained))
    }
    const wake=(get(id===5042?'Wingtip filaments':'Ionised wake') as RenderNode).material
    assert.equal(wake.uniforms.firstPath,u.firstPath)
    assert.equal(wake.uniforms.entryAt,u.entryAt)
    assert.match(wake.vertexShader,/passage\(t,origin,strike\)/)
    if(id===5029||id===5030){
      assert.match(wake.vertexShader,/energyAt\(at\)/)
      assert.equal(wake.uniforms.strength.value,1)
    }
    const impact=event.time+event.flight
    same(sample(impact),world(u.intercepts.value[0]))
    assert.ok(fx.hit({...event,shield:true,time:impact}))
    run(event.flight+.02)
    assert.ok(get('Contact star').visible)
    run(event.flight+2)
    fx.shot({...event,time:17,serial:2,pierces:undefined,magnitude:.87})
    fx.update(17.02)
    assert.ok(round.visible)
    assert.equal(u.passages.value,0)
    assert.equal(u.strength.value,1)
    if(u.bore)assert.equal(u.bore.value,0)
  }
})

test('rock zero is a hard stop, even with no live defender, and never ignites a shield',t=>{
  for(const id of [5029,5038,5039,5041]){
    const miss={x:1.23,y:2.7,z:-3.24}
    const {actors,scene,fx,event,run,get,u,world}=range(t,id,{miss,rock:0})
    actors[1].group.visible=false
    actors[1].unit.hp=0
    run(event.flight-.01)
    assert.equal(get('Contact star').visible,false)
    assert.equal(fx.hit({...event,time:event.time+event.flight,shield:true}),undefined)
    run(event.flight+.03)
    const star:RenderNode=get('Contact star')
    assert.ok(star.visible)
    same(world(star.material.uniforms.epicentre.value),miss)
    for(let i=0;i<u.count.value;i++)same(world(u.salvoSites.value[i]),miss)
    assert.equal(scene.getObjectByName('Shield response · caldera').visible,false)
  }
})

test('the barrel tracks a rock while the muzzle flash follows recoil without dragging a released dart',t=>{
  const miss={x:0,y:0,z:12}
  for(const id of [5029,5041]){
    const {actors,event,u,run,world}=range(t,id,{miss,rock:0})
    const turret=vector(-11.12,.62,.22)
    actors[0].guns={muzzle(station,angle,out){
      near(angle,Math.PI/4)
      out.copy(turret)
      return true
    }}
    run(.045)
    same(world(u.releases.value[0]),id===5029?turret:event.from)
    if(id===5041)same(world(u.mouth.value),turret)
  }
})

test('the shipyard uses the same bore sizes, two tip traces and visible shaders without live fades',t=>{
  for(const key of ['rook','longbow','lyra','wasp','skein']){
    const demo=demonstration(arsenal[key][0],5017)
    t.after(()=>demo.dispose())
    demo.animate(.047)
    const group=demo.scene.getObjectByName('Test discharge 1')
    const head=(group.getObjectByName('Muzzle and payload') as RenderNode).material
    assert.doesNotMatch(head.fragmentShader,/uPlayEnvelope/)
    if(key==='rook'||key==='longbow'){
      assert.equal(head.uniforms.bore.value,key==='rook'?0:1)
      assert.equal((group.getObjectByName('Confinement rings') as RenderNode).material.uniforms.bore,head.uniforms.bore)
    }
    if(key==='skein'){
      assert.equal(group.getObjectByName('Ionised wake'),undefined)
      assert.equal(group.getObjectByName('Exhaust sparks'),undefined)
      assert.ok(group.getObjectByName('Wingtip filaments').visible)
      assert.equal((group.getObjectByName('Wingtip sparks') as RenderNode).geometry.instanceCount,2)
    }
  }
})

test('a manually aimed Rook burst uses its existing tunnel instead of drawing the next shots across the lip',t=>{
  const battle=battleFor(campaign({auto:false}),0)
  const [pilot,enemy]=battle.units
  Object.assign(pilot,{x:0,velocity:0,throttle:0})
  Object.assign(enemy,{x:28,y:0,z:.99,gate:Infinity,velocity:0,throttle:0})
  const rock={id:0,x:12,y:0,z:0,radius:.54,hp:6,spin:0}
  battle.rocks=[rock]
  assert.ok(command(battle,'excavate',{slot:0,rock:0}))
  let shots=0
  for(let i=0;i<30;i++){
    for(const shot of battle.events){
      if(shot.type!=='shot'||shot.source)continue
      const {round,u,run}=range(t,shot.id,{...shot,from:vector().copy(shot.origin)},battle.units)
      run(0)
      const sample=time=>sampleTrail(vector(),round,u,'rail',0,time)
      const end=sample(0)
      same(end,shot.directEnd)
      assert.ok(u.routed.value)
      const line=shotLine(sample(-shot.flight),end,shot.flight)
      const hit=traceStone(rock,line,shot.time)
      if(!shots++)near(hit.thickness,1.08)
      else{
        assert.equal(hit,null)
        assert.ok(shot.directSpan)
        assert.equal(u.passages.value,0)
        assert.equal(u.strength.value,1)
      }
    }
    battle.events.length=0
    tick(battle,1/60)
  }
  assert.equal(shots,3)
})

test('an open bore fixes the middle of a live laser while its emitter and the contact on a turning hull move',t=>{
  const origin=vector(-11,0,0),directEnd=vector(10,0,0)
  const directContact=vector(-3,0,0)
  const {actors,event,u,round,run,fx}=range(t,5029,{origin,directEnd,directContact,directSpan:[8,10],flight:2.1})
  const sample=time=>sampleTrail(vector(),round,u,'laser',0,time)
  const [gun,target]=actors
  gun.group.position.z+=.6
  target.group.position.add(vector(1,.4,1.75))
  target.group.rotation.y=.29
  Object.assign(target.unit,{...target.group.position,heading:target.unit.heading-.29})
  run(1.05)
  same(sample(-2.1),event.from.clone().add(vector(0,0,.6)))
  same(sample(-1.3),vector(-3,0,0))
  same(sample(-1.1),vector(-1,0,0))
  same(sample(0),vector(-3,0,0).applyQuaternion(target.group.quaternion).add(target.group.position))
  assert.equal(u.strength.value,1)
  run(4)
  fx.shot({...event,serial:2,time:16,directSpan:undefined,directEnd:undefined,directContact:undefined})
  fx.update(16.2)
  assert.equal(u.routed.value,false)
})

test('a hard stop clips the open segment to the shortened flight and charges only the solid passage',t=>{
  const origin=vector(-11,0,0),directEnd=vector(21,0,0),miss=vector(5,0,0)
  const pierces=[{entry:vector(-3,0,0),exit:vector(-2,0,0),at:11.8,leaveAt:11.9,retained:.36}]
  for(const directSpan of [[2,4],[12,14]]){
    const {round,u,run}=range(t,5038,{origin,directEnd,miss,rock:0,flight:1.6,pierces,directSpan})
    run(.95)
    assert.equal(u.passages.value,1)
    near(u.strength.value,.6)
    const sample=time=>sampleTrail(vector(),round,u,'rocket',0,time)
    for(const distance of [...directSpan,8,9])same(sample(distance/10-1.6),vector(distance-11,0,0))
    same(sample(0),miss)
  }
})
