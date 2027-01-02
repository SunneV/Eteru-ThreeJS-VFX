import * as T from 'three'
import {smooth,sat} from '../math.js'
import {classes} from './classes.js'
import {flightAt} from './flight.js'
import {cutPlan} from './cutPlan.js'
import {chase,doom,pass,shoulder,tallness} from './heroShots.js'

const {sin,cos,max,min,abs,PI}=Math
const mix=(from,to,u)=>from+(to-from)*u

// Keep the incoming ship below the far target. The gap beside the tail
// opens into the launch lane instead of turning back into the exhaust.
function launch(take,u,size,frame){
  const [x,y,z]=size
  frame.yaw=-.73-.412*u+.11*take.angle
  frame.pitch=.463-.295*u+.086*take.angle
  frame.roll=-1.1*take.sign*sin(u*PI)
  frame.lens=48-5*u
  return max((.793*x+.862*z)/frame.width,(1.09*y+.731)/frame.height)*(1.49-.291*u)
}

// Aim along the rotating gun deck. The center travels from the nearest
// aft mount to the first forward mount on a soft, constant-speed rail.
function battery(take,u,size,frame,fore,aim,rotation){
  const [x,y,z]=size
  const side=take.sign
  fore.set(1,0,0).applyQuaternion(rotation)
  const mass=classes[take.ship.key].mass
  const inertia=sat((mass-1.6)/1.7)
  const heading=Math.atan2(-fore.z,fore.x)
  aim.add(fore.set(x*(u*.86-.46),y*.27*side,z*.29).applyQuaternion(rotation))
  frame.yaw=-.978+.159*u+.83*heading+take.angle*.18
  frame.pitch=side*(.29-.17*u+.047*inertia)+.037*take.angle
  frame.roll=side*(1.9-2.7*u)*(1-.42*inertia)
  frame.lens=49-4*u
  return max(x*.75/frame.width,y*.86/frame.height,z*.59/frame.width)*(.98+.17*(1-u))
}

// A broad hangar needs depth in the foreground. Start above the bow
// and descend along the outside arm, leaving the central gap readable.
function crescent(take,u,size,frame,fore,aim,rotation){
  const [x,y,z]=size
  aim.add(fore.set(x*(.29-.53*u),y*.17,z*(.023+.48*u)).applyQuaternion(rotation))
  frame.yaw=.954-.673*u+.161*take.angle
  frame.pitch=.794-.441*u
  frame.lens=43+4*u
  frame.roll=-1.72*sin(PI*u)
  return max((z*.956+x*.37)/frame.width,(z*.73+y*.42)/frame.height)*(1.12-.537*u)
}

function exchange(take,u,frame){
  const sign=take.ship.left?1:-1
  const arch=sin(PI*u)
  if(take.type==='reverse'){
    frame.yaw=1.041+.109*u+.078*take.angle
    frame.pitch=.257-.09*u
    frame.lens=44+2.6*arch
    frame.roll=1.23*arch
    return .119+.673*u
  }
  const crane=take.type==='crane'
  frame.yaw=sign*((crane?-.547:-.57)+.899*u+.22*take.angle)
  frame.pitch=crane?.39+.439*arch:take.sign*(.218+.273*arch)
  frame.lens=42+2.6*arch
  frame.roll=(crane?-1.31:1.75*take.sign)*arch
  return crane?.401+.194*u:.37+.379*u
}

function crossing(take,u,frame){
  const sign=take.ship.left?1:-1
  frame.yaw=sign*(-.85+.61*u+.18*take.angle)
  frame.pitch=.33-.127*u+.143*take.angle
  frame.roll=1.8*sign*(1-u)
  frame.lens=41+3.1*sin(PI*u)
  return mix(.52,.91,u)
}

function escort(take,u,frame){
  const returning=take.type==='return'
  const arch=sin(u*PI)
  frame.yaw=(returning?.84-1.09*u:-1.062+1.82*u)+.18*take.angle
  frame.pitch=take.sign*(returning?.27+.29*u:.31+.137*arch)
  frame.roll=take.sign*(returning?1.77-2*u:2.86*arch)
  frame.lens=returning?43-4*u:47-2*arch
  if(returning&&take.ship.index===0)return .629+.029*arch
  return returning?.51+.12*arch:.054+.51*u
}

