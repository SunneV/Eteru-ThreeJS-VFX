import test from 'node:test'
import assert from 'node:assert/strict'
import {classes} from '../src/combat/space/classes.js'
import {beginApproach} from '../src/starfield/approach.js'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {yard} from '../src/starfield/catalog.js'
import {navigate} from '../src/starfield/flight.js'
import {moveRocks} from '../src/starfield/obstacles.js'
import {collideRocks} from '../src/starfield/rockCollision.js'
import {damageRock,rockDistance,stoneCut} from '../src/starfield/rockSdf.js'

const steps=[.1,1/30,1/60,1/120]
const close=(a,b,tolerance=.001)=>assert.ok(Math.abs(a-b)<tolerance,a+' ≠ '+b)

function lane({key='shrike',speed,place=12,rock={}}:{key?:string,speed?:number,place?:number,rock?:object}={}){
  const b=battleFor(campaign({ship:key,ships:[key],auto:false}),0)
  const [pilot,foe]=b.units
  const baseStone={id:0,x:0,y:0,z:0,vx:0,vz:0,hp:3,radius:3,...rock}
  const stone:typeof baseStone & {struck?:number,cuts?:import('../src/starfield/battle.js').DebrisRock['cuts']}=baseStone
  pilot.x=-place
  pilot.velocity=speed??pilot.spec.speed
  pilot.throttle=pilot.velocity/pilot.spec.speed
  foe.x=70
  foe.hp=0
  b.rocks=[stone]
  return {b,pilot,foe,stone}
}

function step(b,dt){
  b.time+=dt
  navigate(b,dt)
  moveRocks(b,dt)
  collideRocks(b,dt)
}

function crash(options={},dt=.1){
  const scene=lane(options)
  for(let i=0;i<20/dt&&!scene.b.events.length;i++)step(scene.b,dt)
  assert.equal(scene.b.events.length,1)
  return {...scene,hit:scene.b.events[0]}
}

test('a direct hit stops the bow at the surface, exhausts one sector and cuts a crater once',()=>{
  const expected=crash().hit
  for(const dt of steps){
    const {b,pilot,stone,hit}=crash({},dt)
    assert.equal(hit.type,'collision')
    assert.equal(hit.rock,0)
    assert.equal(hit.serial,1)
    assert.ok(hit.shield&&hit.breach&&!hit.broken&&hit.damage>0)
    assert.equal(hit.side,0)
    close(hit.point.x,-stone.radius)
    close(hit.normal.x,-1)
    close(pilot.x,-stone.radius-classes.shrike.radii[0],.004)
    close(pilot.velocity,0)
    assert.equal(pilot.y,0)
    close(hit.damage,expected.damage)
    close(hit.absorbed,pilot.spec.shield)
    assert.ok(pilot.sectors.slice(1).every(v=>v===pilot.spec.shield))
    assert.ok(rockDistance(stone,b.time,hit.point.x,0,0)>0)
    assert.equal(stone.struck,hit.time)
    for(let i=0;i<6/dt;i++)step(b,dt)
    assert.equal(b.events.length,1)
    assert.equal(stone.cuts.length,1)
    assert.equal(stone.hp,2)
    assert.ok(command(b,'course',Math.PI*.65))
    for(let i=0;i<8/dt;i++)step(b,dt)
    assert.ok(pilot.z>8&&pilot.velocity>2)
    assert.equal(b.events.length,1)
  }
})

test('a shieldless impact reaches armor and the reduced mass governs shock at equal speed',()=>{
  const {b,pilot}=lane({speed:2})
  pilot.shields=false
  for(let i=0;i<70&&!b.events.length;i++)step(b,.1)
  const hit=b.events[0]
  assert.ok(!hit.shield&&hit.absorbed===0&&hit.damage>0)
  assert.ok(pilot.sectors.every(v=>v===pilot.spec.shield))
  const slow=crash({speed:1}).hit,fast=crash({speed:2}).hit
  const heavy=crash({key:'rampart',speed:2}).hit
  close(fast.absorbed,4*slow.absorbed)
  assert.ok(heavy.absorbed>fast.absorbed)
  assert.ok(!fast.breach&&fast.damage===0)
})

test('larger rocks hit harder through a full sector and a glancing pass bleeds less energy',()=>{
  for(const key of ['shrike','caldera','meridian']){
    let previous=0
    for(const radius of [.3,.5,1,1.5,2,3,4.5]){
      const {hit,pilot}=crash({key,place:16,rock:{radius,hp:radius<1.3?1:6}})
      const shock=hit.absorbed+hit.damage
      assert.ok(shock>previous,key+' '+radius)
      assert.ok(pilot.velocity<pilot.spec.speed)
      if(radius>=1.5)close(pilot.velocity,0)
      previous=shock
    }
  }
  const center=crash({rock:{radius:4.5}}).hit
  const shoulder=crash({rock:{radius:4.5,z:4}}).hit
  assert.ok(center.damage>shoulder.damage&&center.damage>crash().hit.damage)
})

