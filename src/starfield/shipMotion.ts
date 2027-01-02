import * as T from 'three'
import {classes} from '../combat/space/classes.js'
import {jumpDuration,ignitionLead,plumeLead} from './transit.js'
import {clamp,degrees} from './tactics.js'
import {hullResponse} from './hullResponse.js'

const {sin,cos,exp,min,max,sqrt}=Math
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
const damp=(a,b,t)=>a+(b-a)*(1-exp(-t))
const spin=new T.Euler(0,0,0,'YXZ')

// Keep the real positions of the nozzles through banking, collisions
// and recoil. The longest plume asks for three quarters of a second.
// Space the samples at high refresh rates, keeping the latest pose exact.
export function wake(group,capacity=96){
  const frames=Array.from({length:capacity},()=>({p:new T.Vector3(),q:new T.Quaternion(),t:-Infinity}))
  let last=0,count=0,cursor=0
  function clear(){count=cursor=0}
  function save(t){
    if(t<frames[last].t)clear()
    cursor=0
    const prev=frames[(last+frames.length-1)%frames.length]
    if(!count||(t>frames[last].t&&(count<2||t-prev.t>=1/60))){
      last=(last+1)%frames.length
      count=min(count+1,frames.length)
    }
    const frame=frames[last]
    frame.p.copy(group.position)
    frame.q.copy(group.quaternion)
    frame.t=t
  }
  function at(t,p,q){
    // Exhaust walks backward from the nozzle. Reuse its last interval.
    let high=frames[(last+capacity-cursor)%capacity]
    if(t>high.t){cursor=0;high=frames[last]}
    while(cursor+1<count&&t<high.t){
      const low=frames[(last+capacity-cursor-1)%capacity]
      if(t>=low.t){
        const u=(t-low.t)/(high.t-low.t)
        p.lerpVectors(low.p,high.p,u)
        q.slerpQuaternions(low.q,high.q,u)
        return
      }
      cursor++
      high=low
    }
    p.copy(high.p)
    q.copy(high.q)
  }
  return {save,at,clear}
}

// Negative times belong to arrival only. The last derivative of the
// glide is the pilot's actual launch velocity. A replay therefore has
// the same attitude even when the frame crossing zero is late.
const ascent=unit=>.173*Math.atan2(unit.climb??0,max(.65,unit.velocity))

function approach(unit,weight){
  const {x,y=0,z,heading,velocity,radius,id,climb=0}=unit
  const incline=ascent(unit)
  const forward=cos(heading),right=sin(heading)
  const coast=min(.29,.26*radius/max(.01,velocity))
  const span=.68*radius-coast*velocity
  const side=id%2?-1:1
  return (time,p,q)=>{
    const rush=smooth(.14,jumpDuration,-time)
    const brake=smooth(-1.32,-.82,time)*(1-smooth(-.8,-.25,time))
    const driftTime=coast*(1-exp(time/coast))
    const offset=-span*rush-velocity*driftTime
    const drift=side*radius*(.07*rush-.016*brake)
    const heave=.22*sin(.92*time+3.1*id)+min(.42,radius*.068)*(rush-.34*brake)
    const bank=side*(.205*rush-.083*brake)/weight
    p.set(x+forward*offset-right*drift,y-climb*driftTime+heave,z+right*offset+forward*drift)
    q.setFromEuler(spin.set(bank,-heading,incline+.023*sin(time*.84)+.038*rush-.042*brake))
  }
}

