import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Line3,Vector3} from 'three'
import {attacks,combatConfig,planCombat,powers,variants} from '../src/combat/plan.js'
import {angelDivePoint,angelPose} from '../src/combat/angelMotion.js'
import {createCast} from '../src/combat/cast.js'
import {applyGroupWard} from '../src/combat/groupWard.js'
import {applyBarriers} from '../src/combat/defenses.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b)
const near=(a,b)=>close(a.distanceTo(b),0)
const vec=a=>new Vector3().fromArray(a)
function fixture(t,input={}){
  const plan=applyBarriers(applyGroupWard(planCombat({type:'special',...input})))
  const cast=createCast(plan,new Group())
  t.after(()=>cast.dispose())
  return {plan,cast,hero:cast.hero}
}

test('Angelic Strike defaults to a single ultimate duel and preserves seeded selection',()=>{
  const c=combatConfig({type:'special'})
  assert.ok(attacks.special)
  assert.equal(variants.special[c.variant],'Angelic Strike')
  assert.deepEqual([c.variant,c.power,c.camera,c.skin,c.enemies,c.count],['angelic','ultimate','cinema','light',1,1])
  assert.deepEqual(combatConfig({...c,variant:'constructor'}),c)
  const p=planCombat(c),b=p.beats[0],a=b.angel
  const times=[b.start,b.ready,a.lift,a.hover,b.release,a.contact,a.recover,b.end,p.duration]
  const expected=[0,.42,1.12,2.04,4.62,5.24,5.48,6.56,7.24]
  expected.forEach((time,i)=>close(times[i],time))
  const combo={type:'special',aim:'scatter',enemies:4,count:6,seed:55}
  const run=planCombat(combo)
  assert.deepEqual(planCombat({...combo,skin:'lunar',colors:['#ffffff']}),run)
  assert.notDeepEqual(planCombat({...combo,seed:56}).events.map(e=>e.seed),run.events.map(e=>e.seed))
  assert.deepEqual(run.events.map(e=>e.target),run.beats.map(b=>b.main))
})

test('the 24 m combat planners retain the seeded event stream with distance-aware timing',()=>{
  const baseline={
    slash:[893970344,6.261516752087323],wave:[2126091075,7.338710766929446],
    beam:[2126091075,2.9526754878432406],orb:[2126091075,3.329338045996143],
    volley:[2126091075,3.669184007005517],bow:[2126091075,2.7458502644650546],
    crossbow:[2126091075,2.536068590606403],lightning:[2126091075,2.4269211278453886],
    meteor:[1063490703,7.397220992760851]
  }
  for(const [type,[seed,duration]] of Object.entries(baseline)){
    const plan=planCombat({type,seed:731,distance:24})
    assert.equal(plan.events[0].seed,seed)
    assert.ok(plan.beats.every(b=>!b.angel))
    close(plan.duration,duration)
  }
})

test('all four powers launch, hang, accelerate, land and settle across absolute-time seeks',()=>{
  let height=0,duration=0
  for(const power of Object.keys(powers)){
    const plan=planCombat({type:'special',power,count:2},[-2,0,1.7])
    const [b]=plan.beats,a=b.angel
    assert.deepEqual(b.from,[-2,0,1.7])
    assert.ok(a.height>height&&plan.duration>duration)
    height=a.height
    duration=plan.duration
    for(const [i,beat] of plan.beats.entries()){
      const {angel,release,end}=beat,e=plan.events[i]
      const at=t=>angelPose(beat,t),flight=u=>at(release+u*e.flight).p[1]
      close(angel.contact,e.contact)
      close(e.launch,release)
      near(vec(at(beat.ready).p),vec(angel.takeoff))
      assert.ok(at(angel.lift).p[1]<0)
      near(vec(at(angel.hover).p),vec(angel.apex))
      near(vec(at(release).p),vec(angel.apex))
      assert.ok(flight(.5)-flight(1)>flight(0)-flight(.5))
      near(vec(at(end).p),vec(beat.stance))
      close(at(end).finish,1)
      for(const boundary of [beat.ready,angel.lift,angel.hover,release,e.contact,angel.recover,end]){
        const left=at(boundary-1e-6),right=at(boundary+1e-6)
        assert.ok(vec(left.p).distanceTo(vec(right.p))<.0001)
        assert.ok(Math.abs(left.pitch-right.pitch)+Math.abs(left.phase-right.phase)<.0001)
      }
    }
  }
})

