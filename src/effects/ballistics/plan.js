import {geometryStyle} from '../../engine/look.js'
const {abs,PI,min,max,sin,cos,sqrt}=Math,tau=2*PI
export const LIMIT=24
export const clamp=(a,b,c)=>min(c,max(b,a))
export function hasTarget(r){return Boolean(r.target&&r.target!=='none')}
export const guided=r=>hasTarget(r)||r.aim&&r.aim!=='formation'||r.count>10||['barrage','pincer','cascade','serpent','bow','sweep'].includes(r.pattern)
const bladeVariants=new Set([12,20,29])
export const blades=r=>bladeVariants.has(r.variant)&&(!r.arrow||r.arrow==='native')
// Positive local u goes across the face. The normal points at the caster.
export const wallCenter=[2.19,2.61,-.12]
export const surfaceRadius=2.36
export function surfacePoint(u,v,type){
  const z=['honeycomb','sigil','lattice'].includes(type)?.325*(1-(u*u+v*v)/surfaceRadius**2):0
  return [wallCenter[0]+.8*u-.6*z,wallCenter[1]+v,wallCenter[2]+.6*u+.8*z]
}
export function entropy(seed,index,lane){
  let x=(seed^Math.imul(index+1,0x45d9f3b)^Math.imul(lane+13,0x27d4eb2d))|0
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return ((x^(x>>>16))>>>0)/4294967296
}
export function delayFraction(mode,i,n,seed){
  if(n<=1)return 0
  const p=i/(n-1)
  if(mode==='pairs'&&n>2)return (Math.floor(i/2)+.113*(i%2))/(Math.floor((n-1)/2)+.113*((n-1)%2))
  if(mode==='salvos'&&n>3)return (Math.floor(i/3)+.077*(i%3))/(Math.floor((n-1)/3)+.077*((n-1)%3))
  if(mode==='accelerate')return 1-(1-p)**1.89
  if(mode==='jitter'&&i!==0&&i!==n-1)return (i+.86*(entropy(seed,i,31)-.5))/(n-1)
  return p
}
function hitUV(s,i,n,rand){
  const a=i*2.39996323+.48,spread=(s.spread??.68)*2.12
  const frac=n>1?i/(n-1):.5
  let u=(s.aimX||0)*2,v=(s.aimY||0)*2
  switch(s.aim){
    case 'focus':break
    case 'cross':{
      const k=i%4*PI/2+PI*.25
      u+=cos(k)*spread*.75;v+=sin(k)*spread*.75;break
    }
    case 'sweep':u+=spread*(frac*2-1);v+=spread*(frac-.5)*.8;break
    case 'whorl':u+=spread*cos(a)*sqrt(frac);v+=spread*sin(a)*sqrt(frac);break
    case 'cluster':case 'scatter':{
      const radius=spread*sqrt(rand(1))*(s.aim==='cluster'?.43:1)
      u+=radius*sin(tau*rand(2));v+=radius*cos(tau*rand(2));break
    }
    default:
      if(n>1){u+=cos(a)*spread*.73;v+=sin(a)*spread*.73}
  }
  if(['glass','frost'].includes(s.target))return [clamp(u,-2.14,2.14),clamp(v,-2.14,2.14)]
  const k=2.14/max(2.14,Math.hypot(u,v))
  return [u*k,v*k]
}
// One analytical cubic per projectile. The derivative at the endpoint follows
// the incident direction and the wind contribution goes to zero at contact.
function plan(s){
  const n=clamp(s.count|0,1,LIMIT),gap=clamp(s.interval||0,0,.25),seed=s.seed??s.id??1
  const base=max(.15,s.duration-gap*(n-1))
  const paths=[]
  for(let i=0;i<n;i++){
    const random=k=>entropy(seed,i,k),angle=tau*i/n+.16*(s.variant||0),bias=n>1?2*i/(n-1)-1:0
    const delay=gap*(n-1)*delayFraction(s.cadenceMode,i,n,seed)
    const uv=hitUV(s,i,n,random)
    const end=surfacePoint(...uv,s.target)
    const lift=s.lob??1,side=i%2?1:-1
    let x=-3.41,y=2.16,z=1.09,hy=.74,hz=0,wave=0,spin=0
    switch(s.pattern){
      case 'barrage':x=-4.19+1.49*random(3);y=.49+4.86*random(4);z=.52+2.42*random(5);hy=1.46*(random(6)-.28);hz=(random(7)-.5)*2;break
      case 'pincer':y=2.5+side*(1.15+.77*random(3));z=1.35+.87*bias;hy=.97*side;hz=1.13*side;break
      case 'cascade':y=5.34-.18*random(3);x=-3.71+3.1*(1+bias)*.5;z=1.33+sin(angle);hy=.19;hz=.79*bias;break
      case 'serpent':y=2.3+bias*.85;z=1.05+cos(angle);wave=.58;spin=1.64;hy=.25;break
      case 'bow':y=1.02+.48*random(3);x=-3.6+random(4);z=.87+.86*sin(angle);hy=3.31+.8*random(6);hz=.66*bias;break
      case 'sweep':y=2.75+bias*1.83;z=1.83;hy=.39;hz=1.37*bias;break
      case 'fan':y=2.06+bias*.31;hy=1.91*bias;hz=1.25*sin(angle);break
      case 'line':y=1.86+bias*.32;hy=.2;break
      case 'helix':y=2.55+.58*sin(angle);z=1.4+.68*cos(angle);wave=.89;spin=1.14;break
      case 'rain':y=5.95;x=-3.07+1.69*bias;z=1.98+.66*cos(angle);hy=-.47;hz=.8*sin(angle);break
      case 'swarm':y=2.57+1.81*sin(angle);z=1.41+1.61*cos(angle);hy=1.06*cos(angle);wave=.47;spin=.86;break
      case 'orbit':y=2.7+1.84*sin(angle);x=-2.48+1.54*cos(angle);z=1.68+.72*cos(angle);hy=.81*sin(angle);wave=.65;spin=-.63;break
    }
    if(blades(s)&&s.pattern!=='barrage'){
      const rows=Math.ceil(n/5),row=Math.floor(i/5),cols=min(5,n-row*5)
      y=2.67+(i%5-.5*(cols-1))*min(1.09,4.2/max(1,cols-1))
      x=-3.84+row*min(.89,2.3/rows);z=.43+row*.53
    }
    // Keep launch and contact frames intact, varying the approach between them.
    const spread=(random(16)-.5)*.81
    hy+=spread;hz+=(random(17)-.5)*1.17
    if(s.variant===17){wave+=.51;spin+=side*1.23}
    if(s.variant===26){hy-=.64;hz+=side*1.03}
    if(blades(s)){hy+=.52*side;hz+=1.17*sin(angle)}
    const p0=[x,y,z]
    const p1=[x+(end[0]-x)*.31,clamp(y+hy*lift,.34,6.6),z+hz]
    const p2=[end[0]-1.62,clamp(end[1]+.41*(y-end[1])+hy*.74*lift,.13,6.42),end[2]+.86+.25*hz]
    const hit=delay+.699*base,launch=delay+.184*base
    // Simultaneous shots see the same surface. A later one may pass through
    // a breach, unless enough time has elapsed for that point to recover.
    const passes=hasTarget(s)&&localLoss(paths,s,hit,...uv,true)>=1
    paths.push({i,delay,hit,launch,uv,p0,p1,p2,end,wave,spin,angle,base,passes})
  }
  return paths
}
const memo=new WeakMap()
export function shotPlan(s){
  const key=[s.id,s.seed,s.count,s.interval,s.duration,s.aim,s.aimX,s.aimY,s.target,s.pattern,s.arrow,s.spread,s.lob,s.cadenceMode,s.variant,s.woundRadius,s.damagePerHit,s.healing].join('|')
  const old=memo.get(s)
  if(old?.key===key)return old.paths
  const paths=plan(s)
  memo.set(s,{key,paths})
  return paths
}
export function positionAt(path,u,wx=0,wz=0,turbulence=1){
  if(u>1&&path.passes){
    const vector=path.end.map((p,i)=>p-path.p2[i])
    const distance=8*(u-1)/Math.max(.00001,Math.hypot(...vector))
    return path.end.map((p,i)=>p+vector[i]*distance)
  }
  const a=1-u,c=4*u*a,phi=path.angle+tau*u*path.spin
  const v=path.end.map((n,j)=>path.p0[j]*a*a*a+3*a*a*u*path.p1[j]+3*a*u*u*path.p2[j]+u*u*u*n)
  v[0]+=.019*wx*c
  v[1]+=c*(sin(phi)*path.wave+.047*turbulence*sin(8.7*u+path.i*13))
  v[2]+=c*(cos(phi)*path.wave+.027*wz)
  return v
}
function localLoss(paths,s,t,x,y,priorOnly=false){
  let loss=0
  for(const p of paths){
    const age=t-p.hit
    if(p.passes||age<0||(priorOnly&&age<1e-6))continue
    const d2=(x-p.uv[0])**2+(y-p.uv[1])**2
    loss+=(s.damagePerHit??.39)*Math.exp(-1.42*d2/(s.woundRadius??.68)**2)*Math.exp(-(s.healing||0)*age)
  }
  return loss
}
export function integrityAt(s,t,x,y){
  return clamp(1-localLoss(shotPlan(s),s,t,x,y),0,1)
}

// A short breakaway, then acceleration all the way through contact. The
// coefficients are shared by the GPU and chase camera. Quantization belongs
// to the pose clock, never to the individual moving pieces of the projectile.
export function flightCurve(s){
  const style=geometryStyle(s.style)
  if(style==='natural')return [.78,.34,-.12]
  if(style==='stylized')return [.36,.79,-.15]
  if(style==='toon')return [.17,.57,.26]
  return blades(s)?[.22,.65,.13]:[.185,1.08,-.265]
}
export function flightProgress(u,s,curve=flightCurve(s)){
  if(u>1)return 1+(u-1)*1.41
  const h=clamp(u,0,1),[a,b,c]=curve
  return h*(a+h*(b+c*h))
}
