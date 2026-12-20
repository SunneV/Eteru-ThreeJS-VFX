import {tau,turn,remap,sat,rise,life,ripple,cracks,debris,cloud,star,rays} from './impactsKit.js'
import {ground} from './impactsGround.js'
import {volleys} from './impactsRain.js'
import {sky} from './impactsSky.js'
import {storms} from './impactsStorm.js'

const {cos,sin,PI,max,sqrt}=Math

function orrery(f,t,{hit}){
  const u=remap(t,hit),q=sat(t/hit),collapse=1-q**3
  const r=.31+.41*q+u*.44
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
  ripple(f,u)
  debris(f,u,60)
}

function talons(f,t,{hit}){
  const u=remap(t,hit)
  f.fog(0,.84,0,1.52,.88,1.52,4,.83,1)
  f.fog(0,.47,0,1.72,.44,1.72,2,.37,3)
  for(let i=0;i<8;i++){
    const b=i*tau/8,h=.63+f.rand(i)*1.89
    let x,y,z
    for(let j=0;j<=32;j++){
      const v=j/32,w=v*rise(t/hit),a=b+.94*w+u
      const d=.12+w*(1.71+u*.96)
      const X=d*cos(a),Y=.38+h*sin(w*PI*.88),Z=d*sin(a)
      if(j){
        const r=.008+sin(v*PI)*(.048+.047*f.rand(i))*(1-u)
        // Dark solid brush marks are edged with a hairline of white.
        f.gem(X,Y,Z,r*1.22,r,r,4,1-u*u,0,0,0,'rock')
        f.line(x,y+r,z,X,Y+r,Z,.011,3,1-u)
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
  rays(f,echo?u*2:u,0,1.48,0,2.91,3,echo?96:198)
  if(v)rays(f,v,0,1.48,0,3.33,3,167)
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