// Project the chosen pair in the current lens, including relative depth.
// Through the pass the pilot remains the foreground subject and the
// background ship grows out of frame as the fighter clears its hull.
function pairExtent(take,u,frame,line,size,goal,weight){
  const {yaw,pitch,width,height}=frame
  const horizontal=abs(line.x*cos(yaw)-line.z*sin(yaw))
  const flat=line.x*sin(yaw)+line.z*cos(yaw)
  const vertical=abs(line.y*cos(pitch)-flat*sin(pitch))
  const depth=flat*cos(pitch)+line.y*sin(pitch)
  const start=max((max(size[0],size[2]*.94)+.73)/width,(size[1]+.86)/height)
  const end=max((max(goal[0],goal[2]*.94)+1.4)/width,(goal[1]+1.16)/height)
  const cut=take.type==='crossfire'
  const shield=cut?end*(.92+.19*(1-u)):end*(take.type==='run'?.39+.21*u:.72)
  const lead=max(horizontal/width,vertical/height)
  if(take.type==='return'&&take.ship.index===0){
    // With no wingman left the lead can be far beyond the flagship.
    // Preserve both silhouettes across the full depth of its dive.
    const perspective=depth*Math.tan(frame.lens*PI/360)
    return max(weight*(lead+perspective)+start,(1-weight)*(lead-perspective)+end)+.254*lead
  }
  const forward=(cut?.34:.27)*depth
  const closer=weight*(lead+forward)+start*(cut?.17:.87)
  const farther=(1-weight)*(lead-forward)+shield
  if(take.type==='crane')return max(closer,farther+.424*end)
  if(take.type==='reverse')return max(start*(.99-.61*u),farther+.35*end,closer*(1-.734*u))
  if(take.type==='exchange')return max(closer*.728,farther*.886,shield)
  return cut?max(farther,shield,closer*(1-.66*u)):max(closer,farther*(.15+.72*weight))
}

// During a jump every incoming ship travels along X. Reserve the entire
// YZ silhouette of the lane before the first hull appears. Reacting to the
// ship only when it becomes visible would jerk the lens along the jump.
function jumpEnvelope(plan,ship){
  if(!plan.entry||!ship)return 0
  const p=new T.Vector3(),lead=new T.Vector3(),q=new T.Quaternion(),axis=new T.Vector3()
  flightAt(plan,ship,ship.arrival,lead)
  let clearance=0
  for(const unit of plan.left){
    const radii=new T.Vector3(...classes[unit.key].radii)
    flightAt(plan,unit,unit.arrival,p,q)
    q.invert()
    const y=axis.set(0,1,0).applyQuaternion(q).multiply(radii).length()
    const z=axis.set(0,0,1).applyQuaternion(q).multiply(radii).length()
    const up=p.y-lead.y+1.31*y+.23,across=p.z-lead.z+1.31*z+.21
    clearance=max(clearance,min(up/.308,across/.548))
  }
  return clearance
}

export function closeShots(plan,shots,pilots){
  const cuts=cutPlan(plan,shots,pilots)
  const jump=jumpEnvelope(plan,cuts.find(t=>t.type==='launch')?.ship)
  const here=new T.Vector3(),there=new T.Vector3(),axis=new T.Vector3()
  const rotation=new T.Quaternion()
  return (sec,width,height,aim,frame)=>{
    const take=cuts.find(t=>sec>=t.start&&sec<t.end)
    frame.take=take?.type
    frame.aperture=0
    frame.jump=0
    if(!take)return 0
    const {ship,goal}=take
    const t=sec/plan.rate,progress=sat((sec-take.start)/(take.end-take.start))
    const u=.42*progress+.58*smooth(progress)
    const size=classes[ship.key].radii,other=classes[goal.key].radii
    const lag=take.type==='battery'?.045+.057*classes[ship.key].mass:.045
    flightAt(plan,ship,max(ship.arrival,t-(take.type==='doom'?0:lag)/plan.rate),here,rotation)
    aim.copy(here)
    frame.width=width
    frame.height=height
    if(take.type==='doom')return doom(take,sec,frame,here,aim)
    if(take.type==='chase')return chase(take,progress,t,plan.rate,frame,aim)
    if(take.type==='pass')return pass(take,u,frame,here,rotation,aim)
    if(take.type==='crescent')return crescent(take,u,size,frame,axis,aim,rotation)
    if(take.type==='battery')return battery(take,u,size,frame,axis,aim,rotation)
    if(take.type==='launch'){
      frame.aperture=jump?1-smooth((sec-.965)/.66):0
      frame.jump=jump
      aim.x+=size[0]*(.26+.43*u)
      aim.y+=size[1]*.135*take.sign
      return launch(take,u,size,frame)
    }
    if(take.type==='dodge'){
      frame.yaw=-.42-.69*u+.19*take.angle
      frame.pitch=.17+.26*cos(PI*u)
      frame.roll=take.sign*2.37*sin(PI*u)
      frame.lens=45+3*sin(PI*u)
      aim.y=mix(aim.y,ship.home[1],.2)
      aim.x+=size[0]*.43
      return max((size[0]+1.73)/width,(size[1]+2.16)/height)*(1+.29*sin(PI*u))
    }
    flightAt(plan,goal,max(goal.arrival,t-.069/plan.rate),there)
    if(take.type==='shoulder'||take.type==='exchange'&&tallness(frame)>.5)return shoulder(take,u,frame,here,there,aim)
    const battle=take.type==='exchange'||take.type==='crane'||take.type==='reverse'
    const weight=battle?exchange(take,u,frame):
      take.type==='crossfire'?crossing(take,u,frame):escort(take,u,frame)
    aim.lerp(there,weight)
    return pairExtent(take,u,frame,axis.subVectors(here,there),size,other,weight)
  }
}
