import * as T from 'three'
import {moveEnemy} from './behavior.js'
import {intercept} from './groupWard.js'
import {createWeapon} from './archery.js'
import {createAngelMotion} from './angelMotion.js'
import {createActor} from '../actors/index.js'
import {clipPeak} from '../actors/clips.js'
import {alignAngelPath,approach,isBlade,isRanged,offset,sat,smooth,yawTo} from './plan.js'

const v=a=>new T.Vector3().fromArray(a)
const staffAxis=new T.Vector3(),aimAxis=new T.Vector3(),orientation=new T.Quaternion(),swing=new T.Quaternion()
const angular=(a,b,u)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*u
export function actorAt(plan,t){
  return plan.beats.find(b=>t<b.end)??plan.beats.at(-1)
}

function makeUnit(parent,name,style,weapon){
  const motion={clip:'idle_ready',at:[0,1]}
  const rig=createActor({as:name,rig:{style,weapon,cloak:style==='mage',motions:[motion]}},{duration:1})
  const torso=rig.group.getObjectByName('dummy_torso')
  if(style==='archmage_dusk')torso.material.color.set('#8598bc')
  parent.add(rig.group)
  const point=key=>v(rig.getSocket(key))
  const unit={rig,point,pose,torso}
  function pose(clip,u,pos,yaw,options={}){
    motion.clip=clip
    motion.from=pos
    motion.yaw=yaw
    motion.aimAt=options.aim
    motion.reverse=options.reverse
    rig.update(sat(u),1)
    rig.group.visible=true
    rig.group.updateMatrixWorld(true)
  }
  return unit
}

