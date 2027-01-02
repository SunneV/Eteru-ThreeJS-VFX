import type {RenderNode} from '../core/renderNode.js'
import * as T from 'three'
import {opponentPoses} from './opponentPose.js'
import {byBeat,byTarget} from './events.js'
import {angular} from './math.js'
import {intercept} from './groupWard.js'
import {createWeapon} from './archery.js'
import {cutSteps,edgeFraction,swordplay} from './swordMotion.js'
import {createAngelMotion} from './angelMotion.js'
import {createActor} from '../actors/index.js'
import {clipPeak} from '../actors/clips.js'
import {layCircle} from './phoenix.js'
import {alignAngelPath,approach,fromSky,isAngelic,isBlade,isRanged,offset,sat,smooth,yawTo} from './plan.js'

interface MotionKeys {
  from?:number[]
  yaw?:number
  aimAt?:number[]
  reverse?:boolean
}


const v=a=>new T.Vector3().fromArray(a)
const staffAxis=new T.Vector3(),aimAxis=new T.Vector3(),orientation=new T.Quaternion(),swing=new T.Quaternion()
const up=new T.Vector3(0,1,0)
export function actorAt(plan,t){
  return plan.beats.find(b=>t<b.end)??plan.beats.at(-1)
}

function makeUnit(parent,name,style,weapon){
  const baseMotion={clip:'idle_ready',at:[0,1]}
  const motion:typeof baseMotion & MotionKeys=baseMotion
  const rig=createActor({as:name,rig:{style,weapon,cloak:style==='mage',motions:[motion]}},{duration:1})
  const torso:RenderNode=rig.group.getObjectByName('dummy_torso')
  if(style==='archmage_dusk')torso.material.color.set('#8598bc')
  parent.add(rig.group)
  // Update just the socket's ancestor chain. Keep independently owned
  // positions for callers that retain a launch or contact pose.
  const point=(key,out=new T.Vector3())=>(rig.sockets[key]??rig.sockets.origin).getWorldPosition(out)
  const baseUnit={rig,point,pose,torso}
  const unit:typeof baseUnit & {backFrame?:()=>{left:T.Vector3,right:T.Vector3,center:T.Vector3,quaternion:T.Quaternion}}=baseUnit
  function pose(clip,u,pos,yaw,options:{aim?:number[],reverse?:boolean,adjust?:unknown,deferWorld?:boolean}={}){
    motion.clip=clip
    motion.from=pos
    motion.yaw=yaw
    motion.aimAt=options.aim
    motion.reverse=options.reverse
    rig.update(sat(u),1,undefined,options.adjust)
    rig.group.visible=true
    if(!options.deferWorld)rig.group.updateMatrixWorld(true)
  }
  return unit
}

