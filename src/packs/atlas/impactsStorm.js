import {tau,turn,remap,sat,rise,life,cloud,fork,ripple,cracks,debris,seal,star} from './impactsKit.js'
const {cos,sin,PI}=Math

function needle(f,t,{hit}){
  const u=remap(t,hit),a=sat(1.3-1.4*u)
  f.fog(0,3.55,0,.65,.51,.65,2,a)
  for(let i=0;i<6;i++){
    const r=(.4+i*.22)*(1-.75*sat(t/hit))+.85*u
    f.ring(0,3.32+i*.091,0,r,.014,1,a,.1,.2,0,t*12+i,PI*1.48)
  }
  f.fog(0,.1,0,1.3,.22,1.3,1,.45)
  if(!u)return
  fork(f,t,0,3.54,0,0,.08,0,2,.048,a)
  f.fog(0,1.76,0,.17,1.9,.17,1,a)
  for(let i=0;i<7;i++)fork(f,t,0,.07,0,1.6*cos(i*turn),.6*f.rand(i),1.6*sin(i*turn),1,.018,a,i)
  debris(f,u)
  ripple(f,u)
}

function spindle(f,t,{hit}){
  const u=remap(t,hit),a=sat(1.6-1.55*u)
  for(let i=0;i<9;i++){
    let x,y,z
    for(let k=0;k<=25;k++){
      const v=k/25,r=.32+(1-v)**3*1.9+v*v*.34
      const b=turn*i+t*11+v*5,d=r*(1-.5*u)
      const X=d*cos(b),Z=d*sin(b),Y=.04+v*(.6+3.6*rise(t/hit))
      if(k)f.line(x,y,z,X,Y,Z,.009,i%3?2:1,a)
      x=X;y=Y;z=Z
    }
    if(u)fork(f,t,0,3.4,0,2*cos(i*turn),3+f.rand(i),2*sin(i*turn),1,.019,a,i)
  }
  f.fog(0,1.78,0,.66,2,.66,1,.83*a,1)
  f.gem(0,1.85,0,.23,2,.23,4,a,0,0,0,'orb')
  for(let i=0;i<3;i++)ripple(f,(u-i*.18)/.65)
  debris(f,u,86)
}

function weather(f,t,hit,raining){
  const u=remap(t,hit)
  cloud(f,.65+.12*sin(6*t),3.12,1.28,4)
  f.fog(0,3.38,0,2.4,.51,2,1,.25+.18*sin(t*31),1)
  const n=raining?f.count(185):0
  for(let i=0;i<n;i++){
    const x=5*(f.rand(i)-.5),z=3.8*(f.rand(i+400)-.5),y=3.48*(1-(f.rand(i+660)+t*5)%1)
    f.line(x,y,z,x+.065,y+.38,z,.006,2,.43)
  }
  for(let i=0;i<(raining?4:1);i++){
    const v=(u-i*.215)*(raining?2.45:1)
    if(v<=0||v>=1)continue
    const x=raining?1.38*cos(turn*i):0,z=raining?.86*sin(turn*i):0
    const a=life(v)*(.7+.3*sin(t*101))
    fork(f,t,0,3.55,0,x,.07,z,2,.05,a,i)
    for(let j=0;j<4;j++)fork(f,t,x,.07,z,x+1.25*cos(j*turn),1+2*f.rand(j),z+sin(j*turn),1,.026,a*.89,j)
    f.fog(x,.34,z,.87,.94,.87,1,a)
    ripple(f,v,raining?1.25:2.9,x,z)
    debris(f,v,39,x,.05,z,raining?.48:1)
  }
  if(!raining)cracks(f,u)
}
const squall=(f,t,s)=>weather(f,t,s.hit,true)
const oxblood=(f,t,s)=>weather(f,t,s.hit,false)

function nails(f,t,{hit}){
  const u=remap(t,hit)
  seal(f,t*.3,0,.04,0,1.98,1,sat(.27+t*2))
  f.fog(0,.08,0,2,.28,2,1,.45,3)
  for(let i=0;i<5;i++){
    const v=sat((t-i*.091)/.19),b=i*tau/5,x=1.53*cos(b),z=1.53*sin(b),y=.07+3.6*(1-v*v)
    if(!v)continue
    f.gem(x,y+.9,z,.14,.94,.14,2,1-u,0,t*9,0)
    f.fog(x,y+.6,z,.26,.95,.26,1,.8,2)
    if(v===1)f.ring(x,.07,z,.36,.013,2,.89)
    if(!u)continue
    const h=4*rise(2*u)
    f.fog(x,h*.5,z,.43,h*.58,.43,1,life(u))
    fork(f,t,x,h,z,x,0,z,2,.035,life(u),i)
    fork(f,t,x+.23,h,z,x-.19,0,z,1,.016,life(u),i+10)
    star(f,x,.14,z,.31,3,life(u))
  }
}

function cascade(f,t,{hit}){
  const u=remap(t,hit),a=1-rise(u)
  for(let i=0;i<5;i++){
    const h=.29+i*.79,r=(2.18-i*.35)*(.44+.56*rise(t*3))
    seal(f,(i%2?1:-1)*t*2,0,h,0,r,1,a)
  }
  const h=3.82*rise((t-.25)/(hit-.25))
  f.fog(0,3.7-h*.5,0,.44,.27+h*.57,.44,1,.96*a)
  if(h)f.line(0,3.78,0,0,3.78-h,0,.047,2,a)
  const stars=u?0:f.count(48)
  for(let i=0;i<stars;i++){
    const d=(1.87*f.rand(i)+.51)*(1-sat(t/hit)),b=i*turn+t*6
    star(f,d*cos(b),3.7*(1-t/hit)*f.rand(i+64),d*sin(b),.035+.067*f.rand(i+31),f.hue(f.rand(i)),a)
  }
  if(!u)return
  cloud(f,u,.17,1.15)
  f.fog(0,.59,0,2*rise(u),1.42,2*rise(u),2,life(u))
  ripple(f,u)
  debris(f,u,155,0,.13,0,1.24)
}

function procession(f,t,{hit}){
  const u=remap(t,hit),x=3.35*rise(.88*u)-1.72,z=.77*u-.46
  seal(f,t*3,-1.72,.05,-.46,1.1,1,1-u)
  cracks(f,t*.8,6,-1.72,-.46,.65)
  for(let i=0;i<13;i++){
    const v=u-i/15
    if(v<=0)continue
    const X=3.35*rise(.88*i/15)-1.72,Z=.77*i/15-.46
    f.fog(X,.21,Z,.42,.52,.52,1,1-v,2)
    f.line(X,.03,Z,X+f.rand(i)-.5,.04,Z+1.2*(f.rand(i+60)-.5),.035,1,1-v)
  }
  const h=.22+3.47*rise(t/hit)*(1-u**4)
  f.fog(x,h*.48,z,.79,h*.62,.79,1,1,2)
  f.fog(x,h*.4,z,.34,h*.49,.34,2,.96)
  for(let i=0;i<3;i++){
    let X,Z
    for(let j=0;j<43;j++){
      const b=t*14+i*tau/3+j*.26,d=.48+.16*sin(j*.27+i)
      const p=x+d*cos(b),q=z+d*sin(b)
      if(j)f.line(X,h*(j-1)/42,Z,p,h*j/42,q,.027,2,.88)
      X=p;Z=q
    }
  }
  debris(f,u,57,x,.02,z,.76)
}

export const storms={needle,spindle,oxblood,squall,nails,cascade,procession}