// Positions are evaluated in world units. The seed affects approach and
// spacing before any VFX geometry is allocated.
export function createCast(plan,group,colors){
  const c=plan.config,blade=isBlade(c.type),melee=c.type==='slash'
  const ranged=isRanged(c.type),sweep=c.variant==='sweep'
  const meteor=c.type==='meteor',sky=meteor||['thunder','cloud','pillar'].includes(c.variant)
  const special=c.type==='special',sword=blade||special
  const hero=makeUnit(group,'Attacker',sword||ranged?'knight':'mage',ranged?'bow':sword?'katana':'crystal_staff')
  const angel=special?createAngelMotion(hero):null
  const aimWeapon=ranged?createWeapon(hero,c.type,colors):null
  const opponents=plan.enemies.map(enemy=>{
    const unit=makeUnit(group,'Opponent '+(enemy.i+1),'archmage_dusk',enemy.defense==='guard'?'shield':'none')
    const events=plan.events.filter(e=>e.target===enemy.i).sort((a,b)=>a.contact-b.contact)
    return {...unit,events,center:new T.Vector3(),enemy,front:new T.Vector3(),ward:new T.Vector3()}
  })
  const moves=plan.beats.map(b=>plan.events.filter(e=>e.beat===b.i))
  const previous=new T.Vector3(),sweepAim=new T.Vector3()
  function poseEnemy(o,t,b){
    const {enemy,events}=o
    let action=events.filter(e=>e.beat===b.i)
    if(b.i&&(!action.length||action[0].contact>t+.62)){
      const prior=events.filter(e=>e.beat===b.i-1)
      if(prior.length&&prior.at(-1).contact+prior.at(-1).hold+.74>t)action=prior
    }
    const first=action[0],last=action.at(-1)
    const incoming=action.find(e=>e.contact+e.hold>=t-1e-8)??last
    const covered=plan.groupWard&&t<=plan.groupWard.breach
    o.covered=Boolean(covered)
    o.screen=incoming?.groupWard?incoming:null
    o.defense=incoming?.defense??enemy.defense
    const aimAngle=beat=>melee||special?beat.yaw+Math.PI:yawTo(enemy.home,beat.stance)
    const heading=aimAngle(b)
    const yaw=b.i?angular(aimAngle(plan.beats[b.i-1]),heading,smooth((t-b.start)/(b.ready-b.start))):heading
    const time=first?t-first.contact:-10
    const since=last?t-last.contact-last.hold:-10
    const after=events.findLast(e=>e.contact+e.hold<=t)
    const age=after?t-after.contact-after.hold:-1
    const impact=after?plan.beats[after.beat]:b
    const drift=1-smooth((time+.56)/.44)*(1-smooth((since-.18)/.56))
    let pos=offset(enemy.home,yaw,.24*Math.sin(t*2.35+enemy.phase)*drift,.32*Math.sin(t*1.7+enemy.phase)*drift)
    moveEnemy(o,t,b,pos,drift,yaw)
    let tumble=0
    let clip='idle_ready',u=(t*.51+enemy.phase)%1
    const bracing=!covered&&!o.screen&&first&&time>-.62&&since<.58
    o.defending=bracing&&o.defense==='ward'
    o.evading=bracing&&o.defense==='evade'
    o.guardWeight=bracing?smooth((time+.62)/.28)*(1-smooth((since-.08)/.38)):0
    if(bracing&&(o.defense==='guard'||o.defense==='ward')){
      clip='guard_raise'
      u=.37*smooth((time+.62)/.33)+.63*smooth((since-.1)/.48)
    }
    if(covered&&enemy.i===plan.groupWard.caster){
      clip='guard_raise'
      u=.37*smooth(t/.32)
    }
    if(o.evading){
      const f=smooth((time+.34)/.31)*(1-smooth((since-.15)/.41))
      // Jump clear of the slash plane or step sideways out of the missile path.
      pos=offset(pos,yaw,melee?-.88*f:-.2*f,(enemy.brain?.evadeSide??(enemy.i%2?1:-1))*1.62*f)
      pos[1]=.29*Math.sin(Math.PI*f)
      clip='beam_duck_evade'
      u=.43*smooth((time+.38)/.36)+.57*smooth((since-.06)/.51)
    }else if(meteor&&after?.defense==='hit'&&age>=0&&after.beat===b.i){
      // Knock victims radially away from the single excavation. Their
      // stagger ends on solid ground, with the arc evaluated at absolute time.
      const force=c.force/100*impact.power
      const x=enemy.home[0]-after.center[0],z=enemy.home[2]-after.center[2]
      const angle=Math.atan2(x,z)+.11*Math.sin(enemy.phase)
      const reach=(c.variant==='cataclysm'?4.45:3.06)+.62*force
      const distance=Math.max(1.05,reach-Math.hypot(x,z))
      const flight=.82+Math.min(.36,force*.17)+.045*Math.sin(enemy.phase)
      const q=sat(age/flight),bounce=sat((age-flight)/.31)
      const spread=(1-(1-q)**1.62)*.93+.07*smooth(bounce)
      const lift=c.impact==='launch'?1.64:c.impact==='push'?.91:.58
      pos=offset(pos,angle,distance*spread)
      pos[1]=(1.03+lift*force*.53)*4*q*(1-q)+.24*4*bounce*(1-bounce)
      tumble=(enemy.i%2?1:-1)*Math.PI*2*smooth(q)
      clip='stagger_knockback';u=sat(age/(flight+.42))
    }else if(!after?.groupWard&&age>=0&&age<.83&&after.defense!=='evade'){
      const hit=after.defense==='hit',response=hit?c.force/100*impact.power:.095
      const final=!events.some(e=>e.beat===after.beat&&e.contact>after.contact)
      const strength=final?response:response*.16
      const recovery=(1-smooth((age-.33)/.5))*smooth(age/.19)
      const dir=meteor||after.secondary?yawTo(after.center,enemy.home):melee?impact.yaw:yawTo(impact.stance,enemy.home)
      pos=offset(pos,dir,strength*recovery*({recoil:.19,push:1.04,launch:.63}[c.impact]))
      if(c.impact==='launch'&&hit)pos[1]+=strength*1.24*4*sat(age/.68)*(1-sat(age/.68))
      if(hit){clip='stagger_knockback';u=sat(age/.8)}
    }
    o.pose(clip,u,pos,yaw)
    o.rig.group.position.copy(v(pos))
    if(tumble){
      const pivot=v([0,1.08,0]),prior=pivot.clone().applyQuaternion(o.rig.group.quaternion)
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
  function destination(o){
    if(o.screen){
      const b=plan.beats[o.screen.beat]
      const from=melee||special?offset(o.enemy.home,b.yaw,-9):b.stance.slice()
      from[1]=1.25
      return intercept(plan,o.screen,from)
    }
    if(o.defense==='guard')return o.point('weapon_mid').addScaledVector(o.front,.035)
    if(o.defense==='ward')return o.ward.clone()
    if(o.defense==='evade')return v(o.enemy.home).add(new T.Vector3(0,1.13,0))
    return o.torso.localToWorld(new T.Vector3(0,.63,0))
  }
  function strikeTime(b){return melee||special?moves[b.i][0].contact:b.release}
  function poseHero(t,b){
    if(angel)return angel(b,t)
    const strike=strikeTime(b),peak=clipPeak(b.clip)
    const {p,u,visibility}=approach(b,t,c.motion)
    const prior=b.i?plan.beats[b.i-1].yaw:b.yaw
    const heading=angular(prior,b.yaw,smooth(u))
    const wind=sat((t-b.ready)/(strike-b.ready))
    let aim=b.target
    if(b.aims?.length>1){
      let j=0
      while(j+1<b.aims.length&&t>=moves[b.i][j+1].launch)j++
      aim=b.aims[j]
      if(j+1<b.aims.length){
        const dt=moves[b.i][j+1].launch-moves[b.i][j].launch
        const lead=sweep?.34:0
        const k=smooth((t-moves[b.i][j].launch-lead)/Math.max(.001,dt-lead))
        aim=aim.map((x,i)=>x+(b.aims[j+1][i]-x)*k)
      }
    }
    const hold=sweep?moves[b.i].at(-1).contact+.32-b.release:c.type==='lightning'?.38:c.type==='beam'?moves[b.i][0].hold+moves[b.i][0].contact-b.release:(c.type==='volley'||ranged)?moves[b.i].at(-1).launch-b.release:0
    const finish=sat((t-strike-hold)/Math.max(.15,Math.min(blade?.41:.48,b.end-strike-hold)))
    const phase=t<=strike?peak*wind:peak+(1-peak)*finish
    const prep=Math.sin(wind*Math.PI)
    p[0]+=(Math.sin(heading)*(-.22*prep+(u<1?0:.14*Math.sin(Math.PI*finish))))*b.power
    p[1]+=.04*Math.sin(7*t)+.06*prep
    if(c.variant==='plunge'){
      const jump=Math.sin(Math.PI*wind**1.53)
      p[1]+=jump*1.94*b.power
      p[0]-=jump*.83*Math.sin(heading)
      p[2]-=jump*.83*Math.cos(heading)
    }
    if(c.variant==='drive'||c.variant==='rise'){
      const crouch=Math.sin(Math.PI*wind)
      p[1]-=.22*crouch
      p[0]-=crouch*(c.variant==='drive'?.92:.27)*Math.sin(heading)
    }
    if(c.motion==='dash')p[1]-=.13*Math.sin(u*Math.PI)
    if(!blade)p[2]+=.08*prep*b.lane
    if(sweep)sweepAim.fromArray(aim)
    hero.pose(b.clip,phase,p,heading,{aim:!blade?aim:undefined,reverse:b.reverse})
    if(ranged)aimWeapon(t,b,aim,wind,finish)
    else if(!blade){
      // Align the physical crystal center, including its lateral mount offset.
      const {hand_R:hand,staff_orb:orb,weapon_hilt:hilt}=hero.rig.sockets
      hand.getWorldQuaternion(orientation).invert()
      aimAxis.fromArray(aim).sub(hero.point('hand_R')).normalize()
      // Wind around the leading shoulder, lift, and line up before release.
      // Keep the entire channel of a beam aimed at its interception point.
      const sweep=Math.sin(Math.PI*wind)*.7*b.lane
      const lift=(.32+.54*prep)*(1-smooth((wind-.67)/.33))+.31*finish
      aimAxis.x+=Math.cos(heading)*sweep*.64
      aimAxis.z-=Math.sin(heading)*sweep*.64
      aimAxis.y+=lift
      aimAxis.normalize().applyQuaternion(orientation)
      staffAxis.copy(orb.position).normalize().applyQuaternion(hilt.quaternion)
      hilt.quaternion.premultiply(swing.setFromUnitVectors(staffAxis,aimAxis))
    }
    // Teleports cut the full-size rig. Shrinking it here would also move
    // the weapon sockets and the surface from which the flakes are sampled.
    hero.rig.group.visible=visibility>0
    hero.rig.group.updateMatrixWorld(true)
    return {p,u,visibility,phase,wind,finish}
  }

  for(const b of plan.beats){
    if(b.i)b.from=plan.beats[b.i-1].stance.slice()
    const o=opponents[b.main]
    // A wide group ward can enclose the starting point at short range.
    // Step clear before release so the shot reaches the near face from outside.
    if(!melee&&!special&&!sky&&moves[b.i][0].groupWard){
      const {center,radius}=plan.groupWard
      const near=center.x-radius-2
      if(b.stance[0]>near){
        b.stance[0]=near
        b.yaw=yawTo(b.stance,o.enemy.home)
      }
    }
    poseEnemy(o,moves[b.i][0].contact,b)
    b.target=destination(o).toArray()
    if(c.type==='volley'||sky)b.target=offset(b.stance,b.yaw,.9).map((x,i)=>i===1?4.1:x)
    if(ranged)b.launches=moves[b.i].map(e=>e.launch)
    if(ranged||sweep)b.aims=moves[b.i].map(e=>{
      const target=opponents[e.target]
      poseEnemy(target,e.contact,b)
      return destination(target).toArray()
    })
    if(melee||special){
      if(special)b.angel.impactY=0
      poseHero(strikeTime(b),b)
      const contact=hero.point('weapon_base').lerp(hero.point('weapon_tip'),.85)
      previous.fromArray(b.target).sub(contact)
      b.stance=b.stance.map((x,k)=>x+previous.getComponent(k))
      if(special){
        b.angel.impactY=b.stance[1]
        b.stance[1]=0
        alignAngelPath(b)
      }
    }
    poseHero(b.release,b)
    b.source=hero.point(sword||ranged?'weapon_tip':'staff_orb')
    for(const e of moves[b.i]){
      const target=opponents[e.target]
      poseEnemy(target,e.contact,b)
      e.end=destination(target)
      if(e.barrier?.breaks)e.barrier.normal=target.front.clone()
      e.origin=b.source.clone()
      if((ranged||sweep)&&e.index>0){
        poseHero(e.launch,b)
        e.origin=hero.point(ranged?'weapon_tip':'staff_orb')
      }
      if(c.type==='volley'){
        const columns=Math.min(8,c.shots)
        const n=Math.min(columns,c.shots-Math.floor(e.index/columns)*columns)
        const j=e.index%columns-(n-1)*.5
        const height=3.12+Math.floor(e.index/columns)*.77+.34*Math.cos(j*.88)+.34*e.curve
        e.origin.fromArray(offset(b.stance,b.yaw,-.45-.18*Math.abs(j),j*.83+e.roll))
        e.origin.y=height
        if(c.variant==='rain'){
          e.origin.copy(e.end).addScaledVector(v(b.stance).sub(e.end).setY(0).normalize(),1.1+Math.abs(e.curve))
          e.origin.y=5.1+1.23*Math.abs(e.roll)+e.index%3*.38
          e.origin.z+=.34*j
        }else if(c.variant==='fan'){
          e.origin.fromArray(offset(b.stance,b.yaw,-.67+j*j*.085,j*1.12))
          e.origin.y=2.06+Math.abs(j)*.41+.34*Math.floor(e.index/columns)
        }
      }
      if(e.secondary)e.origin.copy(moves[b.i][0].end)
      if(['thunder','cloud','pillar'].includes(c.variant)){
        e.origin.copy(e.end)
        e.origin.y=Math.max(e.end.y+3.4,c.variant==='pillar'?8.1:7.55)
        if(c.variant!=='pillar')e.origin.add(new T.Vector3(e.roll,0,e.curve))
      }
      if(c.variant==='chain'&&e.index)e.origin.copy(moves[b.i][e.index-1].end)
      if(meteor){
        e.landing=e.groupWard?e.end.clone():v(e.center)
        e.origin.copy(e.landing).add(new T.Vector3(c.variant==='comet'?-19:0,54,b.lane*(c.variant==='comet'?10:2)))
      }
      if(melee)e.origin.copy(e.end)
      e.heading=e.end.clone().sub(e.origin)
      if(e.heading.lengthSq()<1e-8)e.heading.set(Math.sin(b.yaw),0,Math.cos(b.yaw))
      e.heading.normalize()
      e.side=new T.Vector3().crossVectors(e.heading,new T.Vector3(0,1,0)).normalize()
    }
  }
  function capture(b,t){
    poseHero(t,b)
    return {base:hero.point('weapon_base'),tip:hero.point('weapon_tip')}
  }
  if(blade)for(const b of plan.beats){
    const at=strikeTime(b),wind=at-b.ready
    b.cutStart=at-wind*.31
    b.cutEnd=at+.115
    b.path=Array.from({length:37},(_,j)=>capture(b,b.cutStart+(b.cutEnd-b.cutStart)*j/36))
    const a=b.path[14].tip,delta=b.path[20].tip.clone().sub(a)
    const heading=plan.events.find(e=>e.beat===b.i).side
    b.tilt=Math.atan2(delta.y,delta.dot(heading))
  }
  function poseAt(t,b){
    for(const o of opponents)poseEnemy(o,t,b)
    return poseHero(t,b)
  }
  // Bake each exit once. A seek into a combo must produce the same pose
  // as playing through the previous beat at any refresh rate.
  const joins=plan.beats.map((b,i)=>{
    if(!i)return null
    poseAt(b.start,plan.beats[i-1])
    const poses=[hero,...opponents].map(unit=>unit.rig.captureRecovery())
    poseAt(b.start,b)
    for(const pose of poses)pose.bind()
    return poses
  })
  function update(t){
    const b=actorAt(plan,t)
    const phase=poseAt(t,b)
    if(b.i&&t<b.ready&&phase.visibility>.02){
      const weight=1-smooth(phase.u)
      for(const pose of joins[b.i])pose.apply(weight)
      for(const o of opponents){
        previous.subVectors(o.rig.group.position,o.center)
        previous.y+=1.13
        o.center.add(previous)
        o.ward.add(previous)
      }
    }
    return {b,...phase}
  }
  function dispose(){
    for(const {rig} of [hero,...opponents]){rig.group.removeFromParent();rig.dispose()}
  }
  return {hero,opponents,update,poseHero,dispose,destination,sweepAim}
}
