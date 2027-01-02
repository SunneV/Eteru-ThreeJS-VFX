import {clamp,ease,tau} from './flightMotion.js'
import {root,hub,sweep,release,width,tracer,fold,tilt} from './starFlow.js'
const {cos,sin,PI,min,max,hypot}=Math

function sword(f,t){
  const cut=1.13-(t-.42)/1.24
  for(let i=0;i<62;i++){
    const y=.056+(i+.5)*1.074/62,w=width(y),alpha=1-ease((t-release(y)+.028)*12)
    if(!alpha)continue
    for(const dir of [-1,1]){
      const x=root+.5*w*dir
      f.gem(x,y,0,w*.51,.0098,.023,i<11?0:dir>0?1:2,alpha,0,dir*.15,0,'box')
      if(i>=11)f.line(root+dir*w,y-.01,0,root+dir*w,y+.011,0,.0029,3,alpha)
    }
    if(i%4===0)f.fog(root,y,0,w*1.6,.15,.13,1,.28*alpha)
  }
  for(const d of [-1,1]){
    f.gem(root+d*.143,.291,0,.144,.034,.034,1,1-ease((t-1.42)*10),0,0,d*.28)
    f.gem(root+d*.065,.343,0,.036,.127,.021,1,1-ease((t-1.34)*10),0,0,-d*.42)
  }
  f.gem(root,.282,.045,.053,.085,.043,'#ff4013',1-ease((t-1.44)*12))
  f.gem(root,.072,0,.044,.062,.04,1,1-ease((t-1.7)*12))
  if(cut>.04&&cut<1.13){
    f.fog(root,cut,0,.28,.078,.18,2,.95)
    f.line(root-width(cut),cut,0,root+width(cut),cut,0,.004,3)
  }
}

function bloom(f,t){
  const open=fold(t),hold=1-ease(t-19.12),charge=ease((t-10.3)/2.75)
  const red=ease((t-10.3)*5)*hold
  const pulse=ease((t-7.65)*10)*(1-ease((t-7.77)*1.93))
  const flash=ease((t-10.3)*32)*(1-ease((t-10.38)*1.4))
  const radius=(.25+.17*charge+.023*sin(t*12))*hold
  const angle=tilt(t),c=cos(angle),s=sin(angle)
  f.fog(root,hub,0,radius*1.7,radius*1.7,radius*1.7,1,open*hold)
  f.gem(root,hub,0,radius*.55,radius*.55,radius*.55,red?'#c6100b':2,open*hold,0,t,0,'orb')
  for(let j=0;j<4;j++){
    const a=PI*.5*j+.24*t+PI*.25
    let x,y,z
    for(let i=0;i<=42;i++){
      const v=i/42,b=v*tau
      const l=.64-.59*cos(b),w=.38*sin(b)*(.73+.34*l)
      const dx=l*cos(a)-w*sin(a),dy=l*sin(a)+w*cos(a)
      const X=root+dx,Y=hub+c*dy,Z=s*dy
      if(i)f.line(x,y,z,X,Y,Z,.009,1,open*hold*.8)
      if(i%4===0)f.fog(X,Y,Z,.195,.19,.19,1,open*hold*.46)
      x=X;y=Y;z=Z
    }
    const b=a+PI*.25,d=1.18*red+flash*.76
    const X=d*cos(b),Y=d*sin(b)*c,Z=d*sin(b)*s
    for(let i=0;i<18;i++){
      const v=i/18,u=(i+1)/18
      f.line(root+X*v,hub+Y*v,Z*v,root+X*u,hub+Y*u,Z*u,.049*(1-v)**.8,'#ff1305',red)
      f.line(root+X*v,hub+Y*v,Z*v,root+X*u,hub+Y*u,Z*u,.015*(1-v),2,.46*red+.54*flash)
      const off=(f.rand(i+27*j)-.5)*.51*flash
      f.line(root+X*v,hub+Y*v,Z*v,root+X*u-off*sin(b),hub+Y*u+c*off*cos(b),Z*u+s*off*cos(b),.005,1,flash)
    }
    for(let i=0;i<8;i++){
      const k=i/8,r=.22*(1-k)
      f.fog(root+X*k,hub+Y*k,Z*k,r,r,r,'#ff1804',red*.8+flash)
    }
  }
  if(pulse){
    const d=.26+2.29*(1-(1-clamp((t-7.65)/.65))**3)
    f.fog(root,hub,0,d,d,d,'#ededff',pulse*.075,3)
    for(let i=0;i<57;i++){
      const a=i*2.4,h=d*(.87+.28*f.rand(i))
      f.fog(root+h*cos(a),hub+h*sin(a)*c,h*sin(a)*s,.42,.18,.34,3,.21*pulse,1,a,t,a)
    }
  }
}

