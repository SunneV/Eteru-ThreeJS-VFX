import {billows,embers,ejecta} from './impactsHeat.js'
import {tau,turn,remap,sat,rise,life,ripple,cracks,debris,cloud,star,rays} from './impactsKit.js'
import {ground} from './impactsGround.js'
import {volleys} from './impactsRain.js'
import {sky} from './impactsSky.js'
import {storms} from './impactsStorm.js'

const {cos,sin,PI,max,sqrt}=Math

function orrery(f,t,{hit}){
  const u=remap(t,hit),q=sat(t/hit),collapse=1-q**3
  const r=.31+.41*q+u*.44
  for(let i=0;i<88;i++){
    const a=turn*i+t*9,b=2*i/88-1,d=(1.74+.53*f.rand(i))*collapse+rise(u)*2.59
    const w=d*sqrt(1-b*b),x=w*cos(a),z=w*sin(a),y=1.66+b*d
    f.gem(x,y,z,.026,.072,.026,i%3?2:'#a787ff',1-u*u,a,t*9,b)
    if(i%4===0)f.fog(x,y,z,.18,.18,.18,1,.6*(1-u))
  }
  f.fog(0,1.66,0,r,r,r,2,.81*(1-.83*u))
  for(let i=0;i<5;i++){
    const d=(1.34+.16*i)*collapse+.06
    f.ring(0,1.66,0,d,.012,2,1-rise(u),.33+i*.51,t*4+i,.1)
  }
  for(let i=0;i<38;i++){
    const b=turn*i+t*9,d=(.78+1.48*f.rand(i))*collapse+2.39*rise(u)
    const p=f.rand(i+60)*2-1,w=d*sqrt(1-p*p)
    star(f,w*cos(b),1.66+d*p,w*sin(b),.033+.11*f.rand(i+220),i%3?2:1,1-u*u)
  }
  rays(f,u,0,1.66,0,2.77,2,117)
  if(u)f.fog(0,1.66,0,2.33*rise(u),.22,2.33*rise(u),1,life(u),3,.25,.33,.31)
}

function airburst(f,t,{hit}){
  const u=remap(t,hit),r=.21+.44*sat(t/hit)+.59*rise(u)
  f.fog(0,1.76,0,r,r,r,1,1-u,2)
  if(!u)return
  billows(f,u,0,1.26,0,1.14,31,true)
  embers(f,u,0,1.34,0,1.58)
  for(let i=0;i<10;i++){
    const b=turn*i,h=2.8*(f.rand(i)-.41),d=1.35+1.24*f.rand(i+9)
    for(let j=0;j<=7;j++){
      const v=u*j/7,l=d*rise(v),y=1.74+h*v-v*v*1.67,w=.31+.22*u-.021*j
      const heat=j===7&&u<.72
      f.fog(l*cos(b),y,l*sin(b),w,w,w,heat?1:'#5b4647',.96-u*.62,heat?2:1)
    }
  }
  rays(f,u,0,1.76,0,2.31)
}

function cross(f,t,{hit}){
  const u=remap(t,hit),r=.19+sat(t/hit)*.41+.56*rise(u)
  f.fog(0,1.55,0,r,r,r,2,.99*(1-u),2)
  for(let i=0;i<4;i++){
    const a=PI*(.25+i*.5),x=cos(a),y=sin(a),z=i%2?.42:-.42
    const n=f.count(37)
    for(let j=0;j<n;j++){
      const k=i*200+j,d=(1.19+1.19*f.rand(k))*(1-sat(t/hit)+rise(u))
      const q=.31*(f.rand(k+100)-.5)*d
      f.line(d*x,1.55+d*y,d*z,(d+.15)*x+q,1.55+(d+.15)*y-q,d*z+q,.011,i%2?1:2,.93-u*.82)
    }
    f.fog(r*x,1.55+r*y,r*z,.32,r,.31,1,.69,2,0,0,a-PI*.5)
  }
  if(!u)return
  cracks(f,u)
  ejecta(f,u,.86)
  billows(f,u,0,.43,0,1.37,25)
  cloud(f,u,.12,1,'#755861')
  debris(f,u)
}

function avalanche(f,t,{hit}){
  const u=remap(t,hit),d=rise(t/hit)*.38+1.51*rise(u)
  for(let i=0;i<30;i++){
    const b=i*turn,v=i/30,k=(1-v*.74)*d,h=.12+v*d*1.44+u*.61
    const r=.29+.5*rise(u)+.17*f.rand(i),cool=sat(u*2.41-v*.94)
    const x=k*cos(b),z=k*sin(b)
    f.fog(x,h,z,r,r,r,1,1-cool,2)
    f.fog(x,h,z,r,r,r,'#806264',cool*sat(2.28+v-2.6*u),1)
    if(i%3===0)f.fog(x,h,z,r*.82,r*.74,r*.82,2,.63*(1-cool))
  }
  // The blast wave rolls along the floor in two banks, leaving a hot trench.
  for(let j=0;j<35;j++){
    const a=turn*j,roll=8*u+.3*j,x=(j/17-1)*2.71*rise(u*2)
    const w=.36+.43*f.rand(j+572)
    const z=.37*sin(a)+.52*cos(roll),y=.17+.49*(1+sin(roll))
    f.fog(x,y,z,w,w,w,'#381e29',.85,1)
    f.fog(x,y*.7,z+.38,w*.89,w*1.14,w,1,.97*(1-u*u),2)
    f.fog(x,.11,z+.55,w,.15,w,2,.73*(1-u),0)
  }
  embers(f,u,0,.08,0,2.14)
  ripple(f,u)
  debris(f,u,60)
}

