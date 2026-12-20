import {bolt,clamp,ease,halo,sparks,tau} from './flightMotion.js'

const {PI,sin,cos}=Math
const left=-2.23,right=2.23,height=1.48

function well(f,x,r,c=1){
  f.fog(x,height,0,r,r,r,c,.89)
  f.gem(x,height,0,.36*r,.36*r,.36*r,2,.95,0,0,0,'orb')
  halo(f,x,height,0,r*.87,c)
}

function channel(f,r,c=1){
  f.fog(0,height,0,2.77,r,r,c,.85)
  f.line(left,height,0,right,height,0,r*.18,2,.89)
}

function loom(f,t){
  well(f,left,.37)
  well(f,right,.23,2)
  channel(f,.138)
  for(let strand=0;strand<3;strand++){
    let y=height,z=0
    for(let i=1;i<=64;i++){
      const u=i/64,x=left+u*4.46,b=t*22+u*23+strand*tau/3,r=.14+.06*sin(b*.5)
      const Y=height+r*cos(b),Z=r*sin(b)
      f.line(x-4.46/64,y,z,x,Y,Z,.012,strand%2+1,.78)
      if(i%6===0)f.fog(x,Y,Z,.24,.093,.093,1,.42)
      y=Y;z=Z
    }
  }
  sparks(f,right,height,0,t*4,32)
}

function relay(f,t){
  channel(f,.09)
  for(let i=0;i<6;i++){
    const x=left+4.46*i/5,r=.16+.25*(.5+.5*cos(tau*(t*3-i*.43)))**4
    well(f,x,r,i%2+1)
    const p=(t*2+i/6)%1
    halo(f,left+p*4.46,height,0,.26+.36*sin(PI*p),2)
  }
}

function lens(f,t){
  channel(f,.18)
  well(f,left,.46)
  halo(f,left,height,0,.84)
  halo(f,left+.18,height,0,.63,1)
  for(let i=0;i<12;i++){
    const a=i*tau/12+t*4,b=.56+.12*sin(t*16+i*3)
    const y=height+.76*cos(a),z=.76*sin(a)
    f.gem(left,y,z,.063,.17,.071,2,.95,a)
    f.line(left,y,z,left,height+.44*cos(a+.42),.44*sin(a+.42),.009,2)
    f.fog(right,height+b*.63*cos(a),b*.63*sin(a),.24,b,.16,1,.72,0,a,0,.32)
    f.gem(right,height+b*cos(a),b*sin(a),.038,b*.46,.094,2,.78,a)
  }
  sparks(f,right,height,0,t*3,22)
}

function arc(f,t,tether=false){
  well(f,left,tether?.49:.27)
  well(f,right,tether?.49:.29)
  f.fog(0,height,0,2.65,.24,.24,1,.46,1)
  const offset=tether?.26:.072
  for(let i=0;i<(tether?4:2);i++){
    const y=height+offset*cos(i*2+t*9),z=offset*sin(i*2+t*9)
    bolt(f,left,height,0,0,y,z,t,.57,i%2+1,i+5,true)
    bolt(f,0,y,z,right,height,0,t,.57,2,i,true)
    if(tether){
      const x=left+(t*3+i/4)%1*4.46
      f.fog(x,y,z,.37,.31,.31,2,.63,3)
      f.ring(i%2?left:right,height,0,.45,.012,1,.88,t*8,i+t*10)
    }
  }
  if(!tether)sparks(f,right,height,0,t*6,33)
}

function drain(f,t){
  const progress=ease(t)
  well(f,left,.21+progress*.62)
  well(f,right,.21+(1-progress)*.53)
  const front=ease((t-.7)/.3)
  for(let k=0;k<3;k++){
    let y=height,z=0
    for(let i=1;i<=40*(1-front);i++){
      const u=i/40,b=k*tau/3+t*11+u*7
      const x=left+u*4.46,r=.56*sin(u*PI)
      const Y=height+r*cos(b),Z=r*sin(b),pulse=(t*2+u+k/3)%1
      f.line(x-.1115,y,z,x,Y,Z,.014,2,.72)
      if(i%2===0){
        const radius=.07+.17*(1-pulse)**4
        f.fog(x,Y,Z,.24,radius,radius,1,.78,1)
        if(pulse<.09)f.gem(x,Y,Z,.15,.081,.081,2,.97)
      }
      y=Y;z=Z
    }
  }
}

function venom(f,t){
  const back=ease((t-.61)/.34)
  for(let i=Math.ceil(back*41);i<42;i++){
    const u=i/41,a=u*18-t*25
    const x=left+4.46*u,y=height+.72*sin(PI*u)-1.21*u+.14*cos(a),z=.14*sin(a)
    f.fog(x,y,z,.27,.25,.25,1,.62,1)
    f.gem(x,y,z,.17,.092,.099,i%4?1:2,.91,a,0,0,'orb')
  }
  const n=f.count(41)
  for(let i=0;i<n;i++){
    const u=(f.rand(i)+t*2.7)%1,a=f.rand(i+56)*tau
    f.gem(right+u*.88*cos(a),.12+sin(PI*u)*f.rand(i+99),u*.88*sin(a),.054,.077,.054,2,1-u,a,u*8,0,'orb')
  }
  f.fog(right,.12,0,.78,.26,.78,1,.63,1)
  f.ring(right,.04,0,.24+.73*(t*4%1),.027,1,1-t*4%1)
}

