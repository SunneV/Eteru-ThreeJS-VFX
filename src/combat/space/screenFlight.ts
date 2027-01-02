import * as T from 'three'
import {stream} from '../math.js'
import {eclipseRail} from './eclipse.js'
import {launchRail} from './carrier.js'
import {traffic,bakeCourse} from './screenCourse.js'

const {min,max,floor}=Math
const point=(x?,y?,z?)=>new T.Vector3(x,y,z)

// Catapults remain tied to the moving hangar. Smaller escorts peel away
// from an existing echelon alongside their leader after the jump.
function flightDeck(actor,{launch,lane,lift,rank}){
  const {unit,radii:r}=actor
  const p=point(),q=new T.Quaternion()
  actor.flight.at(launch,p,q)
  const [x,y,z]=launchRail
  function mark(a,b,c){return point(a,b,c).applyQuaternion(q).add(p)}
  if(unit.key==='eclipse'){
    const [door,level,rail]=eclipseRail
    return [mark(door,level,lane*rail),mark(4,level,lane*1.35),mark(6.2,level+.13,lane*1.6)]
  }
  if(unit.key==='monolith')return [mark(-.29,0,lane*2.28),mark(2.71,1.19*lift,lane*3.71),mark(6.15,2.25*lift,lane*4.34)]
  if(unit.key==='aerie')return [mark(-.72,y+.19,lane*z),mark(x+.12,y+.29,lane*z),mark(x+2.41,y+.86,lane*z)]
  if(unit.key==='meridian')return [mark(2.94,-.08,lane*1.23),mark(6.07,.23,lane*1.73),mark(8.7,.67,lane*2.08)]
  const h=lift*(.94+.54*rank+.8*r.y),w=lane*(.96+.66*r.z+.36*rank)
  return [mark(-r.x-.75,h,w),mark(0,h+.64*lift,w+.28*lane),mark(r.x+.62,h+.81*lift,w+.51*lane)]
}

function approachVectors(role,lane,lift){
  switch(role){
    case 'flank':return [point(0,0,lane),point(-1,0,0)]
    case 'dive':return [point(0,1,0),point(-1,0,0)]
    case 'rise':return [point(0,-1,0),point(-1,0,0)]
    case 'stern':return [point(-1,0,0),point(0,0,-lane)]
    case 'thread':return [point(1,0,0),point(0,0,lane)]
    default:return [point(1,0,0),point(0,lift,0)]
  }
}

