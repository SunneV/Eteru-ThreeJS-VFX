import {Vector3} from 'three'
import {classes} from '../combat/space/classes.js'
import {fighterClass,reflectionPoint} from './discharge.js'
import {clamp,facing,sectorAngle} from './tactics.js'

const local=new Vector3()

// The hit origin is the firing end of the ray. Reuse the shield's
// ellipsoid to locate its other end, even after the attacker has moved.
function contact(unit,event){
  if(event.deflection)return event.deflection
  const {origin,side}=event
  if(origin&&(!Number.isInteger(side)||facing(unit,origin)===side))return reflectionPoint(unit,origin)
  if(!Number.isInteger(side))return unit
  const angle=unit.heading+side*sectorAngle
  return reflectionPoint(unit,local.set(unit.x+Math.cos(angle),unit.y,unit.z+Math.sin(angle)))
}

function panAt(lens,point,listener,cockpit){
  const camera=lens?.camera
  const dx=point.x-listener.x,dy=(point.y??0)-listener.y,dz=point.z-listener.z
  let lateral,screen
  if(camera){
    const right=camera.matrixWorld.elements
    lateral=dx*right[0]+dy*right[1]+dz*right[2]
    local.set(point.x,point.y??0,point.z).applyMatrix4(camera.matrixWorldInverse)
    // A projection through the rear hemisphere would swap the speakers.
    screen=local.z<-camera.near?local.applyMatrix4(camera.projectionMatrix).x
      :local.x/Math.max(.01,Math.hypot(local.x,local.z))
  }else{
    const yaw=lens?.yaw??-Math.PI/2-listener.heading
    lateral=dx*Math.cos(yaw)-dz*Math.sin(yaw)
    screen=lateral*.03
  }
  // Give local ports a wider stereo image than their few pixels on
  // screen. In the tactical and cinematic views follow the actual cut.
  const side=clamp(lateral/listener.radius,-1,1)
  return cockpit ? .68*side+.2*clamp(screen,-1,1) : clamp(screen,-.88,.88)
}

export function spatialCue(lens,battle,event){
  const firing=event.type==='shot'||event.type==='launch'||event.type==='flak'
  const id=firing?event.source:event.target
  const actor=battle.units[id],pilot=battle.units[0]
  const hit=event.type==='hit'
  const point=hit?contact(actor,event):event.point??(firing?event.origin??actor:actor)
  const cockpit=lens?.chasing!==false&&(!battle.done||hit||firing)
  const listener=cockpit?pilot:lens?.camera?.position??pilot
  const distance=Math.hypot(point.x-listener.x,(point.y??0)-listener.y,point.z-listener.z)
  const range=Math.max(0,distance-(cockpit?pilot.radius:12))
  const pan=panAt(lens,point,pilot,cockpit&&!id&&!event.wing)
  const key=event.wing?fighterClass(actor.key):actor.key
  const size=event.magnitude??1
  let power=(event.power??1)*Math.sqrt(size)
  if(hit){
    const energy=(event.damage??0)+.72*(event.absorbed??0)
    power*=.66+.34*clamp(energy/22,0,1)
  }
  power/=1+(range/54)**2
  return {pan,enemy:!!id,weapon:event.weapon,power,mass:classes[key].mass*size}
}
