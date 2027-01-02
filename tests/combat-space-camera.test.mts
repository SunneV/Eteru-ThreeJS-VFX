import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {classes} from '../src/combat/space/classes.js'
import {orbitCamera} from '../src/combat/space/direction.js'
import {flightPath} from '../src/combat/space/flight.js'
import {cutPlan} from '../src/combat/space/cutPlan.js'
import {shotPlan} from '../src/combat/space/shotPlan.js'
import {beltLayout} from '../src/combat/space/beltLayout.js'
import {beltSpeed} from '../src/combat/space/beltLane.js'
import {spacePlan,deployments} from '../src/combat/space/plan.js'

function scene(options){
  const plan=spacePlan(options)
  const actors=plan.units.map(unit=>({
    unit,radii:new T.Vector3(...classes[unit.key].radii),flight:flightPath(plan,unit)
  }))
  const framing={width:1,height:1,mode:'cinema'}
  return {plan,actors,framing,get:orbitCamera(plan,framing,actors)}
}

function axis(frame){
  return new T.Vector3(...frame.eye).sub(new T.Vector3(...frame.aim)).normalize()
}

function projection(scene,t,unit,aspect=1.6){
  const frame=scene.get(t,aspect)
  const lens=new T.PerspectiveCamera(frame.fov,aspect,.1,500)
  lens.position.fromArray(frame.eye)
  lens.lookAt(...frame.aim as [number,number,number])
  lens.rotateZ(frame.roll*Math.PI/180)
  lens.updateMatrixWorld(true)
  const group=new T.Object3D()
  scene.actors[unit.id].flight(t,{group},new T.Vector3())
  const p=group.position.project(lens)
  return Math.max(Math.abs(p.x),Math.abs(p.y))
}

test('the side camera holds its lens through flybys, casualties and reverse seeks',()=>{
  for(const order of [deployments.wing,deployments.barrage,deployments.carrierWing]){
    const {plan,framing,get}=scene({...order,salvos:4})
    const t=plan.shots[0].contact
    const cinema=get(t)
    framing.mode='side'
    const side=get(0)
    assert.equal(side.roll,0)
    assert.equal(side.kick,null)
    for(const time of [plan.duration,t,.6,plan.duration*.74])assert.deepEqual(get(time),side)
    get(t,.46)
    assert.deepEqual(get(t),side)
    framing.mode='cinema'
    assert.deepEqual(get(t),cinema)
  }
})

test('the seed changes the view axis and the same camera pose survives a rewind',()=>{
  const shoot=seed=>{
    const {get,plan}=scene({...deployments.duel,seed})
    const time=plan.batteries[0].launch-.39
    const frame=get(time)
    get(plan.duration)
    get(.1)
    assert.deepEqual(get(time),frame)
    return axis(frame)
  }
  assert.ok(shoot(247).angleTo(shoot(731))>.45)
})

test('the firing hull and the struck ship stay on screen from minimum to maximum range',()=>{
  for(const seed of [0,731,2147483647])for(const distance of [12,100]){
    for(const weaponId of [5029,5039,5040,5042]){
      const shot=scene({...deployments.duel,distance,seed,weaponId})
      const {plan}=shot
      assert.ok(projection(shot,plan.shots[0].launch,plan.left[0])<.9)
      assert.ok(projection(shot,plan.shots[0].contact+.09,plan.right[0])<.9)
    }
  }
})

test('cinema holds a real loss, including a fast escort kill before the flagship missile reaches the wreck',()=>{
  for(const options of [
    {...deployments.siege,seed:143,salvos:4},
    {...deployments.barrage,seed:849,salvos:4},
    {...deployments.siege,seed:321,defender:'kestrel',weaponId:5039,distance:100,
      leftArms:[5029,5029,5029,5029,5029],attackers:6,salvos:3}
  ]){
    const shot=scene(options)
    const losses=shot.plan.units.filter(unit=>Number.isFinite(unit.destroyed))
    assert.ok(losses.some(unit=>projection(shot,unit.destroyed,unit)<.43&&
      projection(shot,unit.destroyed+.26,unit)<.25))
  }
})

