// Pure ballistic math shared by both the legacy volley pack and the scene compiler.
// Zero Three.js or pack imports so src/core/scene.js preserves clean layer boundaries.
export interface VolleyOptions {
  count:number
  pattern:string
  variant:number
  target:string
  id?:number
  seed?:number
  aim?:string
  aimX?:number
  aimY?:number
  spread?:number
  arrow?:string
  damagePerHit?:number
  woundRadius?:number
  healing?:number
  duration?:number
  interval?:number
  cadenceMode?:string
  lob?:number
}

export interface FlightPath {
  i:number
  delay:number
  launch:number
  hit:number
  base:number
  p0:number[]
  p1:number[]
  p2:number[]
  end:number[]
  angle:number
  spin:number
  wave:number
  passes:boolean
}

export interface VolleyPath extends FlightPath {
  uv:[number,number]
}

const {PI,min,max,sin,cos,sqrt}=Math,tau=2*PI
export const LIMIT=24
export const clamp=(a:number,b:number,c:number)=>min(c,max(b,a))
export const wallCenter=[2.19,2.61,-.12]
export const surfaceRadius=2.36

const curvedTargets=new Set(['honeycomb','sigil','lattice'])
const squareTargets=new Set(['glass','frost'])
const guidedPatterns=new Set(['barrage','pincer','cascade','serpent','bow','sweep'])

// Callers retaining successive samples receive independent arrays by default.
// The canvas projector can provide scratch storage for a single point.
type PointBuffer=number[]|Float32Array|Float64Array
export function surfacePoint(u:number,v:number,type:string):number[]
export function surfacePoint<T extends PointBuffer>(u:number,v:number,type:string,out:T):T
export function surfacePoint(u:number,v:number,type:string,out:PointBuffer=[]){
  const z=curvedTargets.has(type)?.325*(1-(u*u+v*v)/surfaceRadius**2):0
  out[0]=wallCenter[0]+.8*u-.6*z
  out[1]=wallCenter[1]+v
  out[2]=wallCenter[2]+.6*u+.8*z
  return out
}
export function entropy(seed:number,index:number,lane:number){
  let x=(seed^Math.imul(index+1,0x45d9f3b)^Math.imul(lane+13,0x27d4eb2d))|0
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return ((x^(x>>>16))>>>0)/4294967296
}
export function delayFraction(mode:string|undefined,i:number,n:number,seed:number){
  if(n<=1)return 0
  const p=i/(n-1)
  if(mode==='pairs'&&n>2)return (Math.floor(i/2)+.113*(i%2))/(Math.floor((n-1)/2)+.113*((n-1)%2))
  if(mode==='salvos'&&n>3)return (Math.floor(i/3)+.077*(i%3))/(Math.floor((n-1)/3)+.077*((n-1)%3))
  if(mode==='accelerate')return 1-(1-p)**1.89
  if(mode==='jitter'&&i!==0&&i!==n-1)return (i+.86*(entropy(seed,i,31)-.5))/(n-1)
  return p
}
export function hitUV(s:VolleyOptions,i:number,n:number,rand:(lane:number)=>number):[number,number]{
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
  if(squareTargets.has(s.target))return [clamp(u,-2.14,2.14),clamp(v,-2.14,2.14)]
  const k=2.14/max(2.14,Math.hypot(u,v))
  return [u*k,v*k]
}
const bladeVariants=new Set([12,20,29])
export const hasTarget=(r:Pick<VolleyOptions,'target'>)=>Boolean(r.target&&r.target!=='none')
export const guided=(r:VolleyOptions)=>hasTarget(r)||r.aim&&r.aim!=='formation'||r.count>10||guidedPatterns.has(r.pattern)
export const blades=(r:Pick<VolleyOptions,'variant'|'arrow'>)=>bladeVariants.has(r.variant)&&(!r.arrow||r.arrow==='native')