test('wing sockets bank with the entire torso while the sword leads a descending dive',t=>{
  const {plan,cast,hero}=fixture(t,{seed:39,focus:2,aim:'focus',enemies:3})
  const b=plan.beats[0],e=plan.events[0]
  assert.equal(hero.rig.weapon,'katana')
  assert.equal(e.target,2)
  const sample=()=>{
    cast.update(e.launch+.57*e.flight)
    const {left,right,center,quaternion}=hero.backFrame()
    const forward=new Vector3(Math.sin(b.yaw),0,Math.cos(b.yaw))
    const up=new Vector3(0,1,0).applyQuaternion(quaternion)
    const normal=new Vector3(1,0,0).applyQuaternion(quaternion)
    assert.ok(up.y<-.4&&up.dot(forward)>.6)
    const head=hero.point('head'),gaze=hero.point('face').sub(head).normalize()
    assert.ok(head.y<center.y)
    assert.ok(gaze.dot(e.end.clone().sub(head).normalize())>.99)
    assert.ok(hero.point('weapon_tip').y<hero.point('head').y)
    assert.ok(left.clone().sub(right).normalize().dot(normal)>.999)
    const shoulder=point=>hero.torso.worldToLocal(point.clone())
    assert.ok(shoulder(left).x>0&&shoulder(right).x<0)
    for(const p of [left,right,center]){
      const local=shoulder(p)
      assert.ok(local.y>.75&&local.y<.84&&local.z<-.12)
      assert.ok(Math.abs(Math.hypot(local.x,local.z)-.175)<.004)
    }
    return [left.toArray(),right.toArray(),quaternion.toArray(),hero.point('weapon_tip').toArray()]
  }
  const first=sample()
  cast.update(e.contact)
  cast.update(0)
  assert.deepEqual(sample(),first)
})

test('all approach modes finish at the takeoff point before the wings lift the actor',()=>{
  for(const motion of ['step','dash','blink','teleport']){
    const [b]=planCombat({type:'special',motion}).beats
    const middle=angelPose(b,b.ready*.5)
    close(middle.visibility,motion==='step'||motion==='dash'?1:0)
    near(vec(angelPose(b,b.ready).p),vec(b.angel.takeoff))
    near(vec(angelPose(b,b.release).p),vec(b.angel.apex))
  }
})

test('the actual blade edge meets the animated torso, shield or vacated point and clears the floor',t=>{
  for(const defense of ['hit','guard','ward','shatter','evade','group']){
    const {plan,cast,hero}=fixture(t,{defenses:[defense],protector:defense==='group'?1:0})
    const [b]=plan.beats,[e]=plan.events,[opponent]=cast.opponents
    const sample=new Vector3()
    for(let i=0;i<=24;i++){
      const stamp=e.launch+(e.contact-e.launch)*i/24
      assert.equal(angelDivePoint(b,stamp,sample),sample)
      near(sample,vec(angelPose(b,stamp).p))
    }
    cast.update(e.launch)
    near(hero.point('weapon_tip'),e.origin)
    cast.update(e.contact)
    const edge=hero.point('weapon_base').lerp(hero.point('weapon_tip'),.85)
    near(edge,e.end)
    near(edge,cast.destination(opponent))
    near(edge,vec(b.target))
    const body=opponent.torso.localToWorld(new Vector3(0,.63,0))
    if(defense==='hit')near(edge,body)
    if(defense==='evade')assert.ok(e.slow>0&&edge.distanceTo(body)>1)
    if(defense==='group')close(edge.distanceTo(plan.groupWard.center),plan.groupWard.radius)
    for(let i=0;i<=30;i++){
      cast.update(e.contact+(b.end-e.contact)*i/30)
      assert.ok(hero.point('weapon_tip').y>0)
    }
    near(hero.rig.group.position,vec(b.stance))
  }
})

test('multi-target chains retain calibrated landings when played backwards',t=>{
  const {plan,cast,hero}=fixture(t,{count:4,enemies:4,defenses:['guard','ward','evade','hit']})
  for(const e of [...plan.events].reverse()){
    const b=plan.beats[e.beat]
    if(b.i)assert.deepEqual(b.from,plan.beats[b.i-1].stance)
    cast.update(e.contact)
    near(hero.point('weapon_base').lerp(hero.point('weapon_tip'),.85),e.end)
    cast.update(b.start)
    near(hero.rig.group.position,vec(b.from))
  }
})

test('both fighters keep the original studio dummies and the blade clears the head',t=>{
  const {plan,cast,hero}=fixture(t,{seed:733})
  for(const unit of [hero,...cast.opponents])assert.equal(unit.rig.group.getObjectByName('cel_dummy_root').visible,true)
  const [b]=plan.beats
  for(let i=0;i<=96;i++){
    cast.update(b.end*i/96)
    const head=hero.point('head')
    const edge=new Line3(hero.point('hand_R'),hero.point('weapon_tip'))
    assert.ok(edge.closestPointToPoint(head,true,new Vector3()).distanceTo(head)>.25)
  }
})
