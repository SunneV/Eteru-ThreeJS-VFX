import {classes} from '../combat/space/classes.js'

const {sin,cos,hypot,max,min}=Math

// A vertical spine hides the main battery from directly astern.
// Determine the correction from the silhouette, never a weapon switch
// or a target crossing the centerline.
export function sternSpine(heightToLength){
  const u=min(1,max(0,(heightToLength-1)*2))
  return u*u*(3-2*u)
}

// Fit all live hulls inside the playable rectangle at the tactical pitch.
// Near-side ships need a longer boom than a flat overhead fit suggests.
export function groupShot(units,focus,tilt,width,height,screenHeight){
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
  for(const ship of units){
    if(!ship.hp)continue
    const radius=ship.radius+1.6
    x0=min(x0,ship.x-radius)
    x1=max(x1,ship.x+radius)
    z0=min(z0,ship.z-radius)
    z1=max(z1,ship.z+radius)
  }
  focus.set((x0+x1)/2,0,(z0+z1)/2)
  const scale=screenHeight/Math.tan(Math.PI/10)
  const spanX=scale/max(110,width-38),spanY=scale/max(100,height-64)
  const c=cos(tilt),s=sin(tilt)
  let range=17
  for(const unit of units){
    if(!unit.hp)continue
    const radius=unit.radius+1.6
    const tall=classes[unit.key].radii[1]
    const depth=unit.z-focus.z
    const side=(Math.abs(unit.x-focus.x)+radius)*spanX
    const extent=max(radius*s,hypot(radius*.87*s,tall*c))
    const vertical=(Math.abs(depth*s-unit.y*c)+extent)*spanY
    range=max(range,max(vertical,side)+depth*c+unit.y*s+radius*.53)
  }
  return range
}

// Keep screen direction across a changing angle. Three complementary
// passes read as a pursuit, a low broadside and a rising reverse shot.
export function actionShot(time){
  const phase=time%24
  if(phase<8)return {yaw:-.32+.094*phase,tilt:.21+.33*sin(phase*.31),take:0}
  if(phase<16)return {yaw:.93-.073*(phase-8),tilt:.085+.15*sin((phase-8)*.41),take:1}
  return {yaw:-.84+.112*(phase-16),tilt:.27+.31*sin((phase-16)*.36),take:2}
}

// Keep a well framed pursuit. Cut on the hit if a stern gun, a wing
// or a long-range weapon finished the fight away from the pilot's view.
export function needsInsert(wreck,position,screen,width,height){
  if(!screen.visible||screen.x<.18*width||screen.x>.82*width||
    screen.y<.14*height||screen.y>.61*height)return true
  const distance=hypot(position.x-wreck.x,position.y-wreck.y,position.z-wreck.z)
  const size=max(...classes[wreck.key].radii)*height/min(width,height)
  return distance>size*10.4||distance<size*2.9
}

// Look past the breaking hull towards the firing ship. Hold one side
// of the line of fire and let the reactor pulse motivate the pullback.
export function wreckShot(wreck,other,time,focus){
  const age=max(0,time-wreck.deadAt)
  const flare=time-(wreck.flashAt??wreck.deadAt+.92)
  const out=min(1,max(0,(flare+.31)/1.49))
  const pull=out*out*(3-2*out)
  const drift=age*.35
  focus.set(wreck.x+cos(wreck.heading)*wreck.velocity*drift,
    wreck.y+(wreck.climb??0)*drift,wreck.z+sin(wreck.heading)*wreck.velocity*drift)
  const axis=Math.atan2(wreck.x-other.x,wreck.z-other.z)
  const hand=sin(axis+other.heading+Math.PI*.5)<0?-1:1
  const yaw=axis+hand*(.44+.23*(1-Math.exp(-age*.91))+.09*pull)
  const tilt=.17+.048*age+.07*pull
  const size=max(...classes[wreck.key].radii)
  return {yaw,tilt,range:max(10,size*3.94)*(1+.37*pull)}
}
