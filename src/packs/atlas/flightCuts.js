import {weaponScale} from './weaponScale.js'
import {furrows} from './furrows.js'
import {clamp,cracks,ease,sparks,tau} from './flightMotion.js'

const {PI,sin,cos}=Math

function divide(f,t){
  const gap=sin(PI*t)**2
  f.fog(0,1.51,0,1.77,.16+gap*.33,.56,1,.91,0,.4,0,-.52)
  for(let i=0;i<17;i++){
    const a=3.1*f.rand(i),x=f.rand(i+19)*2-1,y=.71+f.rand(i+46)*1.58,z=f.rand(i+73)-.5
    const v=ease(6*t-i*.16),L=1.14*v
    f.line(x-L*cos(a),y-L*sin(a),z,x+L*cos(a),y+L*sin(a),z+v*.49,.011,2,.92)
    f.line(x,y,z+.245,x-L*cos(a+.6),y-L*sin(a+.6),z-.5,.006,1,.74)
    if(i%3===0)f.fog(x,y,z,.92,.11,.14,2,v*.68,0,0,-.19,a)
  }
  const n=f.count(68)
  for(let i=0;i<n;i++){
    const x=(f.rand(i)-.5)*2.8,y=(f.rand(i+94)-.5)*1.96
    const side=x*.58+y>0?1:-1,z=(f.rand(i+221)-.5)*(.35+gap*2.7)
    f.gem(x+side*gap*.44,1.5+y+side*gap*.46,z,.13,.24,.044,i%3,.29+gap*.58,i*gap,side*gap,i*2.4)
  }
}

// The leading edge and the entire wake use the same tilted plane.
function sweep(f,t,glass,weapon){
  if(weapon)f=weaponScale(f,0,1.47,0,.62)
  const head=ease(t/(weapon?.79:.54))
  const tail=weapon?ease((t-.21)/.79):ease((t-.61)/.39)
  const span=weapon?4.44:5.79,end=span*head-1.18
  const len=.21+span*(head-tail)
  // Slope away from the floor on the far edge. The camera looks down
  // from +Z, so a positive tilt would flatten the arc in the hero view.
  const pitch=glass?-.37:!weapon&&f.variant?-.09-.46*f.rand(74):-.19,cy=cos(pitch),sy=sin(pitch)
  let px,py,pz
  for(let i=0;i<=64;i++){
    const u=i/64,b=end-len*u,r=2.06+(glass?.11*sin(b*14+t*7):0)
    const x=cos(b)*r,y=1.47+sin(b)*r*sy,z=sin(b)*r*cy
    const a=1-.89*u,thick=glass?.016:.031
    if(i){
      f.line(px,py,pz,x,y,z,thick*a,2,a)
      const breadth=(weapon?.64:.24)*sin(PI*(.13+.87*u))
      for(let j=1;j<=6;j++){
        const k=1-breadth*j/6
        const dy=glass?.051*sin(14*b+j+t*14):.037*sin(PI*j/6)
        const alpha=glass?.12:.29
        f.line(px*k,1.47+(py-1.47)*k+dy,pz*k,x*k,1.47+(y-1.47)*k+dy,z*k,
          .018+.035*breadth,j<4?1:0,alpha*a)
      }
      if(glass)f.line(px*.91,py+.094,pz*.91,x*.91,y+.094,z*.91,.012,1,a)
      if(weapon&&i%2===0)f.line(x*.45,1.47+(y-1.47)*.45,z*.45,x,y,z,.012,1,a*.32)
    }
    if(i%2===0){
      const k=weapon?.72:.94
      f.fog(x*k,1.47+(y-1.47)*k,z*k,weapon?.69:.36,.143,.26,1,a*(glass?.41:.8),0,-pitch,-b)
      if(glass){
        f.gem(x*.87,y,z*.87,weapon?.39:.18,.088,.054,2,.55*a,-pitch,-b,b*.09)
        const q=1-.4*f.rand(i+8)
        f.line(x,y,z,x*q,1.47+(y-1.47)*q+.09,z*q,.011,'#3fefff',a*.7)
      }
    }
    px=x;py=y;pz=z
  }
  if(weapon){
    const c=cos(end),s=sin(end)
    f.line(-.29*c,1.47-.29*s*sy,-.29*s*cy,.42*c,1.47+.42*s*sy,.42*s*cy,.063,0)
    f.line(.32*c,1.2+.32*s*sy,.32*s*cy,.32*c,1.74+.32*s*sy,.32*s*cy,.057,1)
    f.line(.32*c,1.47+.32*s*sy,.32*s*cy,2.1*c,1.47+2.1*s*sy,2.1*s*cy,.049,3)
    if(!glass)sparks(f,2*c,1.47+2*s*sy,2*s*cy,t*4,11)
  }
}

