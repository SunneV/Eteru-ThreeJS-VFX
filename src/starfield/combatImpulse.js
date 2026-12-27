import {Euler,Quaternion,Vector3} from 'three'
import {classes} from '../combat/space/classes.js'
import {barrelProfile} from './discharge.js'
import {angularSpring} from './hullResponse.js'
import {shieldTint} from './shieldStyle.js'
import {clamp} from './tactics.js'

// Project a world-space impulse into the current view. An axial blow
// pitches the lens, a broadside rolls it slightly towards the hit.
export function lensResponse(camera){
  const spring=angularSpring(13.5,33)
  const axis=new Vector3(),tilt=new Euler(),rotation=new Quaternion()
  let left=0
  function reset(){
    spring.reset()
    left=0
  }
  function shake(power,direction){
    if(!(power>0))return
    if(direction)axis.copy(direction).transformDirection(camera.matrixWorldInverse)
    else axis.set(0,0,1)
    const {rate}=spring
    const kick=.37*power
    rate.x+=kick*(.91*axis.z-.36*axis.y)
    rate.y-=kick*axis.x
    rate.z-=kick*axis.x*.38
    rate.clampLength(0,.41)
    left=.74
  }
  function apply(dt){
    if(!left)return
    left=Math.max(0,left-dt)
    if(!left)return reset()
    // Keep an entire salvo within roughly one percent of screen height
    // even during an optical zoom. The director resets lookAt each frame.
    const angle=spring.step(dt)
    const scale=3/camera.projectionMatrix.elements[5]
    const gain=scale*Math.min(1,.0066/Math.max(1e-8,angle.length()))
    tilt.set(angle.x*gain,angle.y*gain,angle.z*gain)
    camera.quaternion.multiply(rotation.setFromEuler(tilt))
  }
  return {shake,apply,reset}
}

// Reuse the stage light. The hottest remaining flash wins, so a light
// battery at the end of a salvo cannot erase an earlier shield breach.
export function combatImpulse(lens,flash,dust){
  const direction=new Vector3(),point=new Vector3()
  const {camera}=lens
  function illuminate(site,tint,intensity,time,power){
    if(intensity<flash.intensity)return
    flash.position.copy(site)
    flash.color.set(tint)
    flash.intensity=intensity
    dust.pulse(flash.position,flash.color,time,power)
  }
  function aboard(actor,power){
    const mass=classes[actor.unit.key].mass
    const distance=camera.position.distanceTo(actor.group.position)
    const zoom=clamp(9.5*actor.radii.length()/Math.max(1,distance),.32,1)
    lens.shake(power*Math.sqrt(zoom)/Math.cbrt(mass),direction)
  }
  function shock(site,power){
    direction.subVectors(camera.position,site)
    const falloff=1/(1+direction.lengthSq()/1600)
    lens.shake(power*falloff,direction)
  }
  function shot(event,actor,muzzle,mark){
    const gun=barrelProfile[event.weapon]
    if(!gun||event.wing||event.ricochet)return
    const thrust=Math.sqrt((event.power??1)*(event.magnitude??1))
    const recoil=gun.kick*thrust
    illuminate(muzzle,gun.tint,(7+110*gun.kick)*thrust,event.time,1.35*recoil)
    if(actor.unit.id)return
    direction.set(muzzle.x-mark.x,muzzle.y-(mark.y??0),muzzle.z-mark.z)
    aboard(actor,3.8*recoil)
  }
  function hit(event,actor,origin,site){
    const shield=event.shield&&!event.broken
    const power=event.broken?1:shield?.13+Math.min(.13,(event.absorbed??0)*.003):
      .43+Math.min(.45,(event.damage??0)*.012)
    if(site)point.copy(site.point).addScaledVector(site.normal,.58)
    else point.copy(actor.group.position)
    illuminate(point,shield?shieldTint(actor):'#ffb357',84*power,event.time,1.6*power)
    if(!actor.unit.id){
      const from=site?.point??actor.group.position
      direction.set(from.x-origin.x,from.y-(origin.y??0),from.z-origin.z)
      aboard(actor,power)
    }else if(event.broken)shock(point,.36)
  }
  function reactor(event,actor){
    const power=event.capital?1.32:.92
    point.copy(actor.group.position)
    point.y+=actor.radii.y
    illuminate(point,'#ffb357',127*power,event.time,1.6*power)
    shock(point,power)
  }
  function rock(event,actor){
    const ram=event.type==='collision'
    const tint=ram&&event.shield&&!event.breach?shieldTint(actor):barrelProfile[event.weapon]?.tint??'#ff9b40'
    const power=event.magnitude??1
    illuminate(event.point,tint,(event.broken?71:31)*power,event.time,event.broken?.68:.27)
    if(ram&&!event.target){
      direction.copy(event.normal)
      aboard(actor,.82*power)
    }
  }
  return {shot,hit,reactor,rock}
}