test('a capital passing alongside cannot carry the pilot below a chip or a large boulder',()=>{
  for(const dt of [.1,1/60])for(const radius of [.5,3.8]){
    const {b,pilot}=lane({place:25,rock:{radius,hp:radius<1?1:5}})
    const capital=battleFor(campaign({cleared:8}),7).units[1]
    b.units[1]=capital
    let lift=0
    for(let i=0;i<10/dt&&!b.events.length;i++){
      // Hold the escort on a parallel trajectory inside the lane planner.
      capital.x=pilot.x
      capital.z=10
      capital.throttle=capital.velocity=0
      step(b,dt)
      lift=Math.max(lift,Math.abs(pilot.y))
    }
    const hit=b.events[0]
    assert.ok(lift>4&&hit?.target===0)
    close(pilot.y,0,.03)
    close(hit.point.x,-radius,.005)
    assert.equal(hit.broken,radius<1)
    if(!hit.broken)close(pilot.velocity,0,.01)
  }
})

test('a hull at rest against the same scar pays no further shield or armor damage',()=>{
  const {b,pilot,stone}=crash({rock:{stone:true,phase:0,radius:3.6}})
  pilot.velocity=pilot.throttle=pilot.slideX=pilot.slideZ=pilot.turn=0
  const hp=pilot.hp,shields=pilot.sectors.slice(),strength=stone.hp
  for(let i=0;i<180;i++)step(b,.1)
  assert.equal(b.events.length,1)
  assert.equal(pilot.hp,hp)
  assert.equal(stone.hp,strength)
  assert.deepEqual(pilot.sectors,shields)
})

test('a later approach after separation can hit the same rock again',()=>{
  const {b,pilot,stone}=crash()
  pilot.x=-12
  pilot.velocity=0
  step(b,.1)
  assert.ok(!pilot.contacts[stone.id])
  for(let n=0;n<100;n++)step(b,.1)
  assert.equal(b.events.length,2)
  assert.equal(b.events[1].serial,b.events[0].serial+1)
  assert.equal(stone.hp,1)
})

test('a returning capital shield resolves an overlapping fragment without a one-frame jump',()=>{
  for(const dt of steps){
    const {b,pilot,stone}=lane({key:'meridian',speed:0,place:6.9,
      rock:{radius:.31,stone:true,phase:2.1,hp:1}})
    pilot.sectors[0]=0
    step(b,dt)
    close(pilot.x,-6.9)
    pilot.sectors[0]=pilot.spec.shield
    for(let i=0;i<2/dt;i++){
      const {x,z}=pilot
      step(b,dt)
      assert.ok(Math.hypot(pilot.x-x,pilot.z-z)<4*dt)
    }
    assert.ok(Math.hypot(pilot.x-stone.x,pilot.z-stone.z)>classes.meridian.radii[0])
    assert.equal(b.events.length,0)
  }
})

test('a glancing pass conserves sideways travel while a small rock breaks under the bow',()=>{
  for(const dt of steps){
    const {b,pilot,hit}=crash({rock:{z:4}},dt)
    assert.ok(pilot.slideZ<0&&pilot.velocity>2&&pilot.velocity<pilot.spec.speed)
    assert.ok(hit.side===1&&hit.absorbed>0)
    for(let i=0;i<7/dt;i++)step(b,dt)
    assert.ok(pilot.x>6&&pilot.z<-.8)
    assert.equal(b.events.length,1)
    const small=crash({rock:{radius:.5,hp:1}},dt)
    assert.ok(small.hit.broken&&!small.hit.breach)
    assert.ok(small.pilot.velocity>0&&small.pilot.velocity<small.pilot.spec.speed)
    assert.equal(small.stone.hp,0)
  }
})

test('a drifting stone can hit a stationary ship from the side but an overhead one cannot lift it',()=>{
  for(const dt of steps){
    const {pilot,hit}=crash({speed:0,rock:{x:-12,z:7,vz:-2}},dt)
    close(hit.speed,2)
    assert.ok(hit.side!==0&&pilot.slideZ<0)
    const high=lane({rock:{y:7}})
    for(let i=0;i<7/dt;i++)step(high.b,dt)
    assert.equal(high.b.events.length,0)
    assert.equal(high.pilot.y,0)
    assert.equal(high.pilot.lane,0)
    assert.ok(high.pilot.x>10)
  }
})

test('a pre-existing opening and a rotating facet change the first point of contact',()=>{
  const {b,stone}=lane()
  damageRock(stone,0,{x:-3,y:0,z:0},{x:1,y:0,z:0},.68,1.3)
  for(let n=0;n<200&&!b.events.length;n++)step(b,1/60)
  // The cut ends at -2.32, but the wider shoulders touch its lip first.
  // Intersect the stone sphere with the spherical end of the excavation.
  const center=3+1.3-.68
  const lip=-(3**2+center**2-1.3**2)/(2*center)
  close(b.events[0].point.x,lip,.004)
  close(Math.hypot(b.events[0].point.y,b.events[0].point.z),Math.sqrt(9-lip*lip),.004)
  const rock={stone:true,phase:2,spin:.071}
  const first=crash({rock},.1).hit
  for(const dt of steps){
    const {hit}=crash({rock},dt)
    assert.ok(hit.point.x>-2.95)
    close(hit.point.x,first.point.x,.06)
    close(hit.damage,first.damage,.8)
  }
})