// A, B and their cross product define a banked plane in the target ship's
// local frame. Circle partway around its moving silhouette, then climb out
// of that plane and reverse onto the return leg at a different altitude.
function route(plan,actor,enemy,pilot,random){
  const {role,lane,lift,launch,rank,formation}=pilot
  const wave=floor(pilot.index/6)
  const span=plan.separation,dir=pilot.left?1:-1
  const points=flightDeck(actor,pilot)
  const [a,b]=approachVectors(role,lane,lift)
  const plane=point().crossVectors(a,b)
  const bank=(random()-.5)*.49
  b.applyAxisAngle(a,bank)
  plane.applyAxisAngle(a,bank)
  const {radii:r}=enemy
  const spanOf=axis=>1/axis.clone().divide(r).length()
  const run=spanOf(a)+2.53+.53*rank+random()
  const arc=spanOf(b)+2.47+.62*rank+random()
  const slip=(.63+rank*.71+random()+wave*.49)*lift
  const pass=role==='stern'?.55:.405+rank*.021
  const center=point(),q=new T.Quaternion()
  enemy.flight.at(launch+pass*(plan.duration-launch),center,q)
  function mark(x,y,z){points.push(point(x,y,z).applyQuaternion(q).add(center))}
  function banked(depth,side,height){
    const p=a.clone().multiplyScalar(run*depth).addScaledVector(b,arc*side).addScaledVector(plane,slip*height)
    mark(p.x,p.y,p.z)
  }

  const lead=points.at(-1),length=(center.x-lead.x)*dir
  const spread=formation==='wedge'?lane*(1.9+rank*1.37):formation==='echelon'?(rank-1)*2.1+lane*.86:lane*1.39
  const level=formation==='stack'?lift*(3.46+rank*1.56):lift*(1.37+.73*rank)
  const laneZ=lead.z*.57+center.z*.43+spread
  const dy=level+.37*(lead.y+center.y)
  const stage=max(2,length*.32-rank*.71)
  points.push(point(lead.x+dir*stage,dy,laneZ))
  if(role==='stern'){
    mark(.6*r.x,lift*(r.y*.42+1.4),lane*(r.z+4.4+rank))
    mark(-1.26*r.x-2,slip,lane*(r.z+5.9+rank))
    banked(2.04,-.87,1)
  }else if(role==='thread'){
    mark(max(.4*span,r.x+6.6),lift*(2+r.y*.55),lane*(r.z+1))
  }else if(role==='dive'||role==='rise'||role==='flank'){
    banked(1.57,-1.23,1.1)
  }else if(length>28){
    banked(2.37,-.31,1.9)
  }
  banked(1.52,-.13,.53)
  banked(1,.17,.76)
  banked(.65,.86,1)
  banked(-.34,1.12,1.17)
  banked(-1.03,.73,1.3)
  if(role==='thread'||role==='bow'){
    banked(-1.47,-.19,1.13)
    banked(-1.04,-1.04,.42)
    banked(.24,-1.35,-1.51)
  }else if(role==='stern'){
    banked(-1.74,.06,-1.34)
  }else{
    banked(-1.29,-.34,.57)
    banked(-.92,-1.46,-1.07)
  }
  const home=point()
  actor.flight.at(plan.duration,home)
  const rise=home.y-lift*(actor.radii.y+2.57+rank*.74+wave*1.12)+lane*.84
  const exit=points.at(-1)
  if((exit.x-home.x)*dir>.48*span)points.push(point(home.x+.41*span*dir,
    .51*center.y+1.24-lift*(2.98+.69*wave),lane*(5.2+rank*.86+.84*wave)))
  points.push(point(home.x+.16*span*dir,rise,home.z+.81*spread+lane*wave*.65))
  points.push(point(home.x-dir*(actor.radii.x+3.1),rise+.71*lift,home.z+1.42*spread+lane*wave*1.05))
  return points
}

const roles=['bow','flank','dive','rise','stern','thread']
const formations=['wedge','echelon','stack']
export function screenFlights(plan,actors){
  const {config:c,rate}=plan,flights=[]
  const n=c.screen||0
  if(!n)return flights
  const volumes=traffic(plan,actors)
  const raid=c.tactic==='raid'
  for(const left of raid?[true]:[true,false]){
    const team=left?plan.left:plan.right,opposite=left?plan.right:plan.left
    const base=team.find(unit=>unit.key==='eclipse')??team.find(unit=>unit.key==='aerie')??team.find(unit=>unit.key==='meridian')??team[0]
    const divisions=raid?team.length:1
    for(let i=0;i<n;i++){
      const random=stream(c.seed,(left?971:997)+i*31)
      const anchor=raid?team[i%divisions]:base
      const actor=actors[anchor.id],j=floor(i/divisions)
      const pair=floor(j/2),rank=raid?j%3:pair%3
      const lane=j%2?1:-1,lift=(pair%2?1:-1)*(left?1:-1)
      const enemy=actors[opposite[floor(i/2)%opposite.length].id]
      const launch=(plan.entry?max(anchor.arrival+.11/rate,plan.entry-.35/rate):0)
        +(.207*pair+.057*(j%2)+.066*random())/rate
      if(launch>=anchor.destroyed||launch+.5/rate>=plan.duration)continue
      const role=roles[(i+(left?0:3))%roles.length]
      const formation=formations[(raid?anchor.index:floor(i/4))%formations.length]
      const pilot={left,index:i,lane,lift,rank,role,formation,launch,carrier:anchor.id,
        target:enemy.unit.id,end:plan.duration,scale:.63+.14*random(),roll:role==='thread'||role==='dive'&&i<6}
      bakeCourse(plan,pilot,volumes,flights,route(plan,actor,enemy,pilot,random))
      flights.push(pilot)
    }
  }
  return flights
}
