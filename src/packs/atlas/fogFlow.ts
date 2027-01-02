import {ease,sat,tau} from './fieldsMotifs.js'

const {sin,cos,min,max,sqrt,exp,atan2,PI}=Math
const count=32,step=.05
const scratch=new WeakMap()
const burstAt=[.92,2.62]

// Reconstruct the wake at the requested time rather than integrate across
// editor frames. Scratch buffers retain no state between evaluations.
function pathFor(f){
  let path=scratch.get(f)
  if(!path){
    const channel=()=>new Float32Array(count+1)
    path={x:channel(),z:channel(),tx:channel(),tz:channel(),speed:channel(),weight:channel()}
    scratch.set(f,path)
  }
  return path
}

const routeX=s=>1.34*s-2.68+.19*sin(2.83*s)
const routeZ=s=>.75*sin(2.42*s-1.6)+.25*sin(4.09*s+.5)

function readPath(f,path,seconds){
  const {x,z,weight,tx,tz,speed}=path
  let first=-1
  for(let i=0;i<=count;i++){
    const p=i===0?f.pointer:f.history?.(i*step)
    const valid=Number.isFinite(p?.x)&&Number.isFinite(p?.z)
    weight[i]=valid?1:0
    if(!valid)continue
    if(first<0)first=i
    x[i]=p.x
    z[i]=p.z
  }
  // Ease the source back from its last manual position to the flight path.
  const blend=first<0?1:ease((first*step-.93)/.67)
  path.auto=blend
  if(path.auto){
    const anchorX=first<0?0:x[first],anchorZ=first<0?0:z[first]
    first=0
    for(let i=0;i<=count;i++){
      const s=seconds-i*step
      x[i]=anchorX+(routeX(s)-anchorX)*blend
      z[i]=anchorZ+(routeZ(s)-anchorZ)*blend
      weight[i]=ease((s+.32)*3.125)*(.31+.69*blend)
    }
  }
  path.first=first
  for(let i=0;i<=count;i++){
    if(!weight[i])continue
    const a=weight[i-1]?i-1:i,b=weight[i+1]?i+1:i
    const dx=x[a]-x[b],dz=z[a]-z[b]
    const len=sqrt(dx*dx+dz*dz)
    speed[i]=sat(len/(max(1,b-a)*step*2.7))
    tx[i]=len>.0001?dx/len:1
    tz[i]=len>.0001?dz/len:0
    weight[i]*=1-ease(i/count)
  }
}

// A passing source compresses the bank primarily along the local path
// normal. A tangential impulse and a delayed return roll the crest over.
function shear(path,x,z){
  const {weight,tx,tz,speed}=path
  let sx=0,sz=0,total=0,crest=0
  for(let i=path.first;i<count;i++){
    if(!weight[i])continue
    const dx=x-path.x[i],dz=z-path.z[i],d2=dx*dx+dz*dz
    if(d2>2.56)continue
    const across=dz*tx[i]-dx*tz[i]
    const age=i*step
    const pressure=weight[i]*exp(-2.39*d2)
    const drag=speed[i]*(1-exp(-age*5))
    const roll=drag*across*sin(age*6.2)
    const k=drag*.82
    const vx=(1-k)*dx-k*tz[i]*across
    const vz=(1-k)*dz+k*tx[i]*across
    sx+=pressure*(vx+.29*drag*tx[i]-.33*roll*dz)
    sz+=pressure*(vz+.29*drag*tz[i]+.33*roll*dx)
    total+=pressure
    crest=max(crest,pressure)
  }
  const gain=1.09*sqrt(crest)/sqrt(sx*sx+sz*sz+.054*total*total+.0001)
  path.u=x+sx*gain
  path.v=z+sz*gain
  path.crest=crest
}

// Two expanding, rotating pressure fronts with opposite handedness.
function gust(path,seconds,index){
  const start=burstAt[index],age=seconds-start
  if(age<0||age>1.3)return
  const dx=path.u-routeX(start),dz=path.v-routeZ(start)
  const d=sqrt(dx*dx+dz*dz+.01)
  const radius=.24+1.79*(1-exp(-age*2.67))
  const wave=path.auto*exp(-3.2*(d-radius)**2)*ease(age*7)*(1-ease(age/1.3))
  const out=wave*(.95-age),turn=(index?1:-1)*.84*wave
  path.u+=(dx*out-dz*turn)/d
  path.v+=(dz*out+dx*turn)/d
  path.crest=max(path.crest,wave)
}

