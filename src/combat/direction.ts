import * as T from 'three'
import {meteorPoint,meteorRadius} from './meteor.js'
import {missilePoint} from './flight.js'
import {BIRD} from '../core/formKit/birdPath.js'
import {birdPoint,birdSeconds} from './phoenix.js'
import {strikeOf} from './strike/slots.js'
import {sat,smooth,mix} from './plan.js'

// Synchronous projections consume the coordinates before returning a fresh
// camera snapshot. The scratch point never escapes to a caller.
const projected=new T.Vector3()

// The director and the timeline use identical display-time cut boundaries.
export function combatCameraCuts(beat,event){
  const impact=event.strike??event.contact
  return {follow:beat.release-.13,landing:event.launch+.84*(impact-event.launch),impact}
}

// World-space framing only. The VFX, collision and stage clocks keep running
// unchanged between cuts, during scrubbing and when switching to side view.
function directCombat(t,b,e,cast,framing,aspect){
  const n=Math.max(.56,Math.min(framing.height*1.23,aspect*framing.width*.87))
  const pose=(aim,delta,fov,roll=0)=>({eye:aim.map((x,i)=>x+delta[i]/n),aim,fov,roll})
  const cuts=combatCameraCuts(b,e)
  if(t<cuts.follow){
    const face=cast.hero.point('head',projected).toArray()
    const lead=cast.hero.point('staff_orb',projected).toArray()
    const u=smooth((t-b.start)/(b.release-b.start))
    const aim=mix(face,lead,.4+.14*u)
    return pose(aim,[4.33-1.8*u,.74-1.19*u,5.25-.82*u],39,-2.8*u)
  }
  const u=sat((t-e.launch)/(e.strike-e.launch))
  if(t<cuts.landing){
    const center=meteorPoint(e,t,projected).toArray()
    const size=meteorRadius(e)
    const a=1.04-1.75*u
    const radius=(6.1+size*2.7)*(1-.18*Math.sin(Math.PI*u))
    center[1]+=size*(.15+.42*u)
    return pose(center,[Math.sin(a)*radius,radius*(-.58+1.54*smooth((u-.17)/.62)),Math.cos(a)*radius],44+u*6,7-13*u)
  }
  return meteorLanding(t,e,framing,aspect)
}

// Each subject is a sphere. Project it onto the four sloping frustum
// planes, then solve the minimum camera distance and the off-centre aim.
// The rail and the timeline crop the usable half-angles independently.
function framingPlanes(framing,aspect,yaw,pitch,fov){
  const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
  const slope=Math.tan(fov*Math.PI/360)*.94
  const w=slope*aspect*framing.width,h=slope*framing.height
  const rx=Math.hypot(w,1),ry=Math.hypot(h,1)
  let left=-Infinity,right=-Infinity,bottom=-Infinity,top=-Infinity
  let near=-Infinity,far=Infinity
  function include(x,y,z,r){
    const across=c*x+s*z,along=-s*x+c*z
    const up=cp*y-sp*along,depth=sp*y+cp*along
    near=Math.max(near,depth)
    far=Math.min(far,depth)
    left=Math.max(left,depth*w-across+r*rx)
    right=Math.max(right,depth*w+across+r*rx)
    bottom=Math.max(bottom,depth*h-up+r*ry)
    top=Math.max(top,depth*h+up+r*ry)
  }
  function finish(){
    const x=(right-left)/2,y=(top-bottom)/2
    const d=Math.max((right+left)/(2*w),(top+bottom)/(2*h))
    const center=(near+far)/2
    const axis=z=>[x*c+y*s*sp-s*cp*z,y*cp+sp*z,x*s-y*c*sp+c*cp*z]
    return {aim:axis(center),eye:axis(d),fov,roll:0}
  }
  return {include,finish}
}

// Reserve the whole upper arc around the fighter. Following the tip
// itself would yank the camera down during the fastest part of a cleave.
function overhead(include,t,b,cast){
  if(!b.stroke||b.clip!=='sword_overhead_cleave')return
  const lift=smooth((t-b.ready)/(b.cutStart-b.ready))*(1-smooth((t-b.cutStart)/(b.cutEnd-b.cutStart)))
  if(lift<=0)return
  const p=cast.hero.rig.group.position
  include(p.x,p.y+1.05+.89*lift,p.z,1.38)
}