// Positions are evaluated in world units. The seed affects approach and
// spacing before any VFX geometry is allocated.
export function createCast(plan,group,colors?,moves=byBeat(plan)){
  const c=plan.config,blade=isBlade(c.type),melee=c.type==='slash'
  const ranged=isRanged(c.type),sweep=c.variant==='sweep'
  const vertical=c.variant==='thunder'||c.variant==='cloud'||c.variant==='pillar'
  const meteor=fromSky(c),sky=meteor||vertical
  const special=isAngelic(c),sword=blade||special
  const hero=makeUnit(group,'Attacker',sword||ranged?'knight':'mage',ranged?'bow':sword?'katana':'crystal_staff')
  const angel=special?createAngelMotion(hero):null
  const aimWeapon=ranged?createWeapon(hero,c.type,colors):null
  const targets=byTarget(plan)
  const opponents=plan.enemies.map(enemy=>{
    const unit=makeUnit(group,'Opponent '+(enemy.i+1),'archmage_dusk',enemy.defense==='guard'?'shield':'none')
    const events=targets[enemy.i].sort((a,b)=>a.contact-b.contact)
    return {...unit,events,center:new T.Vector3(),enemy,front:new T.Vector3(),ward:new T.Vector3()}
  })
  const previous=new T.Vector3(),sweepAim=new T.Vector3(),handPosition=new T.Vector3()
  const poseEnemy=opponentPoses(plan,opponents,sky)
  const swingSword=melee?swordplay(plan,moves):null
  function destination(o){
    if(o.screen){
      const b=plan.beats[o.screen.beat]
      const from=melee||special?offset(o.enemy.home,b.yaw,-9):b.stance.slice()
      from[1]=1.25
      return intercept(plan,o.screen,from)
    }
    if(o.defense==='guard')return o.point('weapon_mid').addScaledVector(o.front,.035)
    if(o.defense==='ward')return o.ward.clone()
    if(o.defense==='evade')return v(o.enemy.home).addScaledVector(up,1.13)
    return o.torso.localToWorld(new T.Vector3(0,.63,0))
  }
  function strikeTime(b){return melee||special?moves[b.i][0].contact:b.release}
  function poseHero(t,b){
    if(angel)return angel(b,t)
    if(swingSword)return swingSword(hero,b,t,approach(b,t,c.motion))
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
    // Wound up like a spring, thrown after the spell and kicked back by it.
    const since=t-strike,coil=smooth(wind/.75)*(1-smooth((wind-.86)/.14)),thrown=smooth((wind-.86)/.14)*Math.exp(-Math.max(0,since)*9)
    const kick=since>0?smooth(since/.06)*Math.exp(-since*5.5)*b.power*(blade?.5:c.type==='beam'?.22:ranged?.3:1):0
    const lean=-.15*coil+.2*thrown-.17*kick
    const back=.17*coil+.3*kick
    p[0]-=back*Math.sin(heading);p[2]-=back*Math.cos(heading);p[1]-=.07*coil
    if(c.motion==='dash')p[1]-=.13*Math.sin(u*Math.PI)
    if(!blade)p[2]+=.08*prep*b.lane
    if(sweep)sweepAim.fromArray(aim)
    hero.pose(b.clip,phase,p,heading,{aim:!blade?aim:undefined,reverse:b.reverse,deferWorld:true})
    if(lean)hero.rig.group.rotateX(lean)
    if(ranged)aimWeapon(t,b,aim,wind,finish)
    else if(!blade){
      // Align the physical crystal center, including its lateral mount offset.
      const {hand_R:hand,staff_orb:orb,weapon_hilt:hilt}=hero.rig.sockets
      hand.getWorldQuaternion(orientation).invert()
      aimAxis.fromArray(aim).sub(hand.getWorldPosition(handPosition)).normalize()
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
      const contact=hero.point('weapon_base').lerp(hero.point('weapon_tip'),edgeFraction)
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
      if(vertical){
        e.origin.copy(e.end)
        e.origin.y=Math.max(e.end.y+3.4,c.variant==='pillar'?8.1:7.55)
        if(c.variant!=='pillar'){e.origin.x+=e.roll;e.origin.z+=e.curve}
      }
      if(c.variant==='chain'&&e.index)e.origin.copy(moves[b.i][e.index-1].end)
      if(meteor){
        e.landing=e.groupWard?e.end.clone():v(e.center)
        if(e.pace)layCircle(e,c.seed,b.stance,b.yaw)
        else{
          e.origin.copy(e.landing)
          if(c.variant==='comet')e.origin.x-=19
          e.origin.y+=54
          e.origin.z+=b.lane*(c.variant==='comet'?10:2)
        }
      }
      if(melee)e.origin.copy(e.end)
      e.heading=e.end.clone().sub(e.origin)
      if(e.heading.lengthSq()<1e-8)e.heading.set(Math.sin(b.yaw),0,Math.cos(b.yaw))
      e.heading.normalize()
      e.side=new T.Vector3().crossVectors(e.heading,up).normalize()
    }
  }
  function capture(b,t){
    poseHero(t,b)
    return {base:hero.point('weapon_base'),tip:hero.point('weapon_tip')}
  }
  if(blade)for(const b of plan.beats){
    const at=strikeTime(b),wind=at-b.ready
    if(!melee){
      b.cutStart=at-wind*.31
      b.cutEnd=at+.115
    }
    const n=melee?cutSteps:36
    b.path=Array.from({length:n+1},(_,j)=>capture(b,b.cutStart+(b.cutEnd-b.cutStart)*j/n))
    const edge=({base,tip})=>base.clone().lerp(tip,edgeFraction)
    const k=b.stroke?.index
    const delta=melee?edge(b.path[k]).sub(edge(b.path[k-1])):b.path[20].tip.clone().sub(b.path[14].tip)
    if(melee)b.stroke.direction=delta.normalize()
    const heading=moves[b.i][0].side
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
    hero.rig.dispose()
    for(const {rig} of opponents)rig.dispose()
  }
  return {hero,opponents,update,poseHero,dispose,destination,sweepAim}
}