export function shipMotion(model,unit){
  const {group}=model
  const weight=sqrt(classes[unit.key].mass)
  // Dense nozzle banks overlap in the stern view. Keep their combined
  // additive core from obscuring the independently lit turbine rims.
  const plumeScale=1.12/sqrt(max(1,(model.jets?.length??1)/7))
  const trail=wake(group),arrive=approach(unit,weight)
  const hull=hullResponse(group,unit,weight)
  let pressure=0,previousSpeed=0,clock=-Infinity,entering=false
  function sample(t,p,q){
    if(entering&&t<0)arrive(t,p,q)
    else trail.at(t,p,q)
  }
  function pose(t,target,dt){
    const speed=clamp(unit.velocity/unit.spec.speed,0,1.42)
    const command=clamp(unit.throttle-speed,-1,1)
    const turn=clamp(unit.turn/(unit.spec.turn*degrees),-1,1)
    const cruise=.047+.842*speed+.105*unit.throttle+.17*command+.071*Math.abs(turn)
    const step=t>clock?min(dt,t-clock):0
    if(t<0||!Number.isFinite(clock)||t<clock){
      entering=t<0
      pressure=cruise
      previousSpeed=speed
      hull.reset(ascent(unit))
    }
    clock=t
    if(t<0)arrive(t,group.position,group.quaternion)
    else{
      // +X is the nose. A positive turn lowers the starboard (+Z)
      // wing. The same helm order banks a fighter faster and farther.
      const lean=turn*clamp(.65/weight,.22,.71)*(.87+.13*min(speed,1))
      // Velocity reports routing, damage and braking. A damaged drive
      // at a steady speed must not hold the nose up at full throttle.
      const acceleration=step>0?clamp((speed-previousSpeed)*.75/step,-1,1):0
      previousSpeed=speed
      const angle=hull.step(min(t,step),lean,ascent(unit)+.087*acceleration/weight)
      pressure=damp(pressure,cruise,step*(cruise>pressure?10.3:6.4)/weight)
      const pitch=angle.z+.023*sin(t*.84)+.043*angle.x*angle.x
      const lift=target?(unit.y??0):0
      group.position.set(target?unit.x:0,lift+.22*sin(t*.92+unit.id*3.1),target?unit.z:0)
      group.quaternion.setFromEuler(spin.set(angle.x,angle.y-unit.heading,pitch))
    }
    group.updateMatrixWorld()
    trail.save(t)
    // Light the turbine first. Exhaust grows out of the lit nozzle
    // after the crossing wave, then settles to the commanded speed.
    const surge=smooth(-.66,-.32,t)*(1-smooth(-.31,0,t))
    const boost=target?1:unit.departureGain??1
    const ramp=target?1:smooth(0,.35,speed)*boost
    const torch=pressure+.19*surge
    const plume=(pressure*plumeScale+.475*surge)*smooth(-plumeLead,-.32,t)*ramp
    const glow=target&&!unit.id?min(.244,.39*torch):torch
    const ignition=smooth(-ignitionLead,-.43,t)
    model.rig?.steer(turn*ramp,torch*ignition,step)
    model.power(t,glow*ignition*boost)
    model.thrust.mesh.visible=plume>0
    model.thrust(t,sample,plume)
  }
  return {pose,at:sample,impulse:hull.impulse}
}

// Seen end-on, the first row of a plume can cover the entire nozzle.
// Start its halo beyond the throat and leave the turbine to light itself.
export const sternTorch={name:'Ion exhaust',reach:10.45,history:.265,spread:1.99,fragment:`
varying vec2 trail;
varying vec4 motor;
uniform float time;
void main(){
  float u=trail.x;
  float pressure=clamp(motor.w,0.,1.4);
  float wave=sin(21.*u-12.*time)+.35*cos(41.*u-18.*time);
  float slip=.038*u*wave;
  float focus=cos((u-.24)*24.-pressure*1.6-.13*wave);
  float r=abs(trail.y+slip)/max(.37,1.-.52*u-.16*focus);
  float collar=smoothstep(.022,.18,u);
  float end=1.-smoothstep(.41,1.,u);
  float shock=smoothstep(.33,1.,focus);
  float jet=exp(-21.*r*r-2.15*u);
  float wall=r-.28;
  float lip=exp(-570.*wall*wall-4.3*u);
  float core=exp(-90.*r*r-4.9*u);
  float aura=exp(-4.75*r*r-1.6*u)*(1.-smoothstep(.46,.93,r));
  vec3 color=motor.rgb*(.21*aura+.36*lip+jet*(.51+1.15*shock));
  color+=vec3(.62,.85,1.)*core*(.4+.68*shock);
  color*=pressure*min(1.,pressure*3.)*collar*end*(.97+.052*wave);
  gl_FragColor=vec4(color,1.);
}`}
