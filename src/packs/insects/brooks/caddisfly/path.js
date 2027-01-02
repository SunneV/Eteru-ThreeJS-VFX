import {bell,clamp,mix,smooth,stepPhase} from '../../../../shared/meadow/motion.js'
import {water,cues} from '../scores.js'

const {gather,load,pick,hit}=cues.caddisfly
export const grains=[
  {pick,hit,x:.454,z:.173,size:.088,rim:2.241},
  {pick:8.058,hit:8.913,x:.338,z:.362,size:.064,rim:1.647}
]
const route=[[-1.177,.017],[-.493,-.043],[-.831,.238],[-.116,.018],[1.119,-.274]]
const feet=[[.439,.318],[.012,.471],[-.331,.489]]
export function height(x,z){
  return water+.047*Math.sin(1.81*x+.97*z)+.039*Math.cos(2.417*z-.747*x)
    +.021*Math.sin(4.341*x+2.617*z)
}
const handoff=(grains[0].hit+grains[1].pick)*.5
function reach(k,t){
  const {pick,hit}=grains[k]
  return smooth(pick-.319,pick,t)*(1-smooth(hit+.081,hit+.349,t))
}

export function path(p,power){
  const steps=[p.steps,3,p.steps+1]
  function pace(t,f){
    const shift=.54*(1-p.rhythm)
    const start=t<3.68,build=t<9.36
    f.gait=start?steps[0]*smooth(gather-.843+shift,3.051,t):
      build?steps[1]*smooth(4.031,load-.284+shift,t):steps[2]*smooth(9.378,12.741+shift,t)
    f.segment=start?0:build?1:2
    const ebb=.072*bell((t-3.93)*6.71)
    const pressure=clamp(smooth(3.149,3.68,t)-ebb)
    f.slide=pressure
    f.current=(.633+.367*power)*bell((t-3.457)*3.63)
    f.walk=f.gait/steps[f.segment]
    const stride=Math.sin(6.28318530718*f.gait)
    f.step=stride
    f.pull=smooth(pick+.224,hit-.072,t)*(1-smooth(hit+.106,hit+.488,t))
      +.614*smooth(8.17,8.739,t)*(1-smooth(8.951,9.378,t))
    f.stone=t<handoff?0:1
    f.take=reach(f.stone,t)
  }

  // The flow shifts the whole tripod before the rear foot catches a rock.
  // At every other time only a leg in its swing phase can move its anchor.
  function point(out,f,row=0,side=0){
    const {segment,gait,walk,slide}=f
    const offset=segment===0?0:segment+1
    const a=route[offset],b=route[offset+1]
    const swing=side?stepPhase(gait,row,side):0
    const q=side?(Math.floor(gait)+swing)/steps[segment]:walk
    const dx=route[2][0]-route[1][0],dz=route[2][1]-route[1][1]
    const drift=slide-(segment>0?1:0)
    let x=mix(a[0],b[0],q)+drift*dx
    let z=(mix(a[1],b[1],q)+drift*dz)*p.path
    if(side){
      x+=feet[row][0]*p.size
      z+=side*feet[row][1]*p.size
    }
    const raise=side?Math.sin(swing*Math.PI)*(.094+.019*row):0
    const support=side===1&&row===2&&segment<2?.091*slide*(1-smooth(.011,.096,q)*Number(segment>0)):0
    return out.set(x,height(x,z)+raise+support,z)
  }

  function rock(out){
    const x=route[2][0]+feet[2][0]*p.size,z=route[2][1]*p.path+feet[2][1]*p.size
    return out.set(x,height(x,z)-.06,z)
  }
  return {pace,point,rock}
}
