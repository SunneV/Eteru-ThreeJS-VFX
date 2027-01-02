import {weaponScale} from './weaponScale.js'
import {bolt,clamp,ease,halo,sparks,tau} from './flightMotion.js'
import * as impact from './flightImpacts.js'

const {PI,sin,cos}=Math

function fire(f,x,y,t,u,stars=false){
  const c=stars?'#ac3dff':1
  for(let i=0;i<16;i++){
    const a=i/16,b=t*22+a*9,r=(1-a*.7)*(.34+.05*sin(i+t*35))
    f.fog(x-2*a,y+sin(b)*a*.24+a*.16,cos(b)*a*.24,r*1.6,r,r,i%4?c:2,.78-a*.58,2)
  }
  f.gem(x,y,0,.37,.31,.31,2,.97,t*8,0,t*6,'orb')
  f.fog(x,y,0,.54,.49,.49,1,.71,2)
  for(let i=0;i<32;i++){
    const v=(f.rand(i+5)+t*3)%1,a=tau*f.rand(i+73)+t*11
    const r=(.24+.32*sin(PI*v))*(.62+f.rand(i+130)*.56)
    const X=x-v*2.15,Y=y+cos(a)*r+.31*v,Z=sin(a)*r
    f.fog(X,Y,Z,.46*(1-v)+.09,.12,.15,i%3?c:1,(1-v)*.86,2)
    f.line(X,Y,Z,X-.22,Y+.054,Z,.012,2,1-v)
  }
  if(stars)for(let i=0;i<3;i++){
    const b=t*17+tau*i/3,Y=y+.52*sin(b),Z=.52*cos(b)
    f.gem(x-.27,Y,Z,.09,.09,.09,'#ffb331',1,0,0,0,'orb')
    f.fog(x-.41,Y,Z,.41,.13,.13,1,.95,2)
  }
  sparks(f,x-.22,y,0,t*3,20)
}

function needle(f,x,y,t){
  f.gem(x,y,0,.73,.11,.11,3)
  for(let i=0;i<4;i++){
    const a=PI*i*.5+t*12
    f.gem(x-.27,y+.12*cos(a),.12*sin(a),.33,.092,.032,1,1,a,0,-.52)
  }
  f.fog(x-.49,y,0,1.3,.24,.24,1,.93)
  for(let j=0;j<4;j++)bolt(f,x-1.6,y,0,x+.32,y,0,t,.56,j%2+1,j,false)
  sparks(f,x-.48,y,0,t*4,15)
}

function splinter(f,x,y,t){
  f.fog(x-.48,y,0,1.27,.33,.33,1,.76,1)
  f.gem(x,y,0,.72,.16,.16,2,1,t*13)
  for(let i=0;i<6;i++){
    const a=i*tau/6+t*12
    f.gem(x-.32,y+.21*cos(a),.21*sin(a),.49,.081,.081,1,.93,a,0,-.28)
  }
  const n=f.count(36)
  for(let i=0;i<n;i++){
    const u=(t*4+f.rand(i+29))%1,b=f.rand(i)*tau
    f.gem(x-u*1.9,y+u*.44*sin(b),u*.44*cos(b),.091,.028,.018,2,1-u,b,u*6,b)
  }
}

function braid(f,x,y,t,u,wind=false){
  for(let i=0;i<(wind?5:3);i++){
    const a=t*17+i*tau/(wind?5:3),r=wind?.02:.43*(1-ease((u-.8)*5))
    let py=y+r*cos(a),pz=r*sin(a)
    if(!wind)f.gem(x,py,pz,.37,.12,.12,2,.98,a)
    for(let j=1;j<=36;j++){
      const v=j/36,b=a-v*(wind?5:8),q=wind?.54*sin(PI*v):r
      const Y=y+cos(b)*q,Z=sin(b)*q,X=x-2.67*v
      f.line(X+2.67/36,py,pz,X,Y,Z,.024-.018*v,i%2+1,1-v*.83)
      if(j%4===1)f.fog(X,Y,Z,.36,.15,.15,1,.69*(1-v))
      if(!wind&&j%6===1)f.gem(X,Y,Z,.061,.061,.061,2,1-v,b,b)
      py=Y;pz=Z
    }
  }
  f.fog(x-.45,y,0,.98,.18,.18,2,wind?.84:.25)
  if(wind)f.gem(x-.21,y,0,.48,.082,.082,2)
}