export function localLoss(paths:readonly VolleyPath[],s:VolleyOptions,t:number,x:number,y:number,priorOnly=false){
  let loss=0
  for(const p of paths){
    const age=t-p.hit
    if(p.passes||age<0||(priorOnly&&age<1e-6))continue
    const d2=(x-p.uv[0])**2+(y-p.uv[1])**2
    loss+=(s.damagePerHit??.39)*Math.exp(-1.42*d2/(s.woundRadius??.68)**2)*Math.exp(-(s.healing||0)*age)
  }
  return loss
}
export function planPaths(s:VolleyOptions){
  const n=clamp(s.count|0,1,LIMIT),gap=clamp(s.interval||0,0,.25),seed=s.seed??s.id??1
  const base=max(.15,(s.duration||5)-gap*(n-1))
  const paths:VolleyPath[]=[]
  for(let i=0;i<n;i++){
    const random=(k:number)=>entropy(seed,i,k),angle=tau*i/n+.16*(s.variant||0),bias=n>1?2*i/(n-1)-1:0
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
    const spread=(random(16)-.5)*.81
    hy+=spread;hz+=(random(17)-.5)*1.17
    if(s.variant===17){wave+=.51;spin+=side*1.23}
    if(s.variant===26){hy-=.64;hz+=side*1.03}
    if(blades(s)){hy+=.52*side;hz+=1.17*sin(angle)}
    const p0=[x,y,z]
    const p1=[x+(end[0]-x)*.31,clamp(y+hy*lift,.34,6.6),z+hz]
    const p2=[end[0]-1.62,clamp(end[1]+.41*(y-end[1])+hy*.74*lift,.13,6.42),end[2]+.86+.25*hz]
    const hit=delay+.699*base,launch=delay+.184*base
    const passes=hasTarget(s)&&localLoss(paths,s,hit,...uv,true)>=1
    paths.push({i,delay,hit,launch,uv,p0,p1,p2,end,wave,spin,angle,base,passes})
  }
  return paths
}
export function positionAt(path:FlightPath,u:number,wx?:number,wz?:number,turbulence?:number):number[]
export function positionAt<T extends PointBuffer>(path:FlightPath,u:number,wx:number|undefined,
  wz:number|undefined,turbulence:number|undefined,out:T):T
export function positionAt(path:FlightPath,u:number,wx=0,wz=0,turbulence=1,out:PointBuffer=[]){
  wx=Number.isFinite(wx)?wx:0
  wz=Number.isFinite(wz)?wz:0
  turbulence=Number.isFinite(turbulence)?turbulence:1
  if(u>1&&path.passes){
    const {end,p2}=path
    const dx=end[0]-p2[0],dy=end[1]-p2[1],dz=end[2]-p2[2]
    const distance=8*(u-1)/max(.00001,Math.hypot(dx,dy,dz))
    out[0]=end[0]+dx*distance
    out[1]=end[1]+dy*distance
    out[2]=end[2]+dz*distance
    return out
  }
  const a=1-u,c=4*u*a,phi=path.angle+tau*u*path.spin
  for(let j=0;j<3;j++)out[j]=path.p0[j]*a*a*a+3*a*a*u*path.p1[j]+3*a*u*u*path.p2[j]+u*u*u*path.end[j]
  out[0]+=.019*wx*c
  out[1]+=c*(sin(phi)*path.wave+.047*turbulence*sin(8.7*u+path.i*13))
  out[2]+=c*(cos(phi)*path.wave+.027*wz)
  return out
}
export function sceneSpawnPaths({count=5,pattern='fan',interval=0.085,from=[0,1,-6],to=[0,1.5,4],duration=4,seed=1,lob=0.7,spread=0.65}){
  const n=clamp(count|0,1,64),gap=clamp(interval||0,0,1.5),base=Math.max(0.25,duration-gap*(n-1))
  const dir=[to[0]-from[0],to[1]-from[1],to[2]-from[2]]
  const len=Math.max(0.001,Math.hypot(...dir))
  const sideVec=[-dir[2]/len,0,dir[0]/len]
  const out:FlightPath[]=[]
  for(let i=0;i<n;i++){
    const bias=n>1?2*i/(n-1)-1:0
    const r1=entropy(seed,i,3)-0.5,r2=entropy(seed,i,4)-0.5
    const delay=gap*(n-1)*delayFraction(pattern==='salvos'?'salvos':'regular',i,n,seed)
    let offS=bias*spread*1.4,offY=0
    if(pattern==='line'){offS=0;offY=bias*0.35}
    else if(pattern==='rain'){offS=bias*1.6;offY=2.8+Math.abs(r1)*1.4}
    else if(pattern==='helix'){offS=Math.sin(i*1.3)*spread*1.3;offY=Math.cos(i*1.3)*0.65}
    else if(pattern==='barrage'){offS=r1*2.4*spread;offY=r2*1.4}
    const p0=[from[0]+sideVec[0]*offS*0.45,Math.max(0.2,from[1]+offY*0.35),from[2]+sideVec[2]*offS*0.45]
    const end=[to[0]+sideVec[0]*offS*0.85,Math.max(0.2,to[1]+r2*0.65),to[2]+sideVec[2]*offS*0.85]
    const midY=Math.max(p0[1],end[1])+lob*1.35+offY*0.25
    const p1=[p0[0]+(end[0]-p0[0])*0.33+sideVec[0]*offS*0.6,midY,p0[2]+(end[2]-p0[2])*0.33+sideVec[2]*offS*0.6]
    const p2=[p0[0]+(end[0]-p0[0])*0.72+sideVec[0]*offS*0.2,midY*0.75+end[1]*0.25,p0[2]+(end[2]-p0[2])*0.72+sideVec[2]*offS*0.2]
    const launch=delay+0.08*base,hit=delay+0.78*base
    out.push({i,delay,launch,hit,p0,p1,p2,end,wave:pattern==='helix'?0.32:0.06,spin:pattern==='helix'?1.2:0.25,angle:i*1.047,base,passes:false})
  }
  return out
}
