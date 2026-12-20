import {centerAt} from './motion.js'

const {sin,cos,PI}=Math,tau=PI*2
let previous

// A salt belongs to the active preview. The crack angles and hash samples
// are independent of playback, including seeks back across the impact.
export function pattern(seed){
  const salt=(seed%311)*.43
  if(previous?.salt===salt)return previous
  const samples=[]
  function random(i){
    if(samples[i]!==undefined)return samples[i]
    const x=sin(i*17.73+salt)*8234.82,value=x-Math.floor(x)
    if(i>=0&&i<2048)samples[i]=value
    return value
  }
  return previous={salt,random,rail:new Float64Array(86*4),point:[]}
}

function cracks(random){
  const paths=[]
  for(let j=0;j<29;j++){
    const a=tau*random(j+23),reach=2+random(j)*4
    const points=new Float64Array(28)
    for(let k=1;k<=14;k++){
      const theta=a+.29*(random(k+j*27)-.5)
      points[2*k-2]=cos(theta);points[2*k-1]=sin(theta)
    }
    paths.push({reach,points})
  }
  return paths
}

export function faults(ctx,front,cache){
  const paths=cache.paths??=cracks(cache.random)
  ctx.beginPath()
  for(const {reach,points} of paths){
    const d=Math.min(front,reach)
    ctx.moveTo(0,.1)
    for(let k=1;k<=14;k++)ctx.lineTo(d*k/14*points[k*2-2],.1+.19*d*k/14*points[k*2-1])
  }
}

// All strands use the same sampled spine and spread. Only the azimuth
// varies between lanes. Keep intermediate values at full JS precision.
export function flightRail(s,progress,t,steps,cache){
  const {rail,point}=cache,form=s.cine.form
  for(let j=0;j<=steps;j++){
    const d=progress*j/steps,k=j*4
    const [x,y,z]=centerAt(s,d,point),wave=sin(PI*d)
    rail[k]=x;rail[k+1]=y-z*.094;rail[k+2]=d
    switch(form){
      case 1:rail[k+3]=1.81*wave+.03;break
      case 2:rail[k+3]=1.42*wave+.08;break
      case 3:rail[k+3]=2.1-.43*wave;break
      case 4:rail[k+3]=.76*wave+.44*sin(d*38.1-t*6.66);break
      default:rail[k+3]=.32+.38*wave
    }
  }
  return rail
}

export function lane(ctx,{form,t,rail,steps,count},i){
  ctx.beginPath()
  const origin=tau*i/count
  for(let j=0;j<=steps;j++){
    const k=j*4,d=rail[k+2],spread=i<0?0:rail[k+3]
    let phi
    switch(form){
      case 1:phi=PI*i+d*PI*1.72;break
      case 2:phi=tau*i/3+d*21-3.2*t;break
      case 3:phi=tau*i/6+t*.53;break
      case 4:phi=origin+15*d-4*t+3*sin(d*13);break
      default:phi=origin+15*d-4*t
    }
    ctx.lineTo(rail[k]+spread*cos(phi),rail[k+1]-spread*.13*sin(phi))
  }
}
