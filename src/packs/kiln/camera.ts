// Study rail of the kiln kind: furnace and fire clips.
import {studyLight,studyShots} from '../../engine/lenses.js'
import {orbitFrame,setFrameMotion} from '../../engine/cameraFrames.js'

const {min,max,sin,cos,PI}=Math
const tau=2*PI
const ramp=(t,a,b)=>min(1,max(0,(t-a)/(b-a)))
const ease=(t,a,b)=>{const u=ramp(t,a,b);return u*u*(3-2*u)}
const lerp=(a,b,t)=>a+(b-a)*t

function frame(s,p){
  const prof=s.shotProfile??{}
  const fire=Boolean(prof.fire)
  const centre=prof.centre??2.4
  const flat=Boolean(prof.flat)
  const wide=Boolean(prof.wide)
  const q=sin(p*PI)**2
  const aim=centre+sin(p*tau)*(fire?.17:.09)
  const height=flat?.61+.36*q:fire?.19-.082*q:.38-.23*q
  const distance=(wide?14.05:12.41)-q*(fire?1.36:1.59)
  const angle=s.loop?.46*sin(tau*p):lerp(-.52,.62,ease(p,0,1))
  const hit=(prof.hit??0)*ease(p,.48,.64)*(1-ease(p,.64,.78))
  const view=orbitFrame(aim,height,distance-hit*2.7,angle,37.5)
  return setFrameMotion(view,.015*sin(tau*p),hit*.35)
}
function lamp(s,p){
  const prof=s.shotProfile??{}
  const t=p*s.duration
  return studyLight(s,p,prof.lightY??1.08,(prof.lightPower??16)*(1+.086*sin(t*9.74)+.069*cos(t*7.19)))
}
export const kilnCamera={story:true,study:true,rail:true,shots:studyShots,frame,light:lamp}