function flurry(f,t){
  const power=ease(t*3)
  f.fog(0,1.23,0,1.56,1.16,1.49,0,.46,1)
  for(let k=0;k<11;k++){
    const u=(t*2.8+f.rand(k))%1
    const a=2.3*k+.82*t,p=3.6*k-1.7*t,bend=sin(a)*.93
    let px,py,pz
    for(let i=0;i<=20;i++){
      const v=i/20,d=3.97*(v-.5)+u-.5
      const x=d*cos(a),y=d*sin(a),z=bend*(d*d*.42-1)
      const X=x*cos(p)-z*sin(p),Y=1.52+.71*y,Z=x*sin(p)+z*cos(p)
      const w=sin(PI*v)*sin(PI*u)
      if(i){
        f.line(px,py,pz,X,Y,Z,.054*w,k%2+1,1-u)
        f.line(px,py+.07*w,pz,X,Y+.07*w,Z,.011*w,3,1-u)
        f.gem((px+X)*.5,(py+Y)*.5-.09*w,(pz+Z)*.5,.19,.162*w,.047,4,1-u,0,-p,a)
      }
      if(i%3===1)f.fog(X,Y,Z,.26,.124,.16,1,w*.89,0,0,-p,a)
      px=X;py=Y;pz=Z
    }
  }
  cracks(f,0,0,t*.73)
  sparks(f,0,.48,0,t*3,26+power*26,true)
}

function crescent(f,x,z,yaw,r,alpha,tilt){
  let px,py,pz
  for(let i=0;i<=29;i++){
    const u=i/29,a=(u-.5)*3.11,h=sin(PI*u)
    const dx=r*(cos(a)-.56),dz=.28*r*sin(a)*tilt
    const X=x+cos(yaw)*dx-sin(yaw)*dz,Y=1.17+r*sin(a),Z=z+sin(yaw)*dx+cos(yaw)*dz
    if(i){
      f.line(px,py,pz,X,Y,Z,.048*h+.006,2,alpha)
      const depth=.62*h
      for(let k=1;k<=5;k++){
        const w=k/5
        f.line(px-w*depth,py,pz,X-w*depth,Y,Z,.032*h+.003,1,alpha*(1.07-w))
      }
      if(i%3===0)f.line(X,Y,Z,X-.5-f.rand(i),Y+.041,Z,.011,2,.47*h*alpha)
    }
    if(i%2===0)f.fog(X-.18,Y,Z,.46,.24,.18,1,alpha*h,0,0,-yaw,-a)
    px=X;py=Y;pz=Z
  }
}

function barrage(f,t){
  for(let i=0;i<5;i++){
    const u=clamp((t-.114*i)/.54),z=.91*sin(2.51*i)
    if(u<=0||u>=1)continue
    const x=-1.94+3.24*clamp(u/.72)
    const q=ease((u-.72)/.28)
    crescent(f,x,z,.13*i,1.1,1-q,sin(i*3.93)*2.8)
    if(u>.72){
      sparks(f,x,.83,z,u,26,true)
      for(let j=0;j<3;j++){
        const a=tau*j/3
        f.ring(x,1.17,z,.11+q*.71,.024,2,1-q,a,a,1.24,a,2.1)
        f.fog(x+q*.66*cos(a),1.17+q*.66*sin(a),z,.44,.49,.43,1,1-q,1)
        f.line(x,1.17,z,x+1.3*q*cos(a),1.17+1.3*q*sin(a),z+.29,.016,'#ffb040',1-q)
      }
    }
  }
  f.fog(1.37,1.1,0,.51,.79,.97,1,.49*ease(t*2),1)
}

export const cuts={
  divide,flurry,furrows,barrage,
  orbit:(f,t)=>sweep(f,t,false,false),sword:(f,t)=>sweep(f,t,false,true),
  parallax:(f,t)=>sweep(f,t,true,false),afterstroke:(f,t)=>sweep(f,t,true,true)
}
