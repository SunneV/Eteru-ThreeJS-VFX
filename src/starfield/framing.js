import {classes} from '../combat/space/classes.js'

const {sin,cos,hypot,max,min}=Math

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
