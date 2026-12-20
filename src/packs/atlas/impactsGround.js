import {tau,turn,remap,sat,rise,life,ripple,cracks,debris,cloud,fork} from './impactsKit.js'
const {cos,sin,PI,max}=Math

function bell(f,t,{hit}){
  const u=remap(t,hit),r=.21+.44*sat(t/hit)+rise(2*u)
  f.fog(0,.84+.49*u,0,r,r,r,2,.97*(1-u),2)
  f.fog(0,.84+.49*u,0,r,r,r,1,.6*(1-u),3)
  if(!u)return
  ripple(f,u)
  cloud(f,u,.18,1,'#674743')
  for(let i=0;i<15;i++){
    const b=turn*i,d=.88*rise(u),h=.51+u*(.68+1.31*f.rand(i))
    f.fog(d*cos(b),h,d*sin(b),.66,.84,.66,'#553e3b',rise(u),1)
  }
  debris(f,u,111)
}

function urchin(f,t,{hit}){
  const u=remap(t,hit),r=.2+.49*sat(t/hit)-.48*u
  f.fog(0,.34,0,r,r,r,2,1)
  f.fog(0,.09,0,1.64,.21,1.64,1,.73,3)
  if(!u)return
  for(let i=0;i<16;i++){
    const b=turn*i,d=rise(u*2.7)*(1.13+1.46*f.rand(i)),y=.41+rise(2*u)*2.56*f.rand(i+32)
    const a=life(u)*sat(1.48-u-.74*f.rand(i+Math.floor(t*27)))
    fork(f,t,0,.29,0,d*cos(b),y,d*sin(b),i%2?1:2,.036,a,i)
    f.fog(d*cos(b),y,d*sin(b),.23,.23,.23,1,a)
  }
  debris(f,u,63,0,.17,0,.76,'crystal',2)
}

function tremor(f,t,{hit}){
  const u=remap(t,hit),d=.22+2.17*rise(u)
  ripple(f,u)
  for(let i=0;i<25;i++){
    const b=tau*i/25,r=.09+(.29+.45*f.rand(i))*rise(u)
    const y=.12+sin(PI*u)*.43*f.rand(i+50)
    f.fog(d*cos(b),y,d*sin(b),r,r*(.66+.85*u),r,1,.93,1)
  }
  f.fog(0,.07,0,d,.12,d,2,.37,3)
  debris(f,u,135)
}

function orchard(f,t,{hit}){
  const u=remap(t,hit),g=rise(t/hit),a=sat(1-u*5)
  f.fog(0,.2,0,1.75,.49,1.75,1,.85,1)
  for(let i=0;i<11;i++){
    const b=i*turn,d=.15+.092*i,X=d*cos(b),Z=d*sin(b)
    const h=(1.74+1.38*f.rand(i))*g,r=.25+.18*f.rand(i+50)
    f.gem(X,h*.47,Z,r,h*.61,r,i%3?1:2,a,.33*Z,b*.13,-.31*X)
    f.fog(X,h*.49,Z,r*1.72,h*.61,r*1.72,2,.65*a)
    if(t<hit)fork(f,t,X,.04,Z,X+.32*X,h*g,Z+.32*Z,3,.019,g,i)
  }
  if(!u)return
  cloud(f,u,.17,.81,2)
  ripple(f,u)
  const n=f.count(79)
  for(let i=0;i<n;i++){
    const b=i*turn,d=(.16+f.rand(i+17))*(1+u*1.24),r=.05+.096*f.rand(i)
    const h=max(.05,(.4+1.43*f.rand(i+49))*(1-u)+u*(7*f.rand(i+106)-6*u))
    f.gem(d*cos(b),h,d*sin(b),r,r*2.34,r,i%3?1:2,1-u*u,t*8,b,t*11)
  }
}

function fan(f,t,{hit}){
  const u=remap(t,hit)
  const growth=rise(t/hit)
  for(let i=0;i<24;i++){
    const b=(i/23-.5)*2.23,d=.51+rise(u)*2.28
    const h=(.61+1.31*growth)*(.61+.45*f.rand(i))*(1-u*u)
    const x=d*sin(b),z=d*cos(b)-1.21
    f.fog(x,h*.47,z,.43,h,.52,i%3?1:2,.86,2,.58*u,0,-.47*b)
    f.fog(x,h*.18,z,.39,.39,.52,1,.74,1)
    if(i%4===0)debris(f,u,15,x,h*.69,z,.58,'crystal',2)
  }
}

function breaker(f,t,{hit}){
  const v=remap(t,hit),g=rise(t/hit),height=.26+1.35*g-1.22*rise(v)
  const d=.87+1.93*t
  let X,Y,Z
  for(let i=0;i<35;i++){
    const b=2.36*(i/34-.5),h=height*(.84+.16*sin(12*b+t*12)+.08*cos(4*b-t*7))
    const x=d*sin(b),z=d*cos(b)-1.14,w=.19+.12*t
    const p=x+.39*g*sin(b),q=z+.39*g*cos(b)
    f.fog(x,h*.43,z,w*1.55,h*.94,.58,1,.88,0,.18,0,-.24*b)
    f.fog(p,h,q,w,.34,.33,2,.85,1)
    if(i)f.line(X,Y,Z,p,h,q,.034,2,.74)
    X=p;Y=h;Z=q
  }
  const n=f.count(109)
  for(let i=0;i<n;i++){
    const b=2.35*(f.rand(i)-.5),u=(f.rand(i+128)+2*t)%1
    const r=d+u*.88+.21,y=height*(1-u*u)+u*(1-u)*2.63*f.rand(i+251)
    f.gem(r*sin(b),y,r*cos(b)-1.14,.033,.073,.033,2,life(u)*g,b*2,u*5,b,'rock')
  }
}

function rift(f,t,{hit}){
  const u=remap(t,hit),g=rise(t/.68)
  let X=-2.54,Z=0
  for(let i=0;i<26;i++){
    const x=-2.4+i*.203,z=.27*sin(i*.79)+.48*(f.rand(i)-.5)
    const v=sat(13*g-i*.5),h=.17+v*(1-u)*(.64+.82*f.rand(i))
    if(!v)break
    f.line(X,.06,Z,x,.06,z,.063,2,v)
    f.fog(x,h*.31,z,.29,h,.33,1,.98*v,2)
    if(i%2===0)cracks(f,.47*v,4,x,z,.36)
    for(let k=-1;k<=1;k+=2){
      const size=.16+.18*f.rand(i+70)
      f.gem(x,.11+sin(PI*u)*h,z+k*.44,size,size*.84,size,'#392a31',v,2*h,i,k*u,'rock')
    }
    X=x;Z=z
  }
  debris(f,u,85,0,.23,0,.91,'crystal',1)
}

export const ground={bell,urchin,tremor,orchard,fan,breaker,rift}
