import * as T from 'three'
import {classes} from '../combat/space/classes.js'
import {jumpDuration,ignitionLead,plumeLead} from './transit.js'
import {clamp,degrees} from './tactics.js'

const {sin,cos,exp,min,max,sqrt}=Math
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
const damp=(a,b,t)=>a+(b-a)*(1-exp(-t))
const spin=new T.Euler(0,0,0,'YXZ')

// Keep the real positions of the nozzles through banking, collisions
// and recoil. The longest plume asks for three quarters of a second.
// Space the samples at high refresh rates, keeping the latest pose exact.
function wake(group){
  const frames=Array.from({length:96},()=>({p:new T.Vector3(),q:new T.Quaternion(),t:-Infinity}))
  let last=0,count=0
  function save(t){
    if(t<frames[last].t)count=0
    const prev=frames[(last+frames.length-1)%frames.length]
    if(count<2||t-prev.t>=1/60){
      last=(last+1)%frames.length
      count=min(count+1,frames.length)
    }
    const frame=frames[last]
    frame.p.copy(group.position)
    frame.q.copy(group.quaternion)
    frame.t=t
  }
  function at(t,p,q){
    let high=frames[last]
    for(let i=1;i<count&&t<high.t;i++){
      const low=frames[(last+frames.length-i)%frames.length]
      if(t>=low.t){
        const u=(t-low.t)/(high.t-low.t)
        p.lerpVectors(low.p,high.p,u)
        q.slerpQuaternions(low.q,high.q,u)
        return
      }
      high=low
    }
    p.copy(high.p)
    q.copy(high.q)
  }
  return {save,at}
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
  const trail=wake(group),arrive=approach(unit,weight)
  let bank=0,kick=0,pressure=0,incline=0,clock=-Infinity,entering=false
  function sample(t,p,q){
    if(entering&&t<0)arrive(t,p,q)
    else trail.at(t,p,q)
  }
  function pose(t,target,dt){
    const speed=clamp(unit.velocity/unit.spec.speed,0,1.42)
    const command=clamp(unit.throttle-speed,0,1)
    const turn=clamp(unit.turn/(unit.spec.turn*degrees),-1,1)
    const cruise=.047+.842*speed+.105*unit.throttle+.17*command+.071*Math.abs(turn)
    const step=t>clock?min(dt,t-clock):0
    if(t<0||!Number.isFinite(clock)||t<clock){
      entering=t<0
      pressure=cruise
      incline=ascent(unit)
      bank=kick=0
    }
    clock=t
    if(t<0)arrive(t,group.position,group.quaternion)
    else{
      // +X is the nose. A positive turn lowers the starboard (+Z)
      // wing. The same helm order banks a fighter faster and farther.
      const lean=turn*clamp(.65/weight,.22,.71)*(.87+.13*min(speed,1))
      bank=damp(bank,lean,step*9.3/weight)
      kick=damp(kick,unit.recoil,step*(unit.recoil>kick?27:9)/weight)
      pressure=damp(pressure,cruise,step*8.6/weight)
      incline=damp(incline,ascent(unit),step*8/weight)
      const pitch=incline+.023*sin(t*.84)-.104*kick/weight+.043*bank*bank
      const lift=target?(unit.y??0):0
      group.position.set(target?unit.x:0,lift+.22*sin(t*.92+unit.id*3.1),target?unit.z:0)
      group.quaternion.setFromEuler(spin.set(bank,-unit.heading,pitch))
    }
    group.updateMatrixWorld()
    trail.save(t)
    // Light the turbine first. Exhaust grows out of the lit nozzle
    // after the crossing wave, then settles to the commanded speed.
    const surge=smooth(-.66,-.32,t)*(1-smooth(-.31,0,t))
    const ramp=target?1:smooth(0,.35,speed)
    const torch=pressure+.19*surge
    const plume=(pressure*1.12+.475*surge)*smooth(-plumeLead,-.32,t)*ramp
    const glow=target&&!unit.id?min(.244,.39*torch):torch
    const ignition=smooth(-ignitionLead,-.43,t)
    model.rig?.steer(turn*ramp,torch*ignition)
    model.power(t,glow*ignition)
    model.thrust.mesh.visible=plume>0
    model.thrust(t,sample,plume)
  }
  return {pose,at:sample}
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
  float slip=.034*u*wave;
  float focus=cos((u-.24)*23.-pressure*1.6-.13*wave);
  float r=abs(trail.y+slip)/max(.37,1.-.52*u-.1*focus);
  float collar=smoothstep(.022,.18,u);
  float end=1.-smoothstep(.41,1.,u);
  float shock=pow(.5+.5*focus,3.);
  float jet=exp(-17.*r*r-2.15*u);
  float stream=exp(-5.3*r*r-1.6*u);
  float core=exp(-62.*r*r-4.9*u);
  float aura=exp(-2.87*r*r-1.57*u)*(1.-smoothstep(.46,.93,r));
  vec3 color=motor.rgb*(.078*aura+.2*stream+jet*(.42+1.09*shock));
  color+=vec3(.62,.85,1.)*core*(.2+.49*shock);
  color*=pressure*min(1.,pressure*3.)*collar*end*(.97+.052*wave);
  gl_FragColor=vec4(color,1.);
}`}
