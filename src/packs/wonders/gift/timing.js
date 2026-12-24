import {wonders} from '../list.js'

// Moments of a gift in seconds. Every wonder strikes at the same one, however
// long its own story is.
export const LAND=.34,OPEN=1.5,BLOW=5.6,ASH=10.1,LAST=11.6

const FIRST=.3,RUN=4
export const inside=wonders.filter(w=>!w.flight)
// `chosen` 0 leaves the choice to the seed, 1 is the first wonder of the list.
export const wonderIn=(chosen,own)=>inside[chosen>0?Math.min(inside.length,chosen)-1:own%inside.length]

// Seconds of a gift to seconds of the wonder in it: two parabolas and a cubic
// that meet at the blow with the same speed, never backwards.
const between=(t,a,b,from,to,m0,m1)=>{
  const h=b-a,u=Math.min(1,Math.max(0,(t-a)/h)),v=1-u
  return from*v*v*(1+2*u)+to*u*u*(3-2*u)+h*u*v*(m0*v-m1*u)
}
export function wayInto(wonder){
  const [blow]=[...wonder.hits].sort((a,b)=>b[1]-a[1])[0],from=Math.max(FIRST,blow-RUN)
  const before=(blow-from)/(BLOW-OPEN),after=(wonder.duration-blow)/(LAST-BLOW),speed=Math.min(1,before*1.8,after*1.3)
  return t=>t<BLOW?between(t,OPEN,BLOW,from,blow,Math.max(.05,2*before-speed),speed)
    :between(t,BLOW,LAST,blow,wonder.duration,speed,Math.max(.05,2*after-speed))
}
