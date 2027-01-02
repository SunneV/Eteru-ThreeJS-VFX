import {clamp,mix,smooth,stepPhase} from '../../../../shared/meadow/motion.js'
import {cues,water} from '../scores.js'

const {leap,hit,hop,settle}=cues.snowflea
const stance=[[.891,.561],[-.038,.929],[-.976,1.076]]
export const flights=[[leap,hit],[hop,settle]]
const ground=[[-2.131,.144],[-1.28,.018],[.974,.196],[1.317,.067],[1.974,-.214],[2.238,-.277]]
const walks=[[1.03,3.353],[7.019,8.314],[10.61,11.774]]

export function height(x,z){
  return water+.053*Math.sin(x*1.76+z*.743)+.039*Math.cos(z*2.88-x*1.817)+.019*Math.sin(x*4.52+z*2.31)
}

export function travel(p,power){
  const mass=.669+.331*p.load*power,steps=[p.steps,2,1]
  function pace(t,k){
    const [start,end]=walks[k]
    return steps[k]*smooth(start+(1-p.rhythm)*.4,end,t)
  }
  function arc(t){
    const [start,end]=flights[t<(hit+hop)*.5?0:1]
    return 1-2*clamp((t-start)/(end-start))
  }
  function phase(t,f){
    const k=t<hit?0:t<settle?1:2
    const i=t<(hit+hop)*.5?0:1
    const [start,end]=flights[i]
    const len=end-start,u=clamp((t-start)/len)
    const advance=.153/len,release=.206+.052*i
    const pull=smooth(start-.773+release*i,start-release,t)
    const extend=smooth(start-release,start,t)
    const airborne=t>start&&t<end
    const drive=ground[2+2*i][0]-ground[1+2*i][0]
    const rise=4*u*(1-u)*.751*len*len/Math.sqrt(mass)
    const push=clamp((t-start+release)/release)
    const cushion=clamp((t-end)/(.181+.038*i))
    f.walk=pace(t,k)
    const a=ground[k*2],b=ground[k*2+1]
    const stride=f.walk/steps[k]
    f.x=mix(a[0],b[0],stride)
    f.z=p.path*mix(a[1],b[1],stride)
    const offset=drive*advance*.5
    if(airborne){
      f.x=mix(ground[1+2*i][0]+offset,ground[2+2*i][0]-offset,u)
      f.z=p.path*mix(ground[1+2*i][1],ground[2+2*i][1],u)
    }else if(t<=start){
      f.x+=(-.061*pull*(1-extend)+offset*push*push)
    }else f.x-=offset*(1-cushion)**2
    f.gather=pull*(1-extend)
    f.release=extend*(1-smooth(start,start+.28,t))
    f.rise=rise
    f.tuck=Math.sin(u*Math.PI)**1.39
    f.landing=smooth(end-.29,end,t)*(1-smooth(end,end+.26,t))
    const low=.226*mass
    const recover=Math.max(0,t-end-.181-.038*i)
    const returnSwing=-low*(1+11.82*recover)*Math.exp(-11.82*recover)*Math.cos(11.57*recover)
    f.bend=t<=start?-low*pull+(.207+low)*push*push:airborne?.207:
      returnSwing+(.207+low)*(1-cushion)**2
    f.floor=height(f.x,f.z)
    if(airborne){
      const a=ground[1+i*2],b=ground[2+i*2]
      f.floor=mix(height(a[0]+offset,p.path*a[1]),height(b[0]-offset,p.path*b[1]),u)
    }
    f.still=pull*(1-smooth(end+.161,end+.541,t))
    f.swing=Math.sin(Math.PI*2*f.walk)
  }

  // Steps have a fixed footprint in world space. Only the swinging tripod
  // changes its anchor. Propulsive toes hold their prints until takeoff.
  function toe(out,t,pair,side){
    const k=t<hit?0:t<settle?1:2
    const i=t<(hit+hop)*.5?0:1,[start,end]=flights[i]
    const u=clamp((t-start)/(end-start)),a=ground[k*2],b=ground[k*2+1]
    const walk=pace(t,k),q=stepPhase(walk,pair,side)
    const stride=(Math.floor(walk)+q)/steps[k]
    let x=mix(a[0],b[0],stride),z=mix(a[1],b[1],stride)
    let up=Math.sin(q*Math.PI)*(.142+.018*pair)
    if(t>start&&t<end){
      const blend=smooth(0,1,u)
      x=mix(ground[1+2*i][0],ground[2+2*i][0],blend)
      z=mix(ground[1+2*i][1],ground[2+2*i][1],blend)
      const reach=Math.sin(u*Math.PI)
      // The front claws reach down first. Middle and hind pairs trail
      // the thrust and fold more tightly as the abdomen clears the snow.
      const close=reach**2*(1+.075*side*Math.sin(p.pattern+pair))
      const trail=close*(1-2*u)
      x-=reach*(.104+.128*pair)+trail*(.146+.194*pair)-close*.145*(1-pair)
      z-=side*(reach*.203+close*(.164-.038*pair)+.21*trail)
      const lift=.751*(end-start)**2/Math.sqrt(mass)
      up=4*u*(1-u)*(lift+.117+.027*pair)+close*(reach*(.211+.138*pair)+trail*.396)
    }
    if(pair===0)up+=.212*smooth(start-.313,start-.027,t)*(1-smooth(start+.034,start+.351,t))
    const [dx,dz]=stance[pair]
    const offset=Math.sin(11.57*x+7.82*z+p.pattern+1.96*pair+side*.943)
    x+=dx*p.span*p.size+.028*offset
    z=z*p.path+side*dz*p.span*p.size+.067*offset
    return out.set(x,height(x,z)+up-.013,z)
  }

  // Inverse smoothstep gives the instant each foot reaches a new print.
  const stamps=[0,hit,settle].map(at=>[at,0,6])
  for(let k=0;k<3;k++){
    const [from,end]=walks[k],start=from+(1-p.rhythm)*.4
    for(let i=0;i<steps[k];i++)for(let tripod=0;tripod<2;tripod++){
      const target=(i+.445+.5*tripod)/steps[k]
      const q=.5-Math.sin(Math.asin(1-2*target)/3)
      stamps.push([mix(start,end,q),tripod,3])
    }
  }
  return {phase,toe,stamps,arc}
}
