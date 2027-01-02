import {MathUtils} from 'three'
import {angleTo,bearing,clamp,degrees,wrap} from './tactics.js'

// Bias the view into the target's path. Ease off at the stern so a
// contact crossing directly behind never flips the camera across the bow.
export function contactLead(ship,target,gap,narrow,tracking,slim=0,course=ship.heading){
  const angle=wrap(angleTo(ship,target)-course)
  const side=Math.abs(angle)
  const forward=1-MathUtils.smoothstep(side,1.56,2.38)
  const bearingRate=(target.velocity*Math.sin(target.heading-course-angle)+
    ship.velocity*Math.sin(angle))/Math.max(1,gap)
  const prediction=tracking?clamp(.65*bearingRate,-.16,.16):0
  const bias=tracking?.49+.27*narrow:.79*narrow
  const limit=tracking?.73+(.38+.08*slim)*narrow:.55*narrow
  const look=(angle+prediction)*bias
  return forward*clamp(look,-limit,limit)
}

function clearance(x,y,z,target,rock){
  const a=target.x-x,b=target.y-y,c=target.z-z
  const u=rock.x-x,v=rock.y-y,w=rock.z-z
  const t=(a*u+b*v+c*w)/Math.max(.001,a*a+b*b+c*c)
  if(t<=0||t>=1)return Infinity
  return Math.hypot(u-t*a,v-t*b,w-t*c)
}

// Score the boom against the whole belt, never just the closest stone.
// Physical cover stays visible. Move only to correct the camera's parallax.
function obstruction(ship,target,rocks,yaw,arm,height){
  const x=ship.x+arm*Math.sin(yaw),y=ship.y+height,z=ship.z+arm*Math.cos(yaw)
  const margin=1.78
  let score=0
  for(const rock of rocks){
    if(!rock.hp||rock.radius<.65)continue
    const r=rock.radius
    const view=clearance(x,y,z,target,rock)
    if(view>r*margin)continue
    const path=clearance(ship.x,ship.y,ship.z,target,rock)
    if(path<=r)continue
    const overlap=margin-view/r
    score+=overlap*overlap*MathUtils.smoothstep(path,r,1.31*r)
  }
  return score
}

// Check both shoulders even on a dead-ahead course. The previous side
// breaks ties until the obstruction passes. The spring below handles motion.
export function coverAngle(ship,target,rocks,yaw,arm,height,width,previous=0){
  if(!rocks?.length||target.hp<=0)return 0
  const angle=wrap(-Math.PI*.5-ship.heading-bearing(ship,target)-yaw)
  const reach=1-MathUtils.smoothstep(Math.abs(angle),.47,.87)
  if(!reach)return 0
  const neutral=obstruction(ship,target,rocks,yaw,arm,height)
  if(!neutral)return 0
  const step=Math.min(.285,.394*width)*reach/5
  const limit=Math.max(.18,.37*width,Math.abs(angle))
  let best=Infinity,at=0,last=Infinity,low,high
  for(let i=-5;i<=5;i++){
    const shift=step*i
    if(Math.abs(shift-angle)>limit){last=Infinity;continue}
    const view=i?obstruction(ship,target,rocks,yaw+shift,arm,height):neutral
    const cost=view+.0034*i*i+(previous*shift<0?.198:0)
    if(i===at+1)high=cost
    if(cost<best){
      best=cost
      low=last
      high=Infinity
      at=i
    }
    last=cost
  }
  // Interpolate between the two neighbours instead of jumping from
  // one sample to the next as the ship passes a moving asteroid.
  if(!Number.isFinite(low+high))return at*step
  const trim=(low-high)/Math.max(.0001,2*(low+high-2*best))
  return (at+trim)*step*MathUtils.smoothstep(neutral,0,.025)
}

// Exact critical damping for a linearly moving destination. A long
// frame travels along the turn rather than teleporting to its far end.
function spring(angular=false){
  let value=0,velocity=0,last=0
  return (goal,rate,dt,cut)=>{
    if(cut){
      velocity=0
      return value=last=goal
    }
    if(dt<1e-6)return value
    const step=angular?wrap(goal-last):goal-last
    const speed=step/dt
    const error=value-last+2*speed/rate
    const slope=velocity-speed+rate*error
    const decay=Math.exp(-rate*dt)
    last+=step
    value=last-2*speed/rate+(error+slope*dt)*decay
    velocity=speed+(velocity-speed-rate*slope*dt)*decay
    return value
  }
}

// The boom trails the centre of mass. Steering moves the hull across
// the frame a little earlier than the arm can swing around behind it.
export function pursuit(){
  const x=spring(),y=spring(),z=spring(),azimuth=spring(true)
  const bearing=spring(),steering=spring(),lens=spring(),centre=spring()
  const arm=spring(),elevation=spring(),avoid=spring()
  const offset={x:0,y:0,z:0,lead:0,bank:0,fov:36,close:0}
  // A small correction moves the bow inside a fixed view. Once the
  // captain commits, follow continuously until the boom catches up.
  // Keep the lock in world space so repeated taps can add up to a turn.
  let course=0,turning=false
  function stern(ship,mass,dt,cut){
    if(cut){
      course=ship.heading
      turning=false
    }else if(dt>0){
      if(Math.abs(wrap(ship.heading-course))>4*degrees)turning=true
      if(turning)course=ship.heading
    }
    const rear=azimuth(course,11.8-.8*mass,dt,cut)
    if(turning&&Math.abs(wrap(course-rear))<.7*degrees&&Math.abs(ship.turn)<2*degrees)turning=false
    return rear
  }
  function follow(ship,mass,power,entry,zoom,look,dt,cut){
    const heavy=clamp((mass-.78)/3.42,0,1)
    const turn=turning?clamp(ship.turn/(ship.spec.turn*degrees),-1,1):0
    const bank=steering(turn*(1-entry),7.8-heavy*2.7,dt,cut)
    const rate=9.6-heavy*3.1
    offset.x=x(ship.x,rate,dt,cut)-ship.x
    offset.z=z(ship.z,rate,dt,cut)-ship.z
    offset.y=y(ship.y,rate+3,dt,cut)-ship.y
    offset.bank=bank
    const switching=MathUtils.smoothstep(Math.abs(look-offset.lead),.19,.97)
    offset.lead=bearing(look,6.6-heavy-switching*1.35,dt,cut)
    offset.close=centre(clamp((zoom-1)/1.25,0,1),8-heavy,dt,cut)
    const wide=36.55+3.35*power+.82*Math.abs(bank)-heavy+2.5*entry
    offset.fov=lens(clamp(wide/zoom**.18,30,43),5.6,dt,cut)
    return offset
  }
  return {follow,stern,arm,elevation,avoid,get course(){return course}}
}
