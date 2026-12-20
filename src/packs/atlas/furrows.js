import {clamp,ease,tau} from './flightMotion.js'

const {sin,cos,PI,exp,min,max,hypot}=Math

// A closed wake of nested plasma volumes surrounds the blade. Phase zero
// sits on the floor, so every pulse sweeps from the root to the upper horn.
function blade(f,x,z,yaw,r,power,tilt,phase){
  const c=cos(yaw),s=sin(yaw)
  const pulse=phase*1.22-.08
  let px,py,pz,tx,ty,tz
  for(let i=0;i<=40;i++){
    const u=i/40,a=(u-.5)*3.11,h=sin(PI*u)
    const hot=exp(-((u-pulse)**2)*105)
    const edge=r*(cos(a)-.56),side=.28*r*sin(a)*tilt
    const X=x+c*edge-s*side,Y=.045+r*(1+sin(a)),Z=z+s*edge+c*side
    const width=r*(.046+h**1.25*(.29+.082*sin(19*u+phase*6)))
    const bx=X-c*width,bz=Z-s*width
    if(i){
      f.line(px,py,pz,X,Y,Z,r*(.009+.023*h+.023*hot),hot>.28?3:2,power)
      f.line(tx,ty,tz,bx,Y,bz,r*(.004+.013*h),1,power*(.54+.46*hot))
      if(i%2===0){
        f.fog(X-c*width*.71,Y,Z-s*width*.71,width*2.28,.19*r,.136*r,1,power*(.55+.32*h),0,0,-yaw,-a*.5)
        if(hot>.07)f.fog(X,Y,Z,.22*r,.22*r,.22*r,2,hot*power*.58,0)
      }
    }
    px=X;py=Y;pz=Z;tx=bx;ty=Y;tz=bz
  }
  if(pulse<0||pulse>1)return
  const a=(pulse-.5)*3.11,d=r*(cos(a)-.56),b=.28*r*sin(a)*tilt
  const X=x+c*d-s*b,Y=.045+r*(1+sin(a)),Z=z+s*d+c*b
  const glare=power*sin(pulse*PI)**.42
  f.line(X-.3*c,Y,Z-.3*s,X+.15*c,Y,Z+.15*s,.011,3,glare*.76)
  f.line(X,Y-.14,Z,X,Y+.14,Z,.009,3,glare*.66)
  f.fog(X,Y,Z,.21,.21,.21,3,glare)
}

// The two banks share sampled boundary points. The trench grows from its
// launch position and cools from the tail, without marks ahead of the blade.
function trench(f,x,z,length,spread,bend,u,r,alpha,seed){
  // On long casts anchor the banks to metre intervals. Older sections
  // cool and settle locally instead of stretching as the blade advances.
  const arena=length>6,n=arena?Math.ceil(length/.32):20
  const last=arena?Math.ceil(u*n):n,first=arena?max(1,last-24):1
  const start=(first-1)/n
  let px=x+length*start,pz=z+spread*start+bend*sin(PI*start),half=0
  for(let i=first;i<=last;i++){
    const q=arena?min(i/n,u):i/n*u
    const v=arena?max(0,1-(u-q)*length/7):i/n
    const settle=arena?ease(v*1.35):1
    const X=x+length*q,Z=z+spread*q+bend*sin(PI*q)
    const dx=X-px,dz=Z-pz,d=hypot(dx,dz)
    if(d<.0001)continue
    const ax=-dz/d,az=dx/d,yaw=-Math.atan2(dz,dx)
    const w=(.125+.069*f.rand(seed+i))*r*(.69+.31*sin(PI*v))*min(1,6*u)
    const energy=(.29+.71*v*v)*alpha*settle
    const midX=(px+X)*.5,midZ=(pz+Z)*.5
    f.gem(midX,.017,midZ,d*.64,.034,w*1.15,4,alpha*settle,0,yaw,0,'box')
    for(let j=-1;j<=1;j+=2){
      const rock=(.024+.082*f.rand(seed+i*2+j))*r
      const a=w*j
      f.gem(midX+ax*a,rock*.34,midZ+az*a,d*(.66+.54*f.rand(seed+i+77)),rock,w*.69,'#302739',alpha*settle,.27*j,yaw,.16*j,'rock')
      f.line(px+ax*half*j*.55,.061,pz+az*half*j*.55,X+ax*a*.55,.061,Z+az*a*.55,.021*r,1,energy)
    }
    f.fog(midX,.073,midZ,d*.95,.14*r,w*1.39,1,.95*energy,0,0,yaw)
    if(i%3===0)f.fog(midX+ax*w,.19,midZ+az*w,.39,.18+.18*v,.32,'#8095ba',.59*alpha*settle,1)
    px=X;pz=Z;half=w
  }
}

function eject(f,x,z,yaw,age,r,gain,seed){
  const c=cos(yaw),s=sin(yaw)
  f.fog(x,.11,z,.34*r,.26*r,.35*r,2,gain)
  for(let i=0;i<f.count(33);i++){
    const u=(age*2.7+f.rand(seed+i))%1
    const side=(i%2?1:-1)*u*r*(.31+.78*f.rand(i+seed+75))
    const h=max(.04,.08+r*u*(2.9+f.rand(i+seed+33)-4*u))
    const X=x-c*u*r*1.48-s*side,Z=z-s*u*r*1.48+c*side
    if(i%3){
      const t=.14*(1-u)
      f.line(X,h,Z,X+c*t,h+(u-.4)*t*2,Z+s*t,.012,i%2?2:'#ffb76a',gain*(1-u))
    }else{
      const size=r*(.036+.072*f.rand(seed+140+i))
      f.gem(X,h,Z,size,size*.84,size*1.3,'#63586a',gain*(1-u),u*8,i,u*6,'rock')
    }
  }
}

export function furrow(f,x,z,length,spread,bend,u,r,tilt,phase,age,gain,trail,seed){
  const X=x+u*length,Z=z+u*spread+bend*sin(PI*u)
  const yaw=Math.atan2(spread+bend*PI*cos(PI*u),length)
  const footX=X-.56*r*cos(yaw)+.28*r*tilt*sin(yaw)
  const footZ=Z-.56*r*sin(yaw)-.28*r*tilt*cos(yaw)
  trench(f,x+footX-X,z+footZ-Z,length,spread,bend,u,r,trail,seed)
  if(gain<=0)return
  blade(f,X,Z,yaw,r,gain,tilt,phase)
  eject(f,footX,footZ,yaw,age,r,gain,seed)
}

export function furrows(f,t){
  const d=ease(t)
  for(let j=-1;j<=1;j++){
    furrow(f,-1.86-.46*j*j,j*.37,3.8,j*1.64,j*.28,d,1.22,j*.56,
      (t*2.4+.98+.025*j)%1,t*2,1,1,215+j*191)
  }
}