function overview(t,b,shots,plan,cast,framing,aspect){
  const e=shots[0],crowd=plan.enemies.length>3
  const pitch=e.landing?.17:crowd?.43:.33
  const {include,finish}=framingPlanes(framing,aspect,crowd?.64:.32,pitch,aspect<.85?57:38)
  const [x,,z]=plan.start
  include(x,1.35,z,2.1)
  for(const enemy of plan.enemies)include(enemy.home[0],1.3,enemy.home[2],2.65)
  // Falling, dodging and knockback can carry a fighter beyond the formation.
  const hero=cast.hero.rig.group.position
  include(hero.x,hero.y+1.05,hero.z,1.38)
  if(plan.config.variant==='plunge')overhead(include,t,b,cast)
  for(const unit of cast.opponents){
    const p=unit.rig.group.position
    include(p.x,p.y+1.05,p.z,1.38)
  }
  if(plan.groupWard){
    const {center,radius}=plan.groupWard
    include(center.x,center.y,center.z,radius+.35)
  }
  if(b.angel){
    const [ax,ay,az]=b.angel.apex
    include(ax,ay+1.5,az,4.8)
    include(e.end.x,8,e.end.z,3.8)
  }
  for(const shot of shots){
    const {origin,end}=shot
    include(end.x,end.y,end.z,Math.max(shot.blastRadius??1.6,strikeOf(shot,plan.config).reach*.7))
    if(!shot.landing){
      include(origin.x,origin.y,origin.z,1.55)
      if(shot.variant==='lob')include((origin.x+end.x)/2,5,(origin.z+end.z)/2,1.5)
    }
  }
  if(e.pace){
    // The bird flies high above everybody, with its wings wide open.
    const p=birdPoint(e,t,projected),wide=smooth((birdSeconds(e,t)-BIRD.opens)/1.2)
    include(p.x,Math.max(1,p.y+2*wide),p.z,2+10*wide)
  }else if(e.landing){
    const p=meteorPoint(e,t,projected)
    const rise=smooth((t-e.launch+.85)/.85)
    include(p.x,p.y*rise,p.z,meteorRadius(e)*1.5)
  }
  return finish()
}

// Fast links read as a single line of action. Moving projectiles get a
// travelling three-quarter view driven by the renderer's exact flight clock.
function follow(t,e,config,framing,aspect){
  const u=sat((t-e.launch)/(e.contact-e.launch))
  const link=config.type==='beam'||config.type==='lightning'
  const yaw=link?1.03:.78-.53*smooth(u)
  const pitch=link?.24:.12+.17*u
  const {include,finish}=framingPlanes(framing,aspect,yaw,pitch,45)
  if(link){
    include(e.origin.x,e.origin.y,e.origin.z,2.25)
    include(e.end.x,e.end.y,e.end.z,2.6)
  }else{
    const point=missilePoint(e,config.type,t,projected)
    const size=config.type==='volley'||config.variant==='furrows'?3.76:2.52
    include(point.x,point.y,point.z,size)
    point.addScaledVector(e.heading,2.4)
    include(point.x,point.y,point.z,size*.84)
  }
  return finish()
}

function touchdown(t,b,shots,plan,cast,framing,aspect){
  const e=shots[0],age=t-e.contact
  const rise=smooth((age+.05)/.93)
  const {include,finish}=framingPlanes(framing,aspect,.61-.23*rise,.25+.2*rise,44)
  const end=e.end
  // Room for the whole strike, not only for the person it hits.
  // A cut is watched from near. Its blow is what throws the camera back.
  const near=plan.config.type==='slash'?.42+.58*smooth((age-.01)/.2):1
  include(end.x,end.y,end.z,Math.max(2.55*Math.max(near,.8)+rise*.78,strikeOf(e,plan.config).reach*(.72+.1*rise)*near))
  if(e.blastRadius)include(end.x,end.y,end.z,e.blastRadius)
  if(plan.config.type==='slash')include(b.stance[0],1.12,b.stance[2],1.77)
  overhead(include,t,b,cast)
  for(const shot of shots){
    const p=cast.opponents[shot.target].rig.group.position
    if(!shot.groupWard)include(p.x,p.y+1,p.z,1.65)
    include(shot.end.x,shot.end.y,shot.end.z,1.65)
  }
  // Retain the last part of the incoming path across the cut, even on a
  // long shot or a delayed dodge. Ease the extra room away after contact.
  const entry=combatCameraCuts(b,e).landing
  const p=missilePoint(e,plan.config.type,entry,projected)
  p.lerp(end,smooth(age/.56))
  include(p.x,p.y,p.z,1.52)
  return finish()
}

function meteorLanding(t,e,framing,aspect){
  const age=t-e.strike,after=smooth(age/1.76)
  const {include,finish}=framingPlanes(framing,aspect,.58-.32*after,.1+.26*after,45+after*3)
  const incoming=meteorPoint(e,t,projected)
  const p=e.landing
  include(incoming.x,incoming.y,incoming.z,meteorRadius(e)*1.48)
  include(p.x,1.58,p.z,4.35+after*2.35)
  if(p.y>2)include(p.x,p.y,p.z,3.8)
  const camera=finish()
  const impulse=age<0?0:Math.exp(-age*5.15)*Math.sin(age*68)
  camera.eye[1]+=.23*impulse
  camera.roll=1.15*impulse
  return camera
}