function wheel(f,x,y,t){
  f.ring(x,y,0,.74,.082,1,1,PI/2)
  f.ring(x,y,0,.64,.029,2,.96,PI/2)
  for(let i=0;i<12;i++){
    const a=i*tau/12-t*16,c=cos(a),s=sin(a)
    f.gem(x+c*.84,y+s*.84,0,.15,.28,.11,2,.96,0,0,a-1.83,'cone')
    f.fog(x+c*.74,y+s*.74,0,.25,.35,.19,1,.78,0,0,0,a)
    const v=(t*4+i/12)%1
    f.fog(x-v*2,y+sin(i)*.67,0,.32,.14,.26,2,(1-v)*.55,1)
  }
  sparks(f,x-.35,y,0,t*2,28)
}

function glaive(f,x,y,t){
  for(let k=0;k<4;k++){
    const b=t*13-k*.94
    let px,py,pz
    for(let i=0;i<=24;i++){
      const u=i/24,a=(u-.5)*3.54
      const X=x-.49*k+.68*cos(a),Y=y+.78*sin(a)*cos(b),Z=.78*sin(a)*sin(b)
      if(i)f.line(px,py,pz,X,Y,Z,.017+.122*sin(PI*u),k?0:1,1-k*.22)
      if(i%3===0)f.fog(X,Y,Z,.28,.28,.28,1,.83-k*.18,1)
      if(k>1)f.gem(X-.24*f.rand(i),Y+.31*f.rand(i+28),Z,.11,.02,.025,1,.51,t*7,k)
      px=X;py=Y;pz=Z
    }
  }
}

function arrow(f,x,y,t,u){
  const d=ease(t*6)
  f.line(x-.97,y,0,x+.34,y,0,.037,2)
  f.gem(x+.32,y,0,.22,.46,.22,1,1,t*14,0,-PI/2,'cone')
  f.fog(x-.32,y,0,1.54,.35,.35,1,.94)
  for(let i=0;i<3;i++){
    const a=t*16+i*tau/3,Y=y+.52*cos(a)*d,Z=.52*sin(a)*d
    bolt(f,x-1.5,Y,Z,x+.47,y,0,t,.48,2,i,false)
    f.gem(x-.81,y+.11*cos(a),.11*sin(a),.21,.098,.032,1,1,a,0,-.5)
  }
  if(!u)halo(f,x,y,0,.17+d*.72,2)
}

function pike(f,x,y,t,u){
  const d=1-ease(t*3.4)
  f.fog(x-.16,y,0,1.46,.46,.46,1,.67,1)
  f.gem(x,y,0,1.31,.2,.2,2,1-d,t*7)
  f.line(x-1.57,y,0,x+.14,y,0,.046,2,1-d)
  for(let i=0;i<4;i++){
    const a=PI*i/2+t*9
    f.gem(x-.64,y+.24*cos(a),.24*sin(a),.68,.112,.093,1,1-d,a,0,-.28)
    f.line(x-1.19,y+.48*cos(a),.48*sin(a),x+.81,y,0,.019,2,1-d)
  }
  for(let i=0;i<18;i++){
    const a=i*2.4+t*8,b=.3+f.rand(i)*.93,r=.16+d*b
    const Y=y+r*cos(a),Z=r*sin(a),X=x-.61+i*.054
    f.gem(X,Y,Z,.47,.074,.069,i%2+1,.97,a,d*3,-.24-d*4)
    if(!u)f.line(X,Y,Z,X+.096,y+(r+.14)*cos(a-.19),(r+.14)*sin(a-.19),.008,2,.6)
  }
  if(u)halo(f,x-.74,y,0,.43,2)
}

function shot(head,impact,delay=0,ground=false){
  return (f,t,{hit})=>{
    const u=clamp((t-delay)/(hit-delay))
    const y=ground?1.68-1.33*u*u:1.47+.25*sin(PI*u)
    const x=-1.85+3.46*u
    if(t<hit)head(weaponScale(f,x,y,0,head===pike||head===arrow?.61:.75),x,y,t,u)
    else impact(f,x,y,t,(t-hit)/(1-hit))
  }
}

export const shots={
  comet:shot(fire,impact.inferno,0,true),
  vesper:shot((f,x,y,t,u)=>fire(f,x,y,t,u,true),impact.starfall),
  needle:shot(needle,impact.lightning),
  splinter:shot(splinter,impact.frost),
  cipher:shot(braid,impact.runeGate),
  wheel:shot(wheel,impact.rotor),
  glaive:shot(glaive,impact.singularity),
  drill:shot((f,x,y,t,u)=>braid(f,x,y,t,u,true),impact.cyclone),
  arrow:shot(arrow,impact.thunder,.21),
  pike:shot(pike,impact.glacier,.3)
}
