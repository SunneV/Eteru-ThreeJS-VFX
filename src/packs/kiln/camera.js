// Study rail of the kiln kind: furnace and fire clips.
import {arc,studyLight,studyShots} from '../../engine/lenses.js'

const {min,max,sin,cos,PI}=Math
const tau=2*PI
const ramp=(t,a,b)=>min(1,max(0,(t-a)/(b-a)))
const ease=(t,a,b)=>{const u=ramp(t,a,b);return u*u*(3-2*u)}
const lerp=(a,b,t)=>a+(b-a)*t

function frame(s,p){
  const fire=s.id>=4779
  const centre=[1.93,2.9,2.58,2.42,2.37,2.74,2.46,2.72,2.52,1.43,2.44,2.28][s.variant]
  const flat=s.id===4778||s.id===4782
  const wide=[4775,4777,4781,4784].includes(s.id)
  const q=sin(p*PI)**2
  const aim=centre+sin(p*tau)*(fire?.17:.09)
  const height=flat?.61+.36*q:fire?.19-.082*q:.38-.23*q
  const distance=(wide?14.05:12.41)-q*(fire?1.36:1.59)
  const angle=s.loop?.46*sin(tau*p):lerp(-.52,.62,ease(p,0,1))
  const hit=s.id===4776?.93*ease(p,.48,.64)*(1-ease(p,.64,.78)):0
  return arc(aim,height,distance-hit*2.7,angle,37.5,.015*sin(tau*p),hit*.35)
}
function lamp(s,p){
  const t=p*s.duration
  return studyLight(s,p,s.id<4779?1.72:1.08,(s.id<4779?25:16)*(1+.086*sin(t*9.74)+.069*cos(t*7.19)))
}
export const kilnCamera={story:true,study:true,rail:true,shots:studyShots,frame,light:lamp}