// The edit sheet is computed before playback. A cut is legal only on
// those exact marks. All intervening frames retain the angular guard.
function editMarks(plan){
  return cutPlan(plan,shotPlan(plan)).flatMap(cut=>[cut.start/plan.rate,cut.end/plan.rate])
}

test('camera turns stay on the same side of the firing line, including dives below the fleet',()=>{
  for(const order of Object.values(deployments)){
    for(const options of [{seed:731},{seed:1039,entry:'none',distance:100,tempo:160}]){
      const {plan,get}=scene({...order,...options})
      const marks=editMarks(plan)
      let previous=get(0)
      let prior=axis(previous)
      const step=1/30/plan.rate
      for(let t=step;t<plan.duration;t+=step){
        const frame=get(t),next=axis(frame)
        assert.ok(next.z>.2)
        assert.ok(Math.abs(next.y)<.9)
        assert.ok(Math.abs(frame.roll)<5)
        if(frame.take!==previous.take){
          assert.ok(marks.some(at=>at>t-step-1e-8&&at<=t+1e-8))
        }else assert.ok(prior.angleTo(next)<.061)
        prior=next
        previous=frame
      }
    }
  }
})

for(const tactic of ['line','raid'])test(`a zoomed ${tactic} pass clears a dense cruiser wing without a sudden change in distance`,()=>{
  const battle=scene({
    tactic,attacker:'kestrel',defender:'arbalest',returnFire:true,
    leftWing:['rampart','arbalest','manta','meridian','aerie'],
    rightWing:['manta','meridian','aerie','vesper','caldera'],
    weaponId:5038,counterWeaponId:5044,
    leftArms:[5041,5044,5031,5034,5037],rightArms:[5034,5037,5040,5043,5030],
    salvos:4,force:180,response:'break',tempo:160,distance:12,seed:114,cameraRange:65
  })
  const {get,plan}=battle
  const marks=editMarks(plan)
  let last=0
  for(let t=0;t<plan.duration;t+=1/60){
    const frame=get(t,2.25)
    if(frame.take==='return'){
      assert.ok(projection(battle,t,plan.left[0],2.25)<.9)
      assert.ok(projection(battle,t,plan.right[0],2.25)<.9)
    }
    const radius=new T.Vector3(...frame.eye).distanceTo(new T.Vector3(...frame.aim))
    if(last&&!marks.some(at=>at>t-1/60-1e-8&&at<=t+1e-8))assert.ok(Math.abs(radius-last)/last<.13)
    last=radius
  }
})

test('the first flash cuts to a crossing, a real escort, and the final reply or loss',()=>{
  for(const [preset,seed] of [['raid',269],['pincer',391],['carrierWing',391],['belt',105]]){
    const {plan,get}=scene({...deployments[preset],seed})
    const cuts=cutPlan(plan,shotPlan(plan))
    assert.ok(cuts.length>=3&&cuts.length<=4)
    for(const shot of cuts){
      assert.ok(shot.end-shot.start>=.95)
      const mid=(shot.start+shot.end)/2/plan.rate
      const pose=get(mid)
      assert.equal(pose.take,shot.type)
      // Only the last take stays with a hull after its loss, through the core flash.
      if(shot.type==='doom')assert.ok(shot.start<shot.ship.destroyed*plan.rate&&shot.core<shot.end)
      else assert.ok(mid<shot.ship.destroyed)
      if(shot.type==='run'){
        assert.ok(shot.ship.index>0)
        assert.ok(classes[shot.ship.key].mass<1.3)
      }
      get(plan.duration)
      get(0)
      assert.deepEqual(get(mid),pose)
    }
    const fire=plan.batteries[0].launch
    assert.ok(cuts[0].end>=fire*plan.rate&&cuts[0].end<fire*plan.rate+.3)
    assert.equal(get(plan.duration).take,'tracking')
  }
})