function talons(f,t,{hit}){
  const u=remap(t,hit)
  f.fog(0,.84,0,1.52,.88,1.52,4,.83,1)
  f.fog(0,.47,0,1.72,.44,1.72,2,.14,3)
  for(let i=0;i<8;i++){
    const b=i*tau/8,h=.63+f.rand(i)*1.89
    let x,y,z
    for(let j=0;j<=32;j++){
      const v=j/32,w=v*rise(t/hit),a=b+.94*w+u
      const d=.12+w*(1.71+u*.96)
      const X=d*cos(a),Y=.38+h*sin(w*PI*.88),Z=d*sin(a)
      if(j){
        const r=.008+sin(v*PI)*(.072+.079*f.rand(i))*(1-u)
        // Dark solid brush marks are edged with a hairline of white.
        f.gem(X,Y,Z,r*1.22,r,r,4,1-u*u,0,0,0,'rock')
        f.line(x,y+r,z,X,Y+r,Z,.016,3,1-u)
        f.line(x,y-r,z,X,Y-r,Z,.011,'#916096',1-u)
        f.line(x*.91,y*.96,z*.91,X*.91,Y*.96,Z*.91,.006,2,1-u)
      }
      x=X;y=Y;z=Z
    }
  }
}

function monochrome(f,t,hit,echo){
  const u=remap(t,hit),v=echo?remap(t,.66):0
  const flash=echo?max(life(u*2),life(v)):life(u)
  const r=.31+1.09*(1-sat(t/hit))+.88*flash
  f.fog(0,1.48,0,r,r,r,3,.44+.56*flash,3)
  f.fog(0,1.48,0,r*.91,r*.91,r*.91,4,.93,1)
  f.gem(0,1.48,0,.37,.37,.37,4,.95,t*3,t*4,.31,echo?'box':'orb')
  if(echo){
    rays(f,u*2,0,1.48,0,3.15,1,95)
    // An expanding black sun with a ragged, backlit edge.
    const d=.45+1.19*flash
    f.gem(0,1.48,0,d*.64,d*.64,d*.64,4,.98,0,0,0,'orb')
    for(let j=0;j<3;j++){
      f.ring(0,1.48,0,d*(.77+.08*j),.014+.008*j,3,.88,PI*.49+j*.16,.23,t*4+j,t*8+j*2,4.7)
    }
    for(let j=0;j<41;j++){
      const a=j*turn+u*.44,k=d*(.71+.28*f.rand(800+j))
      f.gem(k*cos(a),1.48+k*sin(a),.31*sin(a*5),.084,d*(.21+.42*f.rand(j+43)),.07,4,.97,0,.1,a-PI*.44)
    }
  }else{
    // A needle passes obliquely through a stack of shrinking shock fronts.
    const tip=-3.1+6.6*rise(t/(hit*1.42))
    for(let j=0;j<5;j++){
      const x=tip-.57*j,y=1.48+.23*x,z=-.14*x
      f.line(x,y,z,x-.83,y-.19,z+.116,.022*(5-j),j?1:3,1-u*u)
      const d=(.16+.125*j)*(.45+flash)
      f.ring(x,y,z,d,.016,3,1-u,0,.14,PI*.5+.23)
    }
    for(let j=0;j<123;j++){
      const a=j*turn,spread=(.65+1.13*f.rand(j+34))*rise(u)
      const x=(f.rand(j)-.38)*5.45*rise(u),y=1.48+.23*x+cos(a)*spread,z=sin(a)*spread-.14*x
      f.line(x,y,z,x-.16-.75*f.rand(j+56),y-.09,z+.07,.006+.013*f.rand(j+110),j%3?3:1,life(u))
    }
  }
  for(let i=0;i<(echo?49:23);i++){
    const b=i*turn,d=.71+2.35*rise(u)*f.rand(i)
    const x=d*cos(b),y=d*sin(b),z=2.1*f.rand(i+166)-1.05
    f.line(x*.56,1.48+y*.56,z*.58,x,1.48+y,z,.014,3,flash)
    f.gem(x,1.48+y,z,.04,.68,.038,4,flash,0,0,b-PI*.5)
  }
  if(v)rays(f,v,0,1.48,0,3.33,3,84)
  for(let i=0;i<68;i++){
    const a=i*turn,d=.23+(.63+1.95*f.rand(i))*rise(u)
    const x=d*cos(a),y=1.48+d*sin(a),z=2.26*(f.rand(i+77)-.5)
    if(i%4===0)star(f,x,y,z,.17,3,.28+.72*flash)
    else f.gem(x,y,z,.045,.58*flash,.046,4,flash,0,0,a-PI*.5)
  }
}

const punch=(f,t,s)=>monochrome(f,t,s.hit,true)
const puncture=(f,t,s)=>monochrome(f,t,s.hit,false)

export const painters={
  ...sky,...ground,...storms,...volleys,
  orrery,airburst,cross,avalanche,talons,punch,puncture
}
