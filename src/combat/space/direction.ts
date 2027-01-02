import * as T from 'three'
import {sat,smooth} from '../math.js'
import {shotPlan} from './shotPlan.js'
import {lensMotion} from './cameraMotion.js'
import {closeShots} from './closeShots.js'
import {avoidBelt} from './beltLayout.js'
import {tallness} from './heroShots.js'

const {sin,cos,exp,max,min,abs,PI}=Math
function pulse(t,events,key,fall){
  let power=0
  for(const event of events){
    const age=t-event[key]
    if(age>=0)power+=exp(-age*fall)
  }
  return power
}

export function impulse(plan,t){
  const {shots,strikes,config,rate}=plan
  const factor=Math.sqrt(config.force/100)/Math.sqrt(min(shots.length,6))
  const hit=pulse(t,shots,'contact',9*rate)*factor
  const breach=pulse(t,strikes,'contact',7*rate)*factor
  const muzzle=pulse(t,shots,'launch',9*rate)*factor
  // The reactor of a capital ship throws the lens harder than any shell.
  const quake=pulse(t,plan.units,'core',3.1*rate)
  const active=plan.batteries.findLast(b=>t>=b.launch)??plan.batteries[0]
  const next=plan.batteries.find(b=>t<b.launch)
  const battery=next&&(next.launch-t)*rate<.41?next:active
  const dt=(t-battery.launch)*rate
  const charge=smooth((dt+.7)/.7)*(1-smooth(dt/.16))
  return {hit,breach,charge,muzzle,battery:battery.id,shake:sat(hit*.71+breach*.95+muzzle*.3+quake*.9)}
}

const mix=(from,to,u)=>from+(to-from)*u
const sample=()=>({group:new T.Object3D()})

// The view axis stays above the line of fire. Its projection includes the
// perspective depth of the nearest wing, even when the editor docks below.
function formation(actors,t,width,height,yaw,elevation,center,tracked,nose){
  const sy=sin(yaw),cy=cos(yaw),se=sin(elevation),ce=cos(elevation)
  let extent=0
  for(const actor of actors){
    const r=actor.radii
    actor.flight(max(t,actor.unit.arrival),tracked,nose)
    const p=tracked.group.position,x=p.x-center.x,y=p.y-center.y,z=p.z-center.z
    const horizontal=x*cy-z*sy
    const vertical=y*ce-(x*sy+z*cy)*se
    const depth=y*se+(x*sy+z*cy)*ce
    const margin=.36*(depth+r.z*.53)
    const dx=(abs(horizontal)+r.x+1.12)/width
    const dy=(abs(vertical)+max(r.y,r.z*.73)+.71)/height
    extent=max(extent,max(dx,dy)+margin)
  }
  return extent*1.04
}

function midpoint(actors,t){
  const body=sample(),nose=new T.Vector3(),box=new T.Box3()
  for(const actor of actors){
    actor.flight(t,body,nose)
    box.expandByPoint(body.group.position)
  }
  return box.getCenter(new T.Vector3())
}

function sideTripod(actors,duration,tracked,nose){
  const center=new T.Vector3(0,2,0),pitch=.337
  let oldWidth,oldHeight,extent
  return (width,height,range):{eye:number[],aim:number[],roll:number,kick:null,fov:number,take?:string}=>{
    if(width!==oldWidth||height!==oldHeight){
      extent=0
      for(let i=0;i<=36;i++){
        extent=max(extent,formation(actors,duration*i/36,width,height,0,pitch,center,tracked,nose))
      }
      oldWidth=width;oldHeight=height
    }
    const half=extent*range*.01,slope=max(Math.tan(39*PI/360),half/182),dist=half/slope
    return {eye:[0,2+dist*sin(pitch),dist*cos(pitch)],aim:[0,2,0],roll:0,kick:null,fov:Math.atan(slope)*360/PI}
  }
}

// Cast the lens axis in the moving hull's ellipsoid coordinates. A
// circumscribed sphere would push the lens backwards as it passes above
// a flat cruiser, then send it diving forward between two gun decks.
function lensClearance(actors,body,nose,rate){
  const local=new T.Vector3(),ray=new T.Vector3(),q=new T.Quaternion()
  return (t,aim,axis,dist)=>{
    for(const actor of actors){
      const age=(t-actor.unit.destroyed)*rate
      if(t<actor.unit.arrival-.37/rate||age>1.63)continue
      actor.flight(t,body,nose)
      const {position,quaternion}=body.group
      q.copy(quaternion).invert()
      local.subVectors(position,aim).applyQuaternion(q).divide(actor.radii)
      ray.copy(axis).applyQuaternion(q).divide(actor.radii)
      const length=ray.lengthSq()
      const along=local.dot(ray)/length,inverse=Math.sqrt(length)
      const depth=(along-dist)*inverse
      if(depth< -1.32)continue
      const side=Math.sqrt(max(0,local.lengthSq()-along*along*length))
      // Fade only across the ray. A depth fade would interpolate the
      // eye through a small escort approaching the camera from astern.
      // Widen the blend for those fast, narrow silhouettes.
      const narrow=sat(3.34-max(actor.radii.x,actor.radii.z))
      const width=1.24+min(1.13,.77*max(0,depth-1.08))*narrow
      if(side>1.18+width)continue
      const guard=1-smooth((side-1.18)/width)
      dist+=guard*(1-smooth(age/1.63))*(depth+1.32)/inverse
    }
    return dist
  }
}