function deflect(f,t){
  const x=.75,r=1.02
  f.fog(x,height,0,r,r,r,'#7aceff',.46,3)
  for(let i=0;i<3;i++)f.ring(x,height,0,r,.009,'#bbedff',.53,i*PI/3,t)
  const reach=ease(t*4),cool=ease((t-.65)*3)
  for(let i=0;i<12;i++){
    const u=(t*3+i/12)%1,X=left+(x-r-left)*u
    if(u>reach)continue
    f.fog(X,height+.16*sin(13*u+t*24),.13*cos(u*16+t*24),.49,.31,.31,1,.89*(1-cool),2)
  }
  if(t<.25)return
  const spread=ease((t-.25)*5)
  for(let i=0;i<9;i++){
    const a=tau*i/9+t*2
    for(let j=0;j<10;j++){
      const u=(j/10+t*3)%1
      if(u>spread)continue
      const b=u*2.55,R=1.13+.12*sin(j*12+t*29)+cool*.52
      const w=.41-b*.076+cool*.26
      f.fog(x-R*cos(b),height+R*sin(b)*cos(a)+cool,R*sin(b)*sin(a),
        w,w,w,cool>.36?0:j%3?1:2,.23+.56*sin(b),cool>.36?1:2)
    }
  }
}

function trench(f,t,dark){
  const front=ease(t*6)
  f.fog(0,.15,0,2.48,.21,.36,dark?'#da1046':'#ff6119',.8,2)
  for(let i=0;i<26;i++){
    const x=left+4.46*i/26,d=f.rand(i+15)-.5
    if(i/26>front)break
    const y=.1+sin(PI*clamp(t*1.36-i*.011))*f.rand(i)*1.02
    f.gem(x,y,d*2,.11,.14,.12,4,.93,i,t*8,d,'rock')
    f.line(x,.03,0,x+.15,.046,d,.023,1,.94)
    if(i%4===0)f.fog(x,.34,0,.38,.67,.26,1,.66,2)
  }
}

function discharge(f,t,dark=false){
  const r=.16+ease(t*10)*(dark?.41:.26)
  if(dark){
    f.fog(0,height,0,2.74,r*1.36,r*1.36,'#ff154e',.91,2)
    f.gem(0,height,0,2.56,r*.65,r*.65,4,1,0,0,0,'orb')
    bolt(f,left,height-r,0,right,height-r,0,t,.82,'#ff3e91',1,true)
  }else channel(f,r)
  for(let i=0;i<5;i++){
    const u=(i/5+t*3)%1,x=left+4.46*u
    f.fog(x,height,0,.54,r*1.23,r*1.23,dark?'#ff1757':2,.21,0)
    halo(f,x,height,0,r*(1.15+.62*sin(u*PI)),dark?'#ff3e94':2,.73)
  }
  well(f,right,.61)
  halo(f,right,height,0,.31+1.01*(t*4%1),2,1-t*4%1)
  sparks(f,right,height,0,t*3,54,true)
}

function charge(f,t,hit,dark){
  const p=ease(t/hit)
  if(dark){
    f.fog(left,height,0,.95,.95,.95,'#ed1f75',.93,3)
    f.gem(left,height,0,.72,.72,.72,4,1,0,0,0,'orb')
  }else well(f,left,.21+p*.62)
  for(let i=0;i<4;i++){
    const a=i*PI/2+t*7
    f.ring(left,height,0,.77+.15*sin(i+t*13),.016,i%2+1,.94,a,t*4,.19,t*9,4)
  }
  const n=f.count(68)
  for(let i=0;i<n;i++){
    const a=tau*f.rand(i)+t*5,u=1-(f.rand(i+70)+t*3)%1
    f.gem(left+u*f.rand(i+189)*1.65,height+1.37*u*cos(a),1.37*u*sin(a),.034,.058,.032,2,1-u,a)
  }
}

function cannon(f,t,{hit}){
  charge(f,t,hit,false)
  if(t>hit)discharge(f,(t-hit)/(1-hit))
}

function horizon(f,t,{hit}){
  charge(f,t,hit,true)
  if(t<=hit)return
  const u=(t-hit)/(1-hit)
  discharge(f,u,true)
  trench(f,u,true)
}

function crucible(f,t,{hit}){
  const d=ease((t-.13)*4),x=-1.87
  f.fog(x,height,0,.38,1.56-.89*d,.38,1,.78)
  if(d<1){
    f.gem(x,height,0,.13,1.31,.071,2,1-d,0,t*9)
    f.line(x-.43,.59,0,x+.43,.59,0,.051,1,1-d)
    f.line(x,.18,0,x,.59,0,.076,0,1-d)
  }
  const n=f.count(95)
  for(let i=0;i<n;i++){
    const a=PI/4+i*PI/2+t*2,r=d*(.26+f.rand(i)*.78),s=.03+.06*f.rand(i+110)
    const Y=height+cos(a)*r+(f.rand(i+57)-.5)*2.12*(1-d),Z=r*sin(a)
    const X=x+sin(t*12+i)*.51*sin(PI*d)
    f.line(X-s,Y,Z,X+s,Y,Z,.009,2)
    f.line(X,Y-s,Z,X,Y+s,Z,.009,2)
    if(i<4)f.fog(x,height+.61*cos(a),.61*sin(a),.24,.68,.23,1,d,0,a)
  }
  if(t<=hit)return
  const u=(t-hit)/(1-hit)
  discharge(f,u)
  trench(f,u,false)
}

export const beams={
  loom,relay,lens,drain,venom,deflect,cannon,crucible,horizon,
  fork:(f,t)=>arc(f,t),tether:(f,t)=>arc(f,t,true)
}
