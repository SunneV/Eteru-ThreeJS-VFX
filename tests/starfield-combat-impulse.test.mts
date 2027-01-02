import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,PointLight,Scene,Vector3} from 'three'
import {classes} from '../src/combat/space/classes.js'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {director} from '../src/starfield/camera.js'
import {campaign} from '../src/starfield/campaign.js'
import {combatImpulse,lensResponse} from '../src/starfield/combatImpulse.js'
import {formation} from '../src/starfield/formation.js'
import {hullResponse} from '../src/starfield/hullResponse.js'
import {bearing} from '../src/starfield/tactics.js'

function setup(key='shrike',distance=24,fov=36){
  const camera=new PerspectiveCamera(fov,16/9,.08,1200)
  const group=new Group(),radii=new Vector3(...classes[key].radii)
  const actor={group,radii,unit:{key,id:0,heading:0,radius:radii.x},fieldId:5017}
  camera.position.set(-distance,distance*.3,0)
  camera.lookAt(group.position)
  camera.updateMatrixWorld()
  const base=camera.quaternion.clone()
  const lens=lensResponse(camera)
  const flash=new PointLight(0,0)
  const response=combatImpulse({camera,shake:lens.shake},flash,{pulse(){}})
  function advance(dt){
    camera.quaternion.copy(base)
    lens.apply(dt)
    camera.updateMatrixWorld()
    const p=group.position.clone().project(camera)
    return {x:p.x*960,y:p.y*540}
  }
  return {actor,flash,response,advance,lens}
}

const start=new Vector3(1,.2,0),mark=new Vector3(45,.2,0)
const right=new Vector3(0,0,45)
const site={point:new Vector3(0,.1,2),normal:new Vector3(0,0,1)}

test('a broadside pushes the camera away from the firing side, with a damped return',()=>{
  function kick(side,fps){
    const {actor,response,advance}=setup()
    response.shot({weapon:'broadside'},actor,start,{x:1,z:side*30})
    let result
    for(let i=0;i<fps/20;i++)result=advance(1/fps)
    return result.x
  }
  const starboard=kick(1,60)
  assert.ok(Math.abs(starboard)>2)
  assert.ok(Math.abs(starboard+kick(-1,60))<1e-7)
  for(const fps of [20,120,240])assert.ok(Math.abs(starboard-kick(1,fps))<1e-7)
})

test('socket, mass and distance affect recoil, while a wing launch never kicks its carrier',()=>{
  function pitch(key,event,distance?){
    const {actor,response,advance}=setup(key,distance)
    response.shot(event,actor,start,mark)
    return Math.abs(advance(.04).y)
  }
  const shot={weapon:'rail'}
  const rail=pitch('shrike',shot)
  assert.ok(rail>5&&rail<10,'rail recoil in pixels: '+rail)
  assert.ok(pitch('shrike',{weapon:'beam'})<rail*.3)
  assert.ok(pitch('meridian',shot)<rail*.72)
  assert.ok(pitch('shrike',shot,120)<rail*.7)
  assert.ok(pitch('shrike',{...shot,wing:true})<1e-7)
  assert.ok(pitch('shrike',{...shot,ricochet:true})<1e-7)
})

test('a breach dominates the light at the original plate even when a later contact reuses the site',()=>{
  const {actor,flash,response}=setup()
  const contact={point:site.point.clone(),normal:site.normal.clone()}
  response.hit({shield:true,broken:true,damage:16},actor,right,contact)
  const peak=flash.intensity
  assert.ok(flash.position.distanceTo(new Vector3(0,.1,2.58))<1e-7)
  contact.point.set(4,0,0)
  response.hit({shield:true,absorbed:9},actor,right,contact)
  response.shot({weapon:'beam'},actor,start,mark)
  assert.ok(flash.position.distanceTo(new Vector3(0,.1,2.58))<1e-7)
  assert.equal(flash.intensity,peak)
  flash.intensity=0
  response.shot({weapon:'beam'},actor,start,mark)
  assert.ok(flash.position.equals(start)&&flash.intensity>0)
})

test('the shield absorbs vibration and distant nonlethal hits leave the pilot steady',()=>{
  function impact(event,id){
    const {actor,response,advance}=setup()
    actor.unit.id=id
    response.hit(event,actor,right,site)
    return Math.abs(advance(.04).x)
  }
  const shield=impact({shield:true,absorbed:20},0)
  const hull=impact({damage:20},0)
  const breach=impact({shield:true,broken:true},0)
  assert.ok(shield>1&&shield<hull*.45&&breach>hull)
  assert.ok(impact({shield:true,absorbed:20},1)<1e-7)
  assert.ok(impact({damage:20},1)<1e-7)
})