// One unbroken shot of the summoning: from the caster to the circle, up with
// the closed wings, back when they open, after it into the sky, still while it
// shows itself in front of the sun, then down with the dive.
function birdWatch(t,b,e,cast,framing,aspect){
  const s=birdSeconds(e,t),share=(from,span)=>smooth((s-from)/span)
  const age=t-e.strike,home=cast.hero.rig.group.position
  let p=[home.x,home.y+1.35,home.z],size=1.75
  const turn=(to,r,u)=>{p=mix(p,to,u);size+=(r-size)*u}
  turn([(home.x+e.circle.x)*.5+1.2,1.7,(home.z+e.circle.z)*.5],4.6,share(.15,1.5))
  const bird=birdPoint(e,t,projected).toArray()
  turn(bird,5.4,share(BIRD.lands+.7,1.4))
  turn(bird,11.2,share(BIRD.opens,1.2))
  turn(bird,12.6,share(BIRD.climbs,1.4))
  // Closer for its cry.
  turn(bird,9.6,share(BIRD.cries-.45,.6)*(1-share(BIRD.cries+.75,.6)))
  // The dive outruns the camera, which already looks where it will hit.
  turn([e.landing.x,e.landing.y+4.2,e.landing.z],8.6,share(BIRD.leaves+.55,1.15))
  // Up with the feather that is left of it.
  turn([e.landing.x,e.landing.y+6.2,e.landing.z],7.2,share(BIRD.reborn+.2,1.7))
  const down=share(BIRD.leaves+.35,1.2),up=share(BIRD.climbs,2)
  const {include,finish}=framingPlanes(framing,aspect,.5-.28*share(2.4,2.6)+.3*down,.05-.1*share(2.4,1.6)-.07*up*(1-down)+.19*down,42)
  include(...p as [number,number,number],size)
  const camera=finish(),impulse=age<0?0:Math.exp(-age*4)*Math.sin(age*58)
  camera.eye[1]=Math.max(.55,camera.eye[1]+.42*impulse)
  camera.roll=1.6*impulse
  return camera
}

// A pillar is one shot: the caster close, then back and up along what they send
// into the sky, until the caster, the eye and the one below it are in one frame.
function pillarWatch(t,b,e,cast,framing,aspect){
  const home=cast.hero.rig.group.position,wind=sat((t-b.start)/(e.launch-b.start)),back=smooth((wind-.2)/.5),{x,y,z}=e.origin
  const {include,finish}=framingPlanes(framing,aspect,.92-.34*smooth(wind),.05-.17*back,44)
  include(home.x,home.y+1.45-.2*back,home.z,1.75+.2*back)
  include(home.x+(x-home.x)*back,home.y+1.6+(y+.4-home.y-1.6)*back,home.z+(z-home.z)*back,1.6+2.5*back)
  include(home.x+(x-home.x)*back,1.2,home.z+(z-home.z)*back,1.5)
  const camera=finish()
  camera.eye[1]=Math.max(.5,camera.eye[1])
  return camera
}

export function arenaCamera(t,b,shots,plan,cast,framing,aspect,angel){
  if(framing.mode!=='cinema')return overview(t,b,shots,plan,cast,framing,aspect)
  const e=shots[0]
  if(angel){
    const shot=angel.camera(t,framing,aspect)
    // Keep the authored wing orbit and recovery. Over a long dive the
    // distant landing point must not pull the hero out of the picture.
    if(t>b.release&&t<e.contact){
      const p=cast.hero.rig.group.position
      const delta=projected.fromArray(shot.aim).sub(p)
      delta.y-=1.24
      delta.multiplyScalar(1-1.46/Math.max(1.46,delta.length()))
      const {x,y,z}=delta
      shot.aim=[shot.aim[0]-x,shot.aim[1]-y,shot.aim[2]-z]
      shot.eye=[shot.eye[0]-x,shot.eye[1]-y,shot.eye[2]-z]
    }
    return shot
  }
  if(e.pace)return birdWatch(t,b,e,cast,framing,aspect)
  const cuts=combatCameraCuts(b,e)
  if(plan.config.variant==='pillar'&&t<cuts.landing)return pillarWatch(t,b,e,cast,framing,aspect)
  if(e.landing&&t>=cuts.landing)return meteorLanding(t,e,framing,aspect)
  if(e.landing||t<cuts.follow)return directCombat(t,b,e,cast,framing,aspect)
  if(t<cuts.landing&&plan.config.type!=='slash')return follow(t,e,plan.config,framing,aspect)
  return touchdown(t,b,shots,plan,cast,framing,aspect)
}
