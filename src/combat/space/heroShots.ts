import * as T from 'three'
import {sat,smooth} from '../math.js'
import {classes} from './classes.js'
import {flightAt} from './flight.js'

const {sin,cos,max,min,abs,PI,exp,asin,atan2}=Math
const mix=(from,to,u)=>from+(to-from)*u
const vec=()=>new T.Vector3()

// A tall picture stacks the fleets: the lens climbs and looks along the
// line of fire, so the enemy stands above the hull in the foreground.
export const tallness=frame=>sat((1.02-frame.width/frame.height)/.42)

// Behind the bridge of one flagship, with the enemy line beyond her bow.
// The hull takes the lower corner of the frame and never leaves it.
export function shoulder(take,u,frame,here,there,aim){
  const side=take.ship.left?-1:1,size=max(...classes[take.ship.key].radii)
  const tall=tallness(frame),span=here.distanceTo(there)
  frame.yaw=side*mix(1.13-.2*u,1.27-.05*u,tall)+.05*take.angle
  frame.pitch=mix(.3-.1*u,.5-.07*u,tall)+.04*take.angle
  frame.roll=side*mix(2.2,-.6,u)*(1-tall)
  frame.lens=mix(46,56,tall)-3*u
  const ahead=mix(.21,.16,tall)*span+size*.3
  const behind=size*mix(1.28,1.72,tall)*(1.06-.2*u)
  aim.copy(here).addScaledVector(vec().subVectors(there,here).normalize(),ahead)
  const reach=(ahead+behind)/(abs(sin(frame.yaw))*cos(frame.pitch))
  return Math.tan(frame.lens*PI/360)*reach
}

// A low pass along the plates of a flagship, close enough to lose her ends.
export function pass(take,u,frame,here,rotation,aim){
  const [x,y,z]=classes[take.ship.key].radii,size=max(x,z),side=take.sign
  frame.yaw=side*(.98-.95*u)+.08*take.angle
  frame.pitch=.2+.13*sin(PI*u)+.03*take.angle
  frame.roll=side*(1.9-3.2*u)
  frame.lens=52-6*u
  const along=vec().set(z>x?0:x*(1.05*u-.6),.12*y,z>x?z*(1.05*u-.6):.2*z)
  aim.copy(here).add(along.applyQuaternion(rotation))
  return max(size*.46/max(.8,frame.width),max(y,z*.5)*.92/frame.height)*mix(1,1.3,u)
}

// Push in while the hull burns, hold for the breath, and be thrown back by
// the pressure wave. The sections then drift through a slowly closing frame.
export function doom(take,sec,frame,here,aim){
  const {ship}=take,size=max(...classes[ship.key].radii),radii=classes[ship.key].radii
  const core=take.core,before=smooth((sec-take.start)/(core-take.start))
  const age=max(0,sec-core),kick=1-exp(-3.4*age),side=ship.left?1:-1
  const tall=tallness(frame)
  // On a tall screen the hull points into the picture instead of across it.
  const across=.5-.36*before-.05*min(4,age),into=1.02-.16*before-.05*min(4,age)
  frame.yaw=side*mix(across,into,tall)+.24*take.angle*(1-.6*tall)
  frame.pitch=.2+.16*before+.02*min(5,age)+.07*take.angle
  frame.roll=side*(1.6-2.6*before)+(frame.wave||0)*1.8*cos(5.9*age)
  frame.lens=43-4*before+4.6*(frame.wave||0)
  aim.copy(here)
  aim.y+=.04*size
  const span=size*mix(.98,.86*abs(cos(frame.yaw))+.3,tall)
  const wide=max(span/frame.width,max(radii[1],size*.42)*1.1/frame.height)
  const reach=mix(1.36,1.02,before)+mix(1.02,.62,tall)*kick-.05*min(4,age)*kick
  return wide*reach
}

// Hang behind a fighter that dives through the line of fire. The window and
// the pilot are chosen once, on the baked path, so the lens never whips.
const from=vec(),to=vec(),heading=vec(),point=vec(),target=vec()
function chaseAxis(pilot,t,rate,out){
  pilot.sample(min(pilot.end,t+.42/rate),to)
  pilot.sample(max(pilot.launch,t-.5/rate),from)
  heading.subVectors(to,from).normalize()
  return out.copy(heading).multiplyScalar(-.86).add(from.set(0,.33,.7)).normalize()
}

export function choosePilot(plan,pilots,start,end){
  let best=null,top=-Infinity
  const {rate}=plan,axis=vec(),last=vec()
  for(const pilot of pilots){
    if(pilot.launch*rate>start-.5)continue
    let score=0,fits=true,first=true,seen=0,all=0
    const enemy=plan.units[pilot.target]
    for(let sec=start;sec<=end&&fits;sec+=1/30){
      const t=sec/rate
      chaseAxis(pilot,t,rate,axis)
      if(axis.z<.27||abs(axis.y)>.74||!first&&last.angleTo(axis)>.05)fits=false
      last.copy(axis)
      first=false
      pilot.sample(t,point)
      flightAt(plan,enemy,t,target)
      const gap=target.sub(point),range=gap.length()
      gap.divideScalar(range)
      all++
      // An enemy hull has to stand ahead of the pilot, large in the frame.
      if(-gap.dot(axis)>.9&&range<27)seen++
      score+=gap.dot(heading)*1.4-abs(range-12)*.045
    }
    if(fits&&seen>.55*all&&score>top){top=score;best=pilot}
  }
  return best
}

export function chase(take,u,t,rate,frame,aim){
  const {pilot}=take,axis=vec()
  chaseAxis(pilot,t,rate,axis)
  frame.yaw=atan2(axis.x,axis.z)
  frame.pitch=asin(axis.y)
  frame.roll=2.6*sin(u*PI)*take.sign
  frame.lens=54-5*u
  pilot.sample(t,aim)
  aim.addScaledVector(heading,1.5+1.2*u)
  return Math.tan(frame.lens*PI/360)*mix(5.4,6.8,smooth(u))*mix(1,1.25,tallness(frame))
}