test('pursuit and stand-off retain the ordered course into physical cover on every hull',()=>{
  for(const {key} of yard)for(const mode of ['track','holdRange']){
    const {b,pilot,stone,foe}=lane({key,place:20})
    // Give long-range ships a reason to clear the far side after mining.
    foe.x=pilot.spec.loadout[0].range+20
    assert.ok(command(b,mode,0))
    for(let n=0;n<240;n++){
      step(b,.1)
      assert.equal(pilot.y,0)
      assert.ok(!pilot.detour&&pilot.x<-stone.radius,key+' '+mode)
    }
    assert.equal(b.events.length,1,key+' '+mode)
    assert.equal(b.events[0].type,'collision')
    assert.ok(pilot.velocity<.3&&pilot.blockedBy===0)
    stone.hp=0
    for(let n=0;n<115;n++)step(b,.1)
    assert.ok(pilot.x>2&&pilot.blockedUntil<b.time)
  }
})

test('coaxial shots leave a real opening, limited by the beam of the vessel',()=>{
  for(const dt of steps)for(const key of ['shrike','manta','eclipse']){
    for(const bore of [.8,2.1,3.8]){
      const {b,pilot,stone}=lane({key,place:13,rock:{hp:30,radius:5}})
      stone.cuts=[stoneCut(stone,0,{x:-5,y:0,z:0},{x:1,y:0,z:0},10,bore,true)]
      const blocked=classes[key].radii[2]>bore
      for(let i=0;i<20/dt&&pilot.x<12&&!b.events.length;i++)step(b,dt)
      if(!blocked){
        assert.ok(pilot.x>=12,key+' fits')
        assert.equal(b.events.length,0)
        continue
      }
      const hit=b.events[0]
      assert.ok(hit&&hit.point.x<0&&pilot.x<-stone.radius,key+' catches the rim')
      const {point:p}=hit
      close(Math.hypot(p.y,p.z),bore,.004)
      close(Math.hypot(p.x,p.y,p.z),stone.radius,.004)
      assert.ok(pilot.velocity<.1&&Math.abs(pilot.turn)<.01)
    }
  }
})

test('Talos and Anvil clear an obstructed approach before resuming aimed fire',()=>{
  for(const index of [1,2])for(const dt of [.1,1/60]){
    const b=beginApproach(battleFor(campaign({cleared:index,auto:false}),index))
    const lead=b.units[1]
    b.rocks=[{id:0,x:lead.x-13,y:0,z:lead.z*.6,vx:0,vz:0,hp:8,stone:true,phase:.7,spin:.078,radius:3.3}]
    command(b,'track')
    command(b,'alert','red')
    let detour=false,cleared=false,fired=false
    for(let i=0;i<30/dt&&!b.done;i++){
      tick(b,dt)
      if(lead.detour)detour=true
      if(!lead.detour&&detour)cleared=true
      for(const event of b.events){
        if(event.source!==lead.id)continue
        assert.notEqual(event.type,'collision')
        if(cleared&&event.type==='shot'&&event.weapon===(index===1?'beam':'rail'))fired=true
      }
      b.events.length=0
    }
    assert.ok(fired,lead.key+' '+dt)
  }
})

test('a lethal rock contact reaches the actual battle debrief without a secondary weapon hit',()=>{
  const {b,pilot}=lane({place:5.3})
  pilot.hp=1
  tick(b,.1)
  assert.equal(b.done,'lost')
  assert.equal(pilot.hp,0)
  assert.ok(pilot.flashAt>pilot.deadAt&&b.finishAt>pilot.flashAt)
  const hit=b.events.find(e=>e.type==='collision')
  assert.ok(hit.destroyed&&hit.damage>0)
  assert.equal(b.events.filter(e=>e.type==='destroy').length,1)
})

test('a glancing rock hits the field at the true contact, even across a sector boundary',()=>{
  for(const [key,x,z,stone] of [
    ['shrike',4.42687,2.67086,false],['meridian',8.09458,5.52515,false],
    ['shrike',4.251495,2.555341,true],['meridian',7.917933,5.320955,true]
  ] as const){
    for(const offline of [null,0,1]){
      const {b,pilot}=lane({key,place:0,speed:2,rock:{x,z,stone,hp:6,phase:0,spin:stone?.03:0}})
      b.time=.25
      pilot.fromX=-2/60
      if(offline!==null)pilot.sectors[offline]=0
      const hp=pilot.hp
      collideRocks(b,1/60)
      const context=[key,stone,offline].join(' ')
      if(offline===0){
        assert.equal(b.events.length,0,context)
        assert.equal(pilot.hp,hp,context)
        assert.equal(pilot.velocity,2,context)
      }else{
        assert.equal(b.events.length,1,context)
        assert.equal(b.events[0].side,0,context)
        assert.ok(b.events[0].absorbed>0,context)
      }
    }
  }
})
