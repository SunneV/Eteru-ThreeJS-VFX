import test from 'node:test'
import assert from 'node:assert/strict'
import {Color,Group,PerspectiveCamera,Vector3} from 'three'
import {onRoll,sourceSeconds} from '../src/engine/retime.js'
import {combatConfig,pacePlan,planCombat,powers,variants} from '../src/combat/plan.js'
import {applyGroupWard} from '../src/combat/groupWard.js'
import {applyBarriers} from '../src/combat/defenses.js'
import {calculateDamage} from '../src/combat/damage.js'
import {createCast} from '../src/combat/cast.js'
import {createCombat} from '../src/combat/runtime.js'
import {buildCombatTracks} from '../src/ui/combatTracks.js'

const swords=Object.keys(variants.slash)
const close=(a,b,tol=1e-6)=>assert.ok(a.distanceTo(b)<tol,a.toArray()+' vs '+b.toArray())
const edge=({base,tip})=>base.clone().lerp(tip,.85)
const world=node=>node.getWorldPosition(new Vector3())
function scene(t,variant,extra={},watch=0){
  const c=combatConfig({type:'slash',variant,seed:11,count:3,enemies:1,distance:4,motion:'step',...extra})
  const plan=pacePlan(calculateDamage(applyBarriers(applyGroupWard(planCombat(c)))),c.skin)
  const cast=createCast(plan,new Group(),c.colors.map(v=>new Color(v)))
  t.after(()=>cast.dispose())
  const {hero,opponents}=cast,enemy=opponents[watch]
  const palm=hero.rig.group.getObjectByName('dummy_hand_R')
  const head=hero.rig.group.getObjectByName('dummy_head')
  function sample(time){
    cast.update(time)
    const hand=hero.point('hand_R'),tip=hero.point('weapon_tip'),base=hero.point('weapon_base')
    close(world(palm),hand)
    return {hand,tip,base,edge:edge({base,tip}),root:world(hero.rig.group),head:world(head),
      free:hero.point('hand_L'),torso:world(hero.torso),foe:world(enemy.torso),target:enemy.point('head'),
      shield:enemy.point('hand_R'),other:enemy.point('hand_L'),shieldTip:enemy.point('weapon_tip')}
  }
  return {plan,sample}
}

test('each mirrored cut keeps its vertical direction, thrust line, contact and baked trail',t=>{
  for(const power of Object.keys(powers))for(const variant of swords){
    const {plan,sample}=scene(t,variant,{power})
    for(const e of plan.events){
      const b=plan.beats[e.beat],hit=sample(e.contact)
      const cue=(e.contact-b.cutStart)/(b.cutEnd-b.cutStart)*(b.path.length-1)
      const baked=b.path[Math.round(cue)]
      close(hit.edge,e.end)
      close(hit.base,baked.base)
      close(hit.tip,baked.tip)
      assert.ok(Math.abs(hit.root.y)<1e-6)
      const velocity=hit.edge.clone().sub(sample(e.contact-1/120).edge).normalize()
      const label=power+' '+variant+' '+b.i
      if(b.clip==='sword_rising_cut')assert.ok(velocity.y>.75,label)
      if(b.clip==='sword_overhead_cleave')assert.ok(velocity.y<-.75,label)
      if(b.clip==='sword_horizontal_slash')assert.ok(Math.abs(velocity.dot(e.side))>.75,label)
      if(b.clip==='sword_thrust')assert.ok(velocity.dot(e.heading)>.96,label)
      assert.ok(b.stroke.direction.dot(velocity)>.985,label)
    }
  }
})

test('the wrist leads the blade and only a solid contact interrupts the follow-through',t=>{
  for(const variant of swords){
    const result:Record<string,{hero:number,enemy:number}>={}
    for(const defense of ['hit','guard','evade']){
      const {plan,sample}=scene(t,variant,{count:1,defenses:[defense]})
      const b=plan.beats[0],{contact:at,heading}=plan.events[0]
      const draw=sample(b.cutStart),mid=sample((b.cutStart+at)/2),hit=sample(at)
      const lead=key=>{
        const local=a=>a[key].clone().sub(a.root)
        return local(draw).distanceTo(local(mid))/local(draw).distanceTo(local(hit))
      }
      assert.ok(lead('hand')>lead('tip'),variant+' '+defense)
      const first=sample(at+1/60),late=sample(at+.144)
      if(defense==='evade')assert.ok(first.edge.distanceTo(hit.edge)>.09)
      else for(const key of ['hand','base','tip','head','target','foe'])close(hit[key],first[key])
      result[defense]={hero:late.root.sub(hit.root).dot(heading),enemy:late.foe.sub(hit.foe).dot(heading)}
    }
    const {hit,guard,evade}=result
    assert.ok(guard.hero<0&&hit.hero>0&&hit.hero<evade.hero,variant)
    assert.ok(hit.enemy>.55&&guard.enemy>.02&&guard.enemy<hit.enemy*.25&&Math.abs(evade.enemy)<.02,variant)
  }
})