test('the lens clears arriving hulls, returning escorts and drifting rocks in portrait and widescreen',()=>{
  const eye=new T.Vector3(),p=new T.Vector3(),q=new T.Quaternion(),offset=new T.Vector3()
  for(const [preset,seed] of [['raid',269],['raid',2147483647],['pincer',391],['carrierWing',391],['belt',143],['eclipse',247]]){
    const {plan,get,actors}=scene({...deployments[preset],seed,salvos:4,cameraRange:65})
    const rocks=beltLayout(plan)??[]
    for(const aspect of [.47,1.66,2.25]){
      const step=1/30/plan.rate
      for(let t=0;t<plan.duration;t+=step){
        const {eye:xyz}=get(t,aspect)
        eye.fromArray(xyz)
        for(const actor of actors){
          const {unit,radii,flight}=actor
          if(t<unit.arrival-.365/plan.rate||t>=unit.destroyed)continue
          flight.at(t,p,q)
          const gap=offset.subVectors(eye,p).applyQuaternion(q.invert()).divide(radii).length()
          assert.ok(gap>1,preset+' '+unit.key+' at '+t)
        }
        for(const r of rocks){
          p.set(r.x,r.y,r.z-t*plan.rate*beltSpeed)
          assert.ok(p.distanceTo(eye)>r.radius+.1)
        }
      }
    }
  }
})

test('a wide carrier opens from above its launch rail and answers a vertical flagship across the same axis',()=>{
  const {plan,get}=scene({...deployments.eclipse,seed:247})
  const shots=shotPlan(plan)
  const [approach,counter,wide]=cutPlan(plan,shots)
  assert.equal(approach.type,'crescent')
  assert.equal(approach.ship,plan.left[0])
  assert.equal(counter.type,'reverse')
  assert.equal(counter.ship,plan.right[0])
  assert.equal(wide.type,'crane')
  const opening=get(approach.start+.14)
  const answer=get(counter.start+.19)
  const overhead=get((wide.start+wide.end)*.5)
  assert.ok(axis(opening).y>.58&&axis(answer).x>.72&&axis(overhead).y>.66)
  for(const frame of [opening,answer,overhead])assert.ok(axis(frame).z>.2)
})

test('the first reactor flash precedes a single, damped pressure wave in the tracking camera',()=>{
  const {plan,get}=scene({...deployments.siege,seed:143,salvos:4})
  const loss=shotPlan(plan).finish
  assert.ok(loss.loss)
  const view=offset=>get((loss.time+offset)/plan.rate)
  const flash=view(0),recoil=view(.25),settled=view(1.34)
  assert.ok(recoil.fov>flash.fov+1)
  assert.ok(settled.fov<recoil.fov)
  assert.deepEqual(view(.25),recoil)
})

test('a zoomed shot stays clear when an outer escort crosses the lens from behind',()=>{
  const roster=[
    {...deployments.carrierWing,attacker:'eclipse',leftArms:[5034,5041,5029],
      rightArms:[5034,5038],response:'raise',weaponId:5034,entry:'pulse',tempo:60,seed:453},
    {...deployments.siege,attacker:'rampart',leftArms:[5042,5038,5031],
      response:'absorb',weaponId:5031,entry:'pulse',tempo:160,seed:1145}
  ]
  const local=new T.Vector3(),p=new T.Vector3(),q=new T.Quaternion()
  for(const options of roster){
    const {plan,actors,get}=scene({...options,distance:12,salvos:3,cameraRange:65})
    for(let t=0;t<plan.duration;t+=1/(60*plan.rate)){
      const {eye}=get(t,1.66)
      for(const actor of actors){
        if(t<actor.unit.arrival)continue
        actor.flight.at(t,p,q)
        local.fromArray(eye).sub(p).applyQuaternion(q.invert()).divide(actor.radii)
        assert.ok(local.length()>1,actor.unit.key+' at '+t)
      }
    }
  }
})