test('a sustained barrage remains bounded at optical zoom, pauses, settles and resets',()=>{
  for(const fov of [30,36,43]){
    const {actor,response,advance,lens}=setup('kestrel',12,fov)
    for(let i=0;i<75;i++){
      response.hit({broken:true},actor,right,site)
      const {x,y}=advance(.01)
      assert.ok(Math.hypot(x,y)<11.5)
      const paused=advance(0)
      assert.ok(Math.hypot(x-paused.x,y-paused.y)<1e-7)
    }
    assert.ok(Math.abs(advance(.8).x)<1e-7)
    response.hit({broken:true},actor,right,site)
    lens.reset()
    assert.ok(Math.abs(advance(.04).x)<1e-7)
  }
})

test('a heavy axial hit bends and releases the deck without altering the bank or heading',()=>{
  const {actor}=setup()
  const hull=hullResponse(actor.group,actor.unit,1)
  const helm=hullResponse(actor.group,actor.unit,1)
  const hit=new Vector3(2,0,0)
  hull.impulse({type:'hit',damage:26},mark,hit)
  const gap=dt=>hull.step(dt,.35,0).z-helm.step(dt,.35,0).z
  assert.ok(gap(.08)>.05)
  assert.ok(gap(.24)<-.005)
  assert.ok(Math.abs(gap(1.2))<1e-8)
  assert.equal(actor.unit.heading,0)
  assert.equal(actor.group.position.length(),0)
})

test('a live shot lights the moving tube, then the struck plate in the Eco formation',t=>{
  const {response,flash,advance}=setup()
  const battle=battleFor(campaign({ship:'shrike',auto:false,racks:{shrike:['rail',null]}}),0)
  const [pilot,foe]=battle.units
  Object.assign(pilot,{x:-20,z:0,velocity:0,throttle:0})
  Object.assign(foe,{x:0,z:0,velocity:0})
  foe.wait.pulse=100
  battle.rocks=[]
  const fleet=formation(new Scene(),battle.units,0,battle,{level:'eco',density:.38},response)
  t.after(()=>fleet.dispose())
  assert.ok(command(battle,'fire',0))
  const [shot]=battle.events
  fleet.update(0,0,battle.events)
  const [shooter,defender]=fleet.actors
  const tip=shooter.guns.muzzle(shot.station,bearing(pilot,foe),new Vector3(),shot.tube)
  assert.ok(flash.intensity>0&&flash.position.distanceTo(tip)<1e-6)
  assert.ok(Math.abs(advance(.04).y)>1)
  for(let i=0;i<120;i++){
    battle.events.length=0
    tick(battle,1/60)
    flash.intensity*=Math.exp(-12.7/60)
    fleet.update(battle.time,1/60,battle.events)
    if(defender.impact.serial!==shot.serial)continue
    const spot=defender.impact.point.clone().addScaledVector(defender.impact.normal,.58)
    assert.ok(flash.intensity>0&&flash.position.distanceTo(spot)<1e-6)
    return
  }
  assert.fail('The round did not reach the defender')
})

test('a collision kicks along the contact normal and a reactor pulse fades with distance',()=>{
  const {actor,response,advance}=setup()
  response.rock({type:'collision',target:0,point:site.point,normal:site.normal,shield:true},actor)
  assert.ok(Math.abs(advance(.04).x)>4)
  function shock(distance){
    const {actor,response,advance}=setup('shrike',distance)
    actor.unit.id=1
    response.reactor({capital:true},actor)
    return Math.abs(advance(.04).y)
  }
  assert.ok(shock(160)<shock(18)*.12)
})

test('the overview ignores impacts and discards residual chase motion',()=>{
  const battle=battleFor(campaign(),0)
  const calm=director(),hit=director()
  for(const lens of [calm,hit]){
    lens.resize(1920,1080,{x:0,y:0,width:1920,height:1080})
    lens.tactical(battle,0,0)
  }
  hit.shake(.9,right)
  for(const lens of [calm,hit]){
    lens.chart()
    lens.tactical(battle,.03,0)
  }
  hit.shake(.9,right)
  for(const lens of [calm,hit])lens.tactical(battle,.03,0)
  assert.ok(calm.camera.quaternion.angleTo(hit.camera.quaternion)<1e-7)
})