test('60 and 120 Hz stay in sync across hit stops, combo joins, retiming and reverse seeks',t=>{
  for(const variant of swords){
    const {plan,sample}=scene(t,variant)
    const {duration,beats}=plan
    const {phases}=buildCombatTracks(plan)
    const phaseTiming=phases.slice(1).map(({start})=>[start,start*(.6+.4*start)])
    const frames=[]
    for(let i=0;i<duration*60;i++)frames.push(sample(i/60))
    let previous
    for(let i=0;i<duration*120;i++){
      const now=sample(i/120)
      assert.ok(now.torso.y>.06&&now.tip.y>=0&&now.hand.distanceTo(now.free)>.22,variant+' '+i)
      assert.ok(now.head.distanceTo(now.hand)>.34&&now.head.distanceTo(now.free)>.34,variant+' '+i)
      if(previous){
        close(now.tip,previous.tip,.49)
        close(now.head,previous.head,.21)
        close(now.target,previous.target,.26)
      }
      previous=now
      if(i%2===0)for(const key of Object.keys(now))close(now[key],frames[i/2][key])
    }
    for(const b of beats){
      for(const at of [b.start,b.ready,b.cutStart,b.cutEnd,b.end]){
        const before=sample(Math.max(0,at-1e-6)),after=sample(at+1e-6)
        for(const key of Object.keys(after))close(before[key],after[key],.00025)
      }
    }
    for(const rate of [.5,2])for(const e of plan.events.toReversed()){
      const clock={duration,rate,phaseTiming}
      const edited=onRoll(clock,e.contact/duration)*duration/rate
      const time=sourceSeconds(clock,edited)*rate
      close(sample(time).edge,e.end)
      sample(duration)
      close(sample(time).edge,e.end)
    }
  }
})

test('a fast defensive sequence never snaps to the next dodge or drops the shield between samples',t=>{
  for(const defense of ['guard','ward','shatter','evade']){
    const {plan,sample}=scene(t,'drive',{power:'quick',defenses:[defense]})
    for(const [i,e] of plan.events.entries()){
      const at=e.contact,next=plan.events[i+1],hit=sample(at)
      close(hit.edge,e.end)
      if(defense==='evade')assert.ok(hit.foe.distanceTo(e.end)>1.45)
      for(const knot of [at-.62,at,at+.58,next?(at+next.contact)*.5:at+.74]){
        if(knot<0)continue
        const a=sample(knot-1e-6),b=sample(knot+1e-6)
        for(const key of ['foe','target','shield','other'])close(a[key],b[key],.00025)
      }
    }
    let previous=sample(0)
    for(let j=1;j<plan.duration*120;j++){
      const now=sample(j/120)
      for(const key of ['foe','target','shield','other'])close(now[key],previous[key],.21)
      previous=now
    }
  }
})

test('a melee protector holds through the breach and lowers both hands continuously',t=>{
  const keys=['shield','other','target','shieldTip']
  for(const variant of swords)for(const defense of ['guard','hit']){
    const {plan,sample}=scene(t,variant,{power:'normal',defenses:[defense],protector:1,fortitude:1})
    const at=plan.groupWard.breach
    assert.equal(at,plan.events[0].contact)
    const before=sample(at-1e-6),after=sample(at+1e-6),held=sample(at+plan.beats[0].stroke.stop)
    for(const key of keys){
      close(before[key],after[key],.00025)
      close(after[key],held[key])
    }
    let prior=after
    for(let i=1;i<=(plan.duration-at)*120;i++){
      const pose=sample(at+i/120)
      const limit=i/120<.42?.065:.25
      for(const key of keys)close(prior[key],pose[key],limit)
      prior=pose
    }
    assert.ok(sample(at+.42).other.distanceTo(held.other)>.32)
  }
})

test('a protected ally regains movement and personal guard gradually after a quick breach',t=>{
  const config={seed:99,count:4,enemies:2,motion:'dash',power:'quick',protector:1,fortitude:1,
    defenses:['guard','ward'],aim:'cycle'}
  const keys=['shield','other','target','shieldTip']
  for(const behavior of ['scripted','random']){
    const {plan,sample}=scene(t,'drive',{...config,behavior},1)
    const at=plan.groupWard.breach,next=plan.events[1]
    assert.equal(next.target,1)
    const before=sample(at-1e-6),after=sample(at+1e-6)
    for(const key of keys)close(before[key],after[key],.00025)
    let prior=after
    for(let i=1;i<=(next.contact-at)*120;i++){
      const pose=sample(at+i/120)
      for(const key of keys)close(prior[key],pose[key],.08)
      prior=pose
    }
    if(behavior==='scripted'){
      const hit=sample(next.contact)
      assert.equal(next.defense,'ward')
      assert.ok(hit.other.distanceTo(after.other)>.32)
      close(hit.edge,next.end)
    }
  }
  const unbroken=scene(t,'drive',{...config,fortitude:5})
  assert.equal(unbroken.plan.groupWard.breach,Infinity)
  const raised=unbroken.sample(unbroken.plan.events[0].contact)
  const end=unbroken.sample(unbroken.plan.duration)
  assert.ok(raised.shield.y>1.2)
  assert.ok(Math.abs(end.shield.y-raised.shield.y)<1e-6)
})

test('the raised tip of a plunge stays framed in both views through the apex and the camera cut',()=>{
  const aspect=16/9,camera=new PerspectiveCamera(38,aspect)
  for(const power of Object.keys(powers)){
    const take=createCombat({type:'slash',variant:'plunge',power,count:3,enemies:1,seed:11,distance:4})
    try{
      for(const b of take.plan.beats)for(let t=b.ready;t<b.cutEnd;t+=1/60){
        take.cast.update(t)
        const tip=take.cast.hero.point('weapon_tip')
        for(const view of ['side','cinema']){
          take.framing.mode=view
          const shot=take.getCamera(t,aspect)
          camera.position.fromArray(shot.eye)
          camera.lookAt(...shot.aim as [number,number,number])
          camera.rotateZ(shot.roll*Math.PI/180)
          camera.fov=shot.fov
          camera.updateProjectionMatrix()
          camera.updateMatrixWorld(true)
          const {x,y,z}=tip.clone().project(camera)
          assert.ok(Math.max(Math.abs(x),Math.abs(y))<.96&&Math.abs(z)<1,power+' '+view+' at '+t)
        }
      }
    }finally{take.dispose()}
  }
})
