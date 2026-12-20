import {weaponScale} from './weaponScale.js'
import {billows,ejecta,embers,spiral} from './impactsHeat.js'
import {turn,remap,sat,rise,life,ripple,cracks,debris,seal,star,cloud,fork} from './impactsKit.js'
const {cos,sin,sqrt}=Math

function meteor(f,t,hit,size,drift,prism=false){
  const u=remap(t,hit),travel=1-sat(t/hit)**2
  const x=drift*travel,y=3.76*travel+size*.7,z=-travel*.56
  const a=sat(1-u*2.7),radius=size*(1-.72*u)
  if(a){
    f.gem(x,y,z,radius,radius,radius,prism?1:'#5a2926',a,t*3,t*2,t*7,'rock')
    f.fog(x,y,z,size*1.25,size*1.31,size*1.25,1,a*.65,3)
    for(let i=0;i<32;i++){
      const b=turn*i+t*3,h=(i/16-1),d=radius*sqrt(1-h*h)
      const X=x+d*cos(b),Z=z+d*sin(b),Y=y+h*radius
      const w=size*(.091+.21*f.rand(i+165))
      f.gem(X,Y,Z,w,w*1.4,w,prism?f.hue(i*.117):i%2?'#502134':'#271d2d',a,b,t*4,b,'rock')
      f.fog(X,Y-.07,Z,w*1.66,w*1.62,w*1.62,prism?f.hue(i*.119):i%4?1:2,.91*a,2)
      const v=(f.rand(i+62)+t*6)%1
      f.line(X,Y,Z,X+v*drift*.29,Y+v*1.7,Z-.11*v,.014,2,a*(1-v))
    }
    for(let i=0;i<17;i++){
      const b=turn*i+t*3,d=(.47+.5*f.rand(i))*size,w=size*(.35+.46*f.rand(i+66))
      const q=.26+.89*f.rand(i+60)
      const X=x+d*cos(b),Z=z+d*sin(b),c=prism?f.hue(i*turn):i%3?1:2
      f.fog(X+.31*q*drift,y+q,Z,w,1.4*q,w,c,.83*a,prism?0:2,0,0,-.24*drift)
      f.line(X,y,Z,X+.59*q*drift,y+2.21*q,Z-.22*q,.018,c,a)
    }
  }
  if(!u)return
  cracks(f,u,13)
  ripple(f,u)
  debris(f,u,112,0,.1,0,1.2,prism?'crystal':'rock',prism?2:'#432626')
}

function slag(f,t,{hit}){
  const u=remap(t,hit)
  meteor(f,t,hit,.56,-2.16)
  if(!u)return
  cloud(f,u,.17,1,'#755657')
  ejecta(f,u)
  billows(f,u,0,.16,0,1.34,26)
  for(let i=0;i<14;i++){
    const d=rise(2*u)*(.4+f.rand(i)),a=i*turn
    const h=.45+1.6*f.rand(i+55)
    f.fog(d*cos(a),.25+u*h,d*sin(a),.69,h*.77,.69,i%2?1:2,1-u,2)
  }
}

function mountain(f,t,{hit}){
  const u=remap(t,hit)
  // The hole in the cloud deck widens ahead of the descending body.
  cloud(f,rise(t/hit),3.29,1.31,'#896365')
  meteor(f,t,hit,1.23,.33)
  if(!u)return
  cloud(f,u,.31,1.33,'#bb6954')
  ejecta(f,u,1.29)
  billows(f,u,0,.24,0,1.91,33)
  for(let i=0;i<3;i++)spiral(f,t*12+i*2,0,0,.95+i*.27,3.8,1.53,i%2?1:2,life(u))
  f.fog(0,1.33,0,1.32,2.1,1.32,1,life(u),2)
  f.fog(0,.66,0,.89,1.56,.89,2,life(u))
  for(let i=0;i<26;i++){
    const b=i*turn,d=1.84*rise(u),h=1.4+2.34*f.rand(i)
    f.line(d*.48*cos(b),.1,d*.48*sin(b),d*cos(b),h*rise(2*u),d*sin(b),.02,1,life(u))
  }
}

function sword(f,t,{hit}){
  const u=remap(t,hit),y=3.47*(1-sat(t/hit)**3),a=1-u*u
  seal(f,-t,0,3.54,0,1.93,1,a)
  seal(f,t,0,3.31,0,1.1,2,a)
  f.fog(0,3.43,0,2.12,.39,2.12,1,a,1)
  const blade=weaponScale(f,0,y,0,.61)
  blade.gem(0,y+1.35,0,.39,1.36,.14,2,a,0,.24,0)
  for(let j=0;j<12;j++){
    const v=j/12,d=.1+.29*(1-Math.abs(v*2-1))
    blade.gem(0,y+v*2.35+.19,.054,d*.42,.23,.14,j%2?0:1,a,0,0,0)
    for(let k=-1;k<=1;k+=2)blade.fog(d*k,y+v*2.35+.19,0,.16,.51,.17,1,.85*a,2)
  }
  blade.gem(0,y+2.51,0,1.01,.12,.19,1,a,0,0,0)
  blade.gem(0,y+2.92,0,.089,.51,.099,0,a,0,0,0,'box')
  for(let i=-1;i<=1;i+=2){
    blade.gem(.65*i,y+2.71,0,.099,.46,.12,2,a,0,0,-i*.81)
    blade.fog(.16*i,y+1.57,0,.35,1.7,.45,1,a,2)
  }
  if(!u)return
  cracks(f,u,16)
  ejecta(f,u,1.05)
  for(let i=0;i<3;i++)spiral(f,t*16+turn*i,0,0,.63+i*.24,3.41,1.32,1,life(u))
  ripple(f,u)
  debris(f,u,95)
  for(let i=0;i<8;i++){
    const b=i*turn+t*3,d=.78*rise(2*u)
    f.fog(d*cos(b),1.31,d*sin(b),.54,2.12,.54,1,life(u),2)
  }
}