// The narrow axis always points at the source. Cap its radius so the
// density support itself leaves room for the head, not just its centroid.
function cloud(f,path,x,y,z,width,height,depth,color,opacity,spin){
  const i=path.first
  const dx=x-path.x[i],dz=z-path.z[i],d=sqrt(dx*dx+dz*dz)
  const pressure=path.weight[i]
  const clearance=.51*pressure
  const offset=max(0,clearance+.31-d)
  const angle=atan2(dz,dx),r=d+offset
  const narrow=min(width,max(.02,r-clearance))
  const cover=min(1,d*4+1-pressure)
  // Pitch only beyond the exclusion radius, where even the longest axis
  // cannot intersect the moving source. Near it the local X stays radial.
  const tilt=spin*ease((r-clearance-max(width,height,depth))*3)
  f.fog(x+offset*cos(angle),y,z+offset*sin(angle),
    narrow,height,depth,color,opacity*cover,1,tilt,-angle)
}

function banks(f,path,seconds){
  for(let i=0;i<160;i++){
    const phase=tau*f.rand(i),a=2.84*seconds+phase
    const x=(i%16-7.5)*.37+.17*sin(a*.54)+.13*sin(phase)
    const z=(Math.floor(i/16)-4.5)*.4+.12*cos(a*.71)+.09*cos(phase)
    shear(path,x,z)
    if(path.auto){
      gust(path,seconds,0)
      gust(path,seconds,1)
    }
    const lift=path.crest,width=.51+.26*f.rand(i+162)
    const h=.31+.23*f.rand(i+370)+.071*sin(a)+lift*.41
    const y=.12+.05*cos(a*.79)+lift*.19
    const color=i%5?1:2
    cloud(f,path,path.u,y,path.v,width,h,width*1.08,color,.49+.14*lift,.36*sin(a)+lift*1.5)
  }
}

function crests(f,path,seconds){
  for(let sign=-1;sign<=1;sign+=2){
    for(let i=0;i<count;i++){
      if(!path.weight[i])continue
      const speed=path.speed[i]
      const age=i*step,roll=age*6.2-seconds*.84
      const radius=.6+.35*sin(2.9*age)+.23*cos(roll)
      const x=path.x[i]-sign*path.tz[i]*radius
      const z=path.z[i]+sign*path.tx[i]*radius
      const y=.24+.29*sin(PI*i/count)+.18*sin(roll)
      const w=.13+.33*age
      const alpha=path.weight[i]*speed*ease(age*6)
      cloud(f,path,x,y,z,w*1.46,w,w*1.33,i%3?2:'#67ccec',.59*alpha,sign*roll)
    }
  }
}

function source(f,path,seconds){
  const {x,z,first,weight}=path
  const u=x[first],v=z[first],alpha=weight[first]
  const y=.41+.066*cos(seconds*5)
  f.fog(u,y,v,.28,.25,.26,2,.97*alpha)
  f.fog(u,y,v,.44,.38,.42,'#63dcff',.63*alpha,3)
  const rest=1-path.speed[first]
  if(rest>.01){
    let px=u,py=y,pz=v
    for(let i=1;i<=29;i++){
      const p=i/29,a=tau*p+seconds*4
      const X=u+.35*cos(a),Y=y+.08*sin(2*a),Z=v+.35*sin(a)
      if(i>1)f.line(px,py,pz,X,Y,Z,.009,'#8de1ff',sin(PI*p)*alpha*rest)
      px=X;py=Y;pz=Z
    }
  }
  for(let j=0;j<3;j++){
    let px=u,py=y,pz=v
    for(let i=1;i<=12;i++){
      const k=first+i
      if(!weight[k])break
      const p=i/12,a=2.1*j-12*p+5*seconds
      const h=y+p*(.22+.16*cos(a)),s=.17*p*sin(a)
      const X=x[k]-path.tz[k]*s,Z=z[k]+path.tx[k]*s
      f.line(px,py,pz,X,h,Z,.017*(1-p),j?2:'#52ceff',weight[k]*(1-p))
      px=X;py=h;pz=Z
    }
  }
}

export function wake(f,t){
  const path=pathFor(f),seconds=t*4
  readPath(f,path,seconds)
  banks(f,path,seconds)
  crests(f,path,seconds)
  source(f,path,seconds)
}
