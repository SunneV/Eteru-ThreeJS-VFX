import * as T from 'three'
import {moveEnemy} from './behavior.js'
import {guardWindows,swordGuard} from './swordDefense.js'
import {byBeat} from './events.js'
import {angular} from './math.js'
import {fromSky,isAngelic,offset,sat,smooth,yawTo} from './plan.js'

// Sort once by contact during construction. Each beat keeps that same order,
// including overtaking missiles and overlapping beam holds.
export function opponentPoses(plan,opponents,sky){
  const c=plan.config,melee=c.type==='slash',special=isAngelic(c),meteor=fromSky(c)
  const impactDistance={recoil:.19,push:1.04,launch:.63}[c.impact]
  // A strong spell carries its victim along. They need longer to come back,
  // and only go as far as there is time before the next blow.
  const carried={quick:1,normal:1.2,heavy:1.7,ultimate:2.4}[c.power]
  const actions=opponents.map(o=>byBeat(plan,o.events))
  const windows=melee?opponents.map(o=>guardWindows(o.events)):null
  const defend=melee?swordGuard():null
  const field=plan.groupWard
  const breaker=melee&&Number.isFinite(field?.breach)&&plan.events.find(e=>e.groupWard?.breaks)
  const pivot=new T.Vector3(),prior=new T.Vector3()
  const localPose={deferWorld:true}
  const aimAngle=(enemy,beat)=>melee||special?beat.yaw+Math.PI:yawTo(enemy.home,beat.stance)
  return function poseEnemy(o,t,b){
    const {enemy,events}=o
    const timeline=actions[enemy.i]
    const stance=windows?.[enemy.i].find(w=>t<w.end)
    let action=timeline[stance?.beat??b.i]
    if(!melee&&b.i&&(!action.length||action[0].contact>t+.62)){
      const prior=timeline[b.i-1]
      if(prior.length&&prior.at(-1).contact+prior.at(-1).hold+.74>t)action=prior
    }
    const first=action[0],last=action.at(-1)
    let incoming=last
    for(const event of action){
      if(event.contact+event.hold>=t-1e-8){incoming=event;break}
    }
    const covered=field&&t<=field.breach
    // Keep the formation braced through the blade's stop. One release curve
    // transfers the caster's guard and every ally's movement back together.
    const wardRelease=breaker?smooth((t-field.breach-plan.beats[breaker.beat].stroke.stop)/.35):covered?0:1
    o.covered=Boolean(covered)
    o.screen=incoming?.groupWard?incoming:null
    o.defense=incoming?.defense??enemy.defense
    const heading=aimAngle(enemy,b)
    const yaw=b.i?angular(aimAngle(enemy,plan.beats[b.i-1]),heading,smooth((t-b.start)/(b.ready-b.start))):heading
    const time=stance?stance.local(t):first?t-first.contact:-10
    const since=stance?time:last?t-last.contact-last.hold:-10
    let after
    for(let i=events.length-1;i>=0;i--){
      const event=events[i]
      if(event.contact+event.hold<=t){after=event;break}
    }
    const age=after?t-after.contact-after.hold:-1
    const next=after?events.find(e=>e.contact>after.contact+after.hold+1e-6):null
    const stay=after?Math.min(1.5,Math.max(.83,(next?next.contact-.64:1e9)-after.contact-after.hold)):.83
    const thrown=1+(carried-1)*(stay-.83)/.67
    const impact=after?plan.beats[after.beat]:b
    // Adjacent swings can overlap the breathing room of a previous
    // target. Fade both windows continuously across the change of focus.
    const drift=melee?events.reduce((d,e)=>{
      const x=t-e.contact
      return d*(1-smooth((x+.56)/.44)*(1-smooth((x-.18)/.56)))
    },1):1-smooth((time+.56)/.44)*(1-smooth((since-.18)/.56))
    let pos=offset(enemy.home,yaw,.24*Math.sin(t*2.35+enemy.phase)*drift,.32*Math.sin(t*1.7+enemy.phase)*drift)
    moveEnemy(o,t,b,pos,drift,yaw,wardRelease)
    let tumble=0,bent=0,roll=0,dodge=0
    let clip='idle_ready',u=(t*.51+enemy.phase)%1
    const bracing=!covered&&!o.screen&&first&&time>-.62&&since<.58
    o.defending=bracing&&o.defense==='ward'
    o.evading=bracing&&o.defense==='evade'
    o.guardWeight=bracing?wardRelease*smooth((time+.62)/.28)*(1-smooth((since-.08)/.38)):0
    if(!melee&&bracing&&(o.defense==='guard'||o.defense==='ward')){
      clip='guard_raise'
      u=.37*smooth((time+.62)/.33)+.63*smooth((since-.1)/.48)
    }
    if(!melee&&covered&&enemy.i===field.caster){
      clip='guard_raise'
      u=.37*smooth(t/.32)
    }
    if(o.evading){
      const f=smooth((time+.34)/.31)*(1-smooth((since-.15)/.41))
      // Jump clear of the slash plane or step sideways out of the missile path.
      pos=offset(pos,yaw,melee?-.88*f:-.2*f,(enemy.brain?.evadeSide??(enemy.i%2?1:-1))*1.62*f)
      pos[1]=.29*Math.sin(Math.PI*f)
      if(melee)dodge=f
      else{
        clip='beam_duck_evade'
        u=.43*smooth((time+.38)/.36)+.57*smooth((since-.06)/.51)
      }
    }
    if(!o.evading&&meteor&&after?.defense==='hit'&&age>=0&&after.beat===b.i){
      // Knock victims radially away from the single excavation. Their
      // stagger ends on solid ground, with the arc evaluated at absolute time.
      const force=c.force/100*impact.power
      const x=enemy.home[0]-after.center[0],z=enemy.home[2]-after.center[2]
      const angle=Math.atan2(x,z)+.11*Math.sin(enemy.phase)
      const reach=({cataclysm:4.45,phoenix:4.9}[c.variant]??3.06)+.62*force
      const distance=Math.max(1.05,reach-Math.hypot(x,z))
      const flight=.82+Math.min(.36,force*.17)+.045*Math.sin(enemy.phase)
      const q=sat(age/flight),bounce=sat((age-flight)/.31)
      const spread=(1-(1-q)**1.62)*.93+.07*smooth(bounce)
      const lift=c.impact==='launch'?1.64:c.impact==='push'?.91:.58
      pos=offset(pos,angle,distance*spread)
      pos[1]=(1.03+lift*force*.53)*4*q*(1-q)+.24*4*bounce*(1-bounce)
      tumble=(enemy.i%2?1:-1)*Math.PI*2*smooth(q)
      clip='stagger_knockback';u=sat(age/(flight+.42))
    }else if(melee&&after&&!after.groupWard&&after.defense!=='evade'&&age<stay){
      // A blade catches the target, briefly pins it and rolls the shoulders
      // along the cutting plane. A shield absorbs the blow without a launch.
      const {stop,direction}=impact.stroke
      const hit=after.defense==='hit',side=direction?.dot(after.side)??0
      const force=c.force/100*impact.power
      const span=Math.min(stay,next?next.contact-after.contact-.1:stay)-stop
      const d=Math.max(0,age-stop),release=1-smooth((d/span-.38)/.62)
      const push=release*(1-Math.exp(-19*d))**2
      const weight=hit?force:Math.min(.3,.11*force)
      pos=offset(pos,impact.yaw,push*weight*(hit?impactDistance*thrown:.93),-side*weight*push*.29)
      if(hit&&c.impact==='launch'){
        const q=sat(d/Math.min(.68,span))
        pos[1]+=force*1.24*4*q*(1-q)
      }
      const snap=smooth(d/.079)*Math.exp(-3.8*d)*release
      const lift=direction?.y??0
      if(hit&&c.impact==='push')pos[1]+=Math.max(0,lift)*.23*snap
      bent=-Math.min(.84,hit?(.53+.14*lift)*force:.2*force)*snap*Math.cos(8*d)
      roll=-side*snap*Math.min(.65,hit?.44*force:.15*force)
      if(clip==='idle_ready')u=((t-Math.min(age,stop)*release)*.51+enemy.phase)%1
    }else if(!o.evading&&!melee&&!after?.groupWard&&age>=0&&age<stay&&after.defense!=='evade'){
      const hit=after.defense==='hit',response=hit?c.force/100*impact.power:.095
      const final=timeline[after.beat].at(-1).contact<=after.contact
      const strength=final?response:response*.16
      // The blow is held for three frames, then the body goes at once.
      const recovery=(1-smooth((age-stay*.43)/(stay*.56)))*(1-Math.exp(-Math.max(0,age-.045)*15))
      const dir=meteor||after.secondary?yawTo(after.center,enemy.home):yawTo(impact.stance,enemy.home)
      pos=offset(pos,dir,strength*recovery*impactDistance*(hit?thrown:1))
      if(c.impact==='launch'&&hit)pos[1]+=strength*1.24*4*sat(age/.68)*(1-sat(age/.68))
      if(hit){
        clip='stagger_knockback';u=sat(age/(stay*.96))
        // Bent back over the blow, and once past the middle on the way up.
        bent=-Math.min(.62,.5*strength)*Math.exp(-Math.max(0,age-.045)*4.2)*(1-Math.exp(-age*22))*Math.cos(age*7.5)
      }
    }
    if(melee)defend(o,u,pos,yaw,dodge,field?.caster===enemy.i?smooth(t/.32)*(1-wardRelease):0)
    else o.pose(clip,u,pos,yaw,localPose)
    o.rig.group.position.fromArray(pos)
    if(bent)o.rig.group.rotateX(bent)
    if(roll)o.rig.group.rotateZ(roll)
    if(tumble){
      pivot.set(0,1.08,0)
      prior.copy(pivot).applyQuaternion(o.rig.group.quaternion)
      o.rig.group.rotateZ(tumble)
      o.rig.group.position.add(prior.sub(pivot.applyQuaternion(o.rig.group.quaternion)))
    }
    o.rig.group.updateMatrixWorld(true)
    o.center.copy(o.rig.group.position)
    o.center.y+=1.13
    o.front.set(Math.sin(yaw),0,Math.cos(yaw))
    o.ward.copy(o.center).addScaledVector(o.front,.85)
    if(c.type==='volley'||sky){
      o.front.y=sky?4:c.variant==='rain'?2.85:.33
      o.front.normalize()
      o.ward.copy(o.center).addScaledVector(o.front,.92)
    }
  }
}
