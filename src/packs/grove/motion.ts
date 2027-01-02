import {CYCLE} from './species.js'

// One ten-second breath of wind: a gust leans the plant, the crown follows
// the stem with a delay, then everything springs back past its rest pose.
// Every value is a pure function of time, so the timeline can be scrubbed.
const smooth=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const wrap=t=>((t%CYCLE)+CYCLE)%CYCLE

export const gustAt=t=>smooth(t,1.4,2.75)*(1-smooth(t,4.1,6.8))
function spring(t,[from,decay,rate,rise,fall,end,power]){
  const age=Math.max(0,t-from)
  return Math.exp(-age*decay)*Math.sin(age*rate)*smooth(t,from,rise)*(1-smooth(t,fall,end))*power
}
export function leanAt({ambient,gust,rebound},t){
  return Math.sin(t/CYCLE*Math.PI*2)*ambient+gustAt(t)*gust+spring(t,rebound)
}
export function sampleMotion(motion,seconds,lag,out:Partial<Record<'time'|'gust'|'stem'|'crown'|'droop'|'flutter',number>>={}){
  const time=wrap(seconds),late=wrap(time-motion.lag*lag),gust=gustAt(time)
  const stem=leanAt(motion,time),crown=leanAt(motion,late)*motion.crown
  const [rest,lively,whip]=motion.flutter
  out.time=time
  out.gust=gust
  out.stem=stem
  out.crown=crown
  out.droop=motion.droop?gustAt(late)*motion.droop[0]+spring(late,motion.droop.slice(1)):0
  out.flutter=rest+gust*lively+Math.abs(crown-stem)*whip
  return out
}