function opal(f,t,{hit}){
  const u=remap(t,hit)
  meteor(f,t,hit,.71,2,true)
  if(!u)return
  ripple(f,remap(u,.13),2.61,0,0,1)
  embers(f,u,0,.12,0,2.4)
  for(let i=0;i<5;i++)spiral(f,t*8+i*turn,0,0,1.84*rise(u),1.31,.86,f.hue(i*.2+t),life(u))
  for(let i=0;i<23;i++){
    const b=i*turn,d=(1.68-i*.046)*rise(u*1.38),r=.37+.57*rise(u)
    const x=d*cos(b),z=d*sin(b),y=.32+i*.086*rise(u*1.26),c=f.hue(i*.134+u*.44)
    f.fog(x,y,z,r,r,r,c,1-u*u,1)
    f.fog(x,y,z,r,r,r,c,(1-u)*.54,3)
    if(i<7)fork(f,t,x,y,z,1.5*x,y+1.6,1.5*z,c,.019,life(u),i)
  }
}

// A shell rises along a shallow arc. Its ascent trail lingers at ignition,
// so the handoff to the expanding sphere does not lose the launch point.
function rocket(f,t,when,x,h,z,color){
  const u=sat(1+(t-when)/.31),fade=sat((when+.12-t)/.12)
  if(!u||!fade)return
  let X,Y,Z
  for(let i=0;i<=22;i++){
    const s=u*i/22,y=h*(1-(1-s)**1.62)
    const p=x*(.51+.49*s)+.17*sin(s*Math.PI),q=z*s
    if(i){
      f.line(X,Y,Z,p,y,q,.006+.015*s,color,fade*s)
      f.fog(p,y,q,.09,.19,.09,color,fade*s*.32,1)
      const w=.08*(1-s)
      f.gem(p+w*sin(11*i),y-.07,q+w*cos(11*i),.015,.043,.015,2,fade*s,0,0,0,'rock')
    }
    X=p;Y=y;Z=q
  }
  f.fog(X,Y,Z,.28,.28,.28,color,fade)
  star(f,X,Y,Z,.136,3,fade)
}

// Sweep a delayed tail along the same drag-limited trajectory as its head.
// Inner petals burn out first, while the longest tips turn into golden rain.
function petals(f,u,x,y,z,size,color,seed,small){
  const n=f.count(small?31:82),steps=small?2:4
  for(let j=0;j<n;j++){
    const k=seed+j,angle=turn*j+seed
    const vertical=2*(j+.5)/n-1,w=sqrt(1-vertical*vertical)
    const dx=w*cos(angle),dz=w*sin(angle)
    const inner=!small&&j%4===0
    const speed=size*(inner?.59:.88+.21*f.rand(k))
    const age=u*(inner?1.57:.89+.28*f.rand(k+359))
    if(age>=1)continue
    const glint=sin(age*41+k)**2
    const gain=sat((1-age)*3)*(.63+.37*glint)
    const shade=inner?2:age>.62?'#ffb438':j%7?color:3
    let X,Y,Z
    for(let i=0;i<=steps;i++){
      const v=age*(.37+.63*i/steps)
      const d=speed*(1-Math.exp(-7.6*v))
      const p=x+dx*d+.08*v*v*f.wx,q=z+dz*d+.08*v*v*f.wz
      const h=y+vertical*d-v*v*size*(.83+.47*f.rand(k+83))
      const alpha=gain*(i/steps)**1.6*sat(h*3)
      if(i)f.line(X,Y,Z,p,h,q,small?.011:.014,shade,alpha)
      X=p;Y=h;Z=q
    }
    const point=.016+.019*glint,alpha=gain*sat(Y*3)
    f.gem(X,Y,Z,point,point*(1+age*2),point,shade,alpha,0,0,0,small?'rock':'crystal')
    if(!small&&j%11===0)star(f,X,Y,Z,.053,3,alpha)
    if(!small&&j%7===0)f.fog(X,Y,Z,.18,.18,.18,color,.62*alpha)
  }
}

function bloom(f,t,index,when,x,h,z,size,color,small=false){
  const u=(t-when)/(small?.36:.68)
  rocket(f,t,when,x,h,z,color)
  if(u<0||u>=1)return
  const glow=.19+size*rise(2.4*u)*.73
  f.fog(x,h,z,glow,glow,glow,color,.78*(1-u)**2)
  f.fog(x,h,z,glow*1.38,glow*1.38,glow*1.38,color,.28*life(u),1)
  star(f,x,h,z,size*.49,3,sat(1-u*8))
  petals(f,u,x,h,z,size,color,index*420,small)
}

function festival(f,t,{hit}){
  bloom(f,t,0,hit,-1.55,1.96,.29,1.88,'#11f8eb')
  bloom(f,t,1,hit+.049,.08,2.52,-.72,2.07,'#8b59ff')
  bloom(f,t,2,hit+.087,1.76,1.86,.31,1.83,'#ff3159')
  bloom(f,t,3,hit+.232,-2.14,2.96,-.13,1.04,'#ffab2c',true)
  bloom(f,t,4,hit+.293,1.73,3.18,-.34,1.11,'#369cff',true)
  bloom(f,t,5,hit+.354,-.14,1.48,.76,1.39,'#ffc844',true)
}
export const sky={slag,mountain,sword,opal,festival}