// Follow an actual muzzle and defender in world space. A short shutter
// lag lets their recoil cross the focal point instead of moving the camera.
function targetTrack(plan,shots,actors){
  const {rate}=plan,{first,last,fast,finish}=shots
  const lead=actors[first.origin],target=actors[first.target],anchor=actors[last]
  const origin=new T.Vector3(),panel=new T.Vector3(),outcome=new T.Vector3()
  const tracked=sample(),nose=new T.Vector3(),reply=finish?.shot
  function aimAt(t,frame,center,aim){
    lead.flight(t-.052/rate,tracked,nose)
    const sweep=(frame.shift-.42)*frame.rake
    origin.copy(tracked.group.position).lerp(nose,mix(sweep,.94,smooth(frame.travel/.36)))
    origin.lerp(center,(1-frame.reach)*.19)
    target.flight(t-.085/rate,tracked,nose)
    panel.copy(tracked.group.position)
    const offset=target.radii.x*(.25+.62*(1-smooth((frame.travel-.68)/.32)))
    panel.lerp(origin,min(.39,offset/max(1,panel.distanceTo(origin))))
    anchor.flight(t-.071/rate,tracked,nose)
    outcome.copy(tracked.group.position)
    if(reply&&frame.finish>0){
      actors[reply.origin].flight(t-.055/rate,tracked,nose)
      const progress=sat((finish.time-t*rate)/(reply.flight*rate+.26))
      const distance=max(1,nose.distanceTo(outcome))
      const pull=.24*anchor.radii.x/distance
      const length=min(.56,23/distance)*smooth(reply.flight*rate/1.32)
      outcome.lerp(nose,min(.64,pull+length*smooth(progress)))
    }
    aim.copy(center).multiplyScalar(frame.wide)
      .addScaledVector(origin,frame.primary*(1-frame.travel))
      .addScaledVector(panel,frame.primary*frame.travel)
      .addScaledVector(outcome,frame.finish)
  }
  function extent(frame,open,width,height){
    const fit=(r,pad)=>max((r.x+pad)/width,(max(r.y,r.z*.68)+pad*.69)/height)
    const deck=max(open*.19,fit(lead.radii,1.16))
    const panel=max(open*.161,fit(target.radii,2.37))
    const end=finish?.loss?max(open*.23,fit(anchor.radii,4.07)):max(open*.19,fit(anchor.radii,2.6))
    const near=mix(mix(open,deck,frame.reach),panel,frame.travel)
    const chase=sin(PI*frame.travel)
    const braking=shots.span*frame.travel*frame.travel*(1-frame.passage)
    const path=near+(open-near)*fast*(chase*chase*(.26+.19*shots.span)+.26*braking)
    return open*(actors.length>2?.8:1)*frame.wide*frame.entry*(1-.24*frame.exit)+path*frame.primary*frame.dolly+end*frame.finish
  }
  return {aimAt,extent}
}

export function orbitCamera(plan,framing,actors,pilots=[]){
  const {duration,config,rate}=plan
  const shots=shotPlan(plan),move=lensMotion(plan,shots),track=targetTrack(plan,shots,actors)
  const tracked=sample(),nose=new T.Vector3()
  const start=midpoint(actors,plan.entry),end=midpoint(actors,duration)
  const center=new T.Vector3(),aim=new T.Vector3(),axis=new T.Vector3(),frame:Partial<Record<'travel'|'exit'|'yaw'|'pitch'|'wave'|'lens'|'aperture'|'jump'|'roll'|'take',number>>={}
  const side=sideTripod(actors,duration,tracked,nose)
  const clearLens=lensClearance(actors,tracked,nose,rate)
  const close=closeShots(plan,shots,pilots),before=new T.Vector3()
  return (t,aspect=1.65)=>{
    const width=max(.225,framing.width*aspect),height=max(.24,framing.height)
    if(framing.mode!=='cinema')return side(width,height,config.cameraRange)
    const sec=t*rate
    shots.at(sec,frame)
    move(sec,frame)
    let half=close(sec,width,height,aim,frame)
    if(!half){
      // A tall screen cannot hold both ends of the volley. After the cut it
      // waits at the target and lets the fire come in.
      if(actors.length>2)frame.travel=mix(frame.travel,.86+.14*frame.travel,tallness({width,height})*smooth((sec-shots.launch)/.19))
      center.lerpVectors(start,end,frame.exit)
      const open=formation(actors,t,width,height,frame.yaw,frame.pitch,center,tracked,nose)
      half=track.extent(frame,open,width,height)
      track.aimAt(t,frame,center,aim)
    }
    half*=config.cameraRange*.01*(1+.075*frame.wave)
    const slope=max(Math.tan(frame.lens*PI/360),half/182)
    const fov=Math.atan(slope)*360/PI
    axis.set(cos(frame.pitch)*sin(frame.yaw),sin(frame.pitch),cos(frame.pitch)*cos(frame.yaw))
    const base=half/slope
    const dist=frame.aperture===1?max(base,frame.jump):
      mix(clearLens(t,aim,axis,base),max(base,frame.jump),frame.aperture)
    axis.multiplyScalar(dist).add(aim)
    if(config.tactic==='belt'){
      // Truck the whole rig around a nearby rock without turning the
      // lens away from the pilot or tilting the horizon.
      before.copy(axis)
      avoidBelt(plan,t,axis,1.3)
      aim.addScaledVector(before.sub(axis),-.78)
    }
    const eye=axis.toArray()
    const shake=impulse(plan,t).shake*(actors.length>2?.47:.79)
    const kick=shake>.001?{
      x:.061*shake*sin(97*sec),y:.069*shake*cos(111*sec),z:.29*shake,
      pitch:shake*.007*cos(45*sec),yaw:shake*.005*sin(35*sec),roll:shake*.68*cos(42*sec)
    }:null
    return {eye,aim:aim.toArray(),fov,roll:frame.roll,kick,take:frame.take??'tracking'}
  }
}