function laser(f,t,x){
  const power=ease((t-13.1)*34)*(1-ease((t-17.63)*14.3))
  const d=ease((t-13.1)/.08),dx=(x-root)*d,dy=(.04-hub)*d
  const r=.068+.145*(1-ease((t-13.23)/.22))
  const a=Math.atan2(-dx,dy),h=hypot(dx,dy)
  f.line(root,hub,0,root+dx,hub+dy,0,r*.42,2,power)
  for(let j=0;j<8;j++){
    const k=(j+.5)/8
    f.fog(root+dx*k,hub+dy*k,0,r*2,h*.14,r*2,1,power*.94,0,0,0,a)
  }
  for(let j=0;j<64;j++){
    const b=j*2.4,k=(f.rand(j)+t*2.4)%1
    const X=root+dx*k+r*cos(b),Y=hub+dy*k+r*sin(b),Z=r*sin(b)
    f.line(X,Y,Z,X-dx*.09,Y-dy*.09,Z,.004,1,power*sin(k*PI))
  }
  if(t<13.18)return
  f.fog(x,.11,0,.47,.54,.48,2,power,2)
  for(let j=0;j<80;j++){
    const u=(f.rand(j)+t*1.91)%1,b=2.4*j
    const X=sweep(t-u*.42)+u*cos(b)*.63,Y=.1+u*(1-u)*3.81*f.rand(j+51),Z=u*sin(b)*.73
    f.line(X,Y,Z,X+.074*cos(b),Y+.097*(1-2*u),Z+.074*sin(b),.006,2,power*(1-u))
  }
}

function scar(f,t,x){
  const fade=1-ease((t-19.65)/1.35)
  for(let j=0;j<64;j++){
    const p=sweep(13.18+4.52*j/63),z=.045*sin(j*1.37)
    if(p>x)break
    const heat=1-ease((t-13.18-4.52*j/63)*.48)
    f.line(p,.041,z,min(x,sweep(13.18+4.52*(j+1)/63)),.041,.045*sin((j+1)*1.37),.031,1,fade)
    if(j%2===0)f.fog(p,.07,z,.19,.11+.25*heat,.16,1,fade*.88,2)
    for(const sign of [-1,1]){
      const w=.063+.095*f.rand(j+8*sign)
      f.gem(p,w*.47,z+sign*.14,.128,w,w*.64,'#582233',fade,j,0,j*.63,'rock')
      if(j%3===0)f.line(p,.036,z,p+.16*sin(j),.036,z+sign*.68*f.rand(j+3),.007,1,fade)
    }
  }
  for(let j=0;j<6;j++){
    const u=clamp((t-17.72-.16*j)/2.2)
    if(!u||u===1)continue
    const X=-1.24+j*.89,spread=1-(1-u)**5,cool=ease((u-.17)*2.12)
    f.fog(X,.18,0,spread,.42*spread,spread,1,.29*(1-cool),3)
    for(let k=0;k<34;k++){
      const a=k*2.4,r=spread*(.43+.58*f.rand(k+j*71))
      const dx=r*cos(a),dz=r*sin(a),h=.14+u*(2.3+4*f.rand(j*34+k)-7*u)
      if(h<=.045)continue
      f.line(X+dx*.92,h-.075,dz*.92,X+dx,h,dz,.009,2,1-u)
      if(k%3===0)f.gem(X+dx,h,dz,.067,.09,.04,0,1-u*u,a,t+k,j,'rock')
    }
    for(let i=0;i<8;i++){
      const b=2.4*i,r=.13+.33*spread,w=(.23+.36*f.rand(j*15+i))*spread
      const y=.16+u*1.5+spread*.71*f.rand(j*15+i+70)
      const px=X+r*cos(b)+u*u*.32,pz=r*sin(b)
      f.fog(px,y,pz,w,w*1.41,w,'#462c42',min(1,.57+cool)*(1-u**3),1)
      f.fog(px,y-.08,pz,w,w*1.16,w,i%3?1:2,(1-cool)*.79,2)
    }
  }
}

export function crucible(f,phase){
  const t=phase*21
  if(t<1.86)sword(f,t)
  const p:{x?:number,y?:number,z?:number}={},q:{x?:number,y?:number,z?:number}={}
  for(let i=0;i<180;i++){
    const a=tracer(i,t,f.rand,p)
    tracer(i,t-.07,f.rand,q)
    const w=.011+.017*f.rand(i+25)
    f.line(p.x,p.y,p.z,q.x,q.y,q.z,w*.26,2,.73*a)
    if(i%8===0)f.fog(p.x,p.y,p.z,w*3,w*3,w*3,1,.5*a)
    if(i%4===0)f.gem(p.x,p.y,p.z,w*.28,w,w*.26,2,a,t,i,t+i)
  }
  if(t>4.85&&t<20.12)bloom(f,t)
  if(t>13.1&&t<17.7)laser(f,t,sweep(t))
  if(t>13.18)scar(f,t,sweep(t))
}
