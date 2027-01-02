import {clamp,ease,tau} from './flightMotion.js'

const {sin,cos,PI,exp,sqrt,min,max}=Math
export const root=-1.95,hub=3.24
export const sweep=t=>-1.45+5.02*ease((t-13.18)/4.52)
export const width=y=>y<.255?.021:y<.306?.192:min(.082+.023*y,(1.13-y)*.58)
export const release=y=>.42+(1.13-y)*1.24
export const fold=t=>ease((t-4.85)/2.8)
export const tilt=t=>-.32-.22*ease((t-8.8)/2.9)+.43*ease((t-13.4)/4.3)

// Lagrangian tracers in the velocity field of three interacting vertical
// vortex filaments. Softened Biot-Savart kernels avoid singular cores.
// Integrate the filaments and their streamlines just once in fixed steps.
// A rewind samples exactly the same particle paths as forward playback.
const streams=384,hz=24,last=hz*6,step=1/hz
let cache
function flow(){
  const bank=new Float32Array((last+1)*streams*2)
  const vortices=[0,0,1.14,.36,-1.23,.73],strength=[4.9,1.37,-.91]
  const next=vortices.slice()
  for(let i=0;i<streams;i++){
    const a=2.39996323*i,r=.37+1.93*sqrt((i+.5)/streams)
    bank[2*i]=cos(a)*r;bank[2*i+1]=sin(a)*r
  }
  for(let k=1;k<=last;k++){
    const base=2*(k-1)*streams
    for(let i=-3;i<streams;i++){
      const index=i<0?-2*i-2:base+2*i
      const src=i<0?vortices:bank
      const x=src[index],z=src[index+1]
      let dx=0,dz=0
      for(let j=0;j<3;j++){
        const a=x-vortices[j*2],b=z-vortices[j*2+1]
        const speed=strength[j]/(.26+a*a+b*b)
        dx-=speed*b;dz+=speed*a
      }
      const angle=step*(x*dz-z*dx)/(.25+x*x+z*z)
      const X=x+step*(dx-.5*angle*dz),Z=z+step*(dz+.5*angle*dx)
      if(i<0){next[index]=X;next[index+1]=Z}
      else{bank[index+2*streams]=X;bank[index+2*streams+1]=Z}
    }
    for(let j=0;j<6;j++)vortices[j]=next[j]
  }
  return bank
}

export function tracer(i,t,rand,p){
  const y=.056+1.074*rand(i),x=(rand(i+311)*2-1)*width(y)
  const start=release(y)+.095*(rand(i+791)-.5)
  const age=max(0,t-start),u=clamp(age/(6.5-start))
  const disperse=1-exp(-age*1.63),gather=ease((u-.48)/.52)
  const v=rand(i+91),a=i*2.39996323
  const tick=min(last-.001,age*hz),k=Math.floor(tick),w=tick-k
  const j=2*(k*streams+i%streams),n=j+2*streams
  const bank=cache??=flow()
  const dx=bank[j]*(1-w)+bank[n]*w,dz=bank[j+1]*(1-w)+bank[n+1]*w
  const column=disperse*(1-gather)*(.77+.21*v)
  const radius=(.96+.49*v)*gather
  const theta=a+2.7*t+.33*sin(t+i)
  const px=x*(1-disperse)+column*dx+cos(theta)*radius
  const pz=column*dz+sin(theta)*radius
  const py=y+(hub-y)*(1-(1-u)**2.85)+disperse*(.22*sin(a+t*3)+.21*(v-.5))
  const opening=fold(t),b=(i%4)*PI/2+.24*t+PI*.25
  const arc=tau*rand(i+623),wide=.31+.12*v+.047*sin(t*4+a)
  const l=.64-.59*cos(arc)+.14*(rand(i+127)-.5),side=wide*sin(arc)*(.73+.34*l)+.086*cos(a+t*2)
  const h=l*cos(b)-side*sin(b),q=l*sin(b)+side*cos(b)
  const depth=.103*sin(2*arc+t*2.8)+.115*(v-.5)
  const rot=tilt(t),wash=ease((t-19.12-v*.34)/1.44)
  p.x=root+px*(1-opening)+h*opening+wash*cos(a)*1.46
  p.y=py*(1-opening)+(hub+q*cos(rot)+depth*sin(rot))*opening-wash*wash*1.84
  p.z=pz*(1-opening)+(q*sin(rot)-depth*cos(rot))*opening+wash*sin(a)*1.46
  return (.55+.45*sin(a+t*8)**2)*(1-wash)*(.26+.74*ease(age*7))
}
