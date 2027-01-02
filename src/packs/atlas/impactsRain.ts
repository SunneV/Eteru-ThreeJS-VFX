import {spiral} from './impactsHeat.js'
import {tau,turn,remap,sat,rise,life,ripple,cracks,debris,seal,star} from './impactsKit.js'
const {cos,sin,PI}=Math

function rime(f,t,{hit}){
  f.fog(0,.15,0,2.4,.28,2.4,1,.47,1)
  for(let i=0;i<64;i++){
    const a=turn*i,d=.42+f.rand(i+25)*1.84
    const h=(f.rand(i+156)+t*1.6)%1
    f.gem(d*cos(a),h*.68,d*sin(a),.024,.082,.026,2,life(h),t*3,a,t*4)
  }
  for(let i=0;i<13;i++){
    const a=turn*i,d=.18+i*.149,x=d*cos(a),z=d*sin(a)
    const v=(t-hit-i*.049)/.24
    if(v< -1)continue
    if(v<0){
      const h=3.63*(1-(1+v)**2)
      f.gem(x,.47+h,z,.11,.47,.11,2,1,0,t*8,0)
      for(let j=0;j<4;j++){
        const b=t*7+Math.PI*.5*j
        f.gem(x+.07*cos(b),h+.56,z+.07*sin(b),.063,.35,.063,j%2?1:2,.93,.13*sin(b),b,-.13*cos(b))
        f.line(x+.13*cos(b),h+.68,z+.13*sin(b),x+.21*cos(b),h+1.94,z+.21*sin(b),.012,2,.81)
      }
      f.fog(x,h+.74,z,.22,.85,.22,1,.82)
      f.ring(x,.04,z,.29,.012,1,1+v)
    }else{
      const r=.31+.4*sat(v)
      f.fog(x,.11,z,r,.23,r,2,.81*(1-.18*v),1)
      debris(f,v,20,x,.02,z,.36,'crystal',2)
      if(v<1)star(f,x,.13,z,.44,2,life(v))
    }
  }
}

function fetters(f,t,{hit}){
  f.fog(0,.17,0,2,.34,2,1,.46,1)
  seal(f,-t,0,.03,0,1.98,1,.71)
  for(let i=0;i<3;i++)seal(f,t,1.55*cos(turn*i),3.72,1.55*sin(turn*i),.51,2,.74)
  for(let i=0;i<9;i++){
    const b=tau*(i%3)/3+i*.63,d=1.42-.08*i,x=d*cos(b),z=d*sin(b)
    const v=(t-hit-.214*Math.floor(i/3)-.021*(i%3))/.26
    if(v< -1||v>1)continue
    // Squares are linked in alternating planes along the oblique path.
    for(let j=0;j<20;j++){
      const y=j*.23-4.1*v
      if(y<.08||y>4.5)continue
      const X=x*(1-y*.56),Z=z*(1-y*.56),p=b+(j%2)*PI*.5
      const dx=.085*cos(p),dz=.085*sin(p),sx=.09*x,sz=.09*z
      for(let k=-1;k<=1;k+=2){
        f.line(X+dx*k+sx,y-.16,Z+dz*k+sz,X+dx*k-sx,y+.16,Z+dz*k-sz,.023,1)
        f.line(X+sx*k-dx,y-.16*k,Z+sz*k-dz,X+sx*k+dx,y-.16*k,Z+sz*k+dz,.023,2)
      }
    }
    f.fog(x,.16,z,.5,.5,.5,1,sat(1-v))
    if(v>0){
      debris(f,v,30,x,.05,z,.46,'crystal',1)
      cracks(f,v,5,x,z,.45)
      for(let j=0;j<6;j++)f.gem(x+sin(j)*.42,v*f.rand(i*6+j)*1.32,z+cos(j)*.42,.045,.099,.045,2,1-v,t,turn*j,t)
    }
  }
}

function arrow(f,x,h,z,s,c){
  s*=.65
  f.line(x,h+.23*s,z,x,h+1.48*s,z,.025*s,c)
  f.line(x,h+1.38*s,z,x,h+2.42*s,z,.011*s,c,.44)
  f.gem(x,h+.19*s,z,.092*s,.31*s,.083*s,c)
  for(let j=-1;j<=1;j+=2){
    f.gem(x+j*.096*s,h+.34*s,z,.034*s,.186*s,.038*s,2,1,0,0,-.52*j)
    f.line(x,h+1.25*s,z,x+s*.16*j,h+1.64*s,z,.026*s,c)
  }
  f.gem(x,h+.21*s,z,.115*s,.25*s,.115*s,2,1,0,0,PI,'cone')
  for(let j=-1;j<=1;j+=2)f.gem(x+j*.045*s,h+1.28*s,z,.039*s,.21*s,.038*s,c,1,0,0,-.33*j)
}

function quills(f,t,{hit}){
  seal(f,-t,0,.03,0,2.46,1,.94)
  seal(f,t,0,.16,0,1.76,'#9922ff',.72)
  for(let i=0;i<7;i++){
    const b=t+i*tau/7
    f.gem(2.23*cos(b),.14,2.23*sin(b),.23,.052,.11,'#ffb62c',.91,0,-b,0)
  }
  f.fog(0,.14,0,2.21,.47,2.21,1,.55,1)
  for(let i=0;i<64;i++){
    const a=turn*i,d=.12+1.97*Math.sqrt(i/63),x=d*cos(a),z=d*sin(a)
    const v=(t-hit-.45*d/2-.078*f.rand(i))/.31
    if(v< -1||v>=1)continue
    if(v<0){
      arrow(f,x,-3.6*v,z,.71,'#ffb631')
      f.fog(x,.43-3.6*v,z,.063,.58,.063,1,.84)
    }
    else{
      const y=v*(2.45*f.rand(i)+.9)
      star(f,x,.21,z,.39*(1-v),2)
      if(v<.62)arrow(f,x,-v*.22,z,.51,'#ffc429')
      f.fog(x,.22,z,.27,.68,.27,'#fdb255',life(v))
      f.gem(x+.26*cos(a+t*8),y,z+.29*sin(a+t*8),.065,.233,.025,'#ffbf57',life(v),t*4,a,1.24*v)
    }
  }
  ripple(f,remap(t,.53),2.9,0,0,1)
}

function sovereign(f,t,{hit}){
  const u=remap(t,hit),a=sat(1-u*1.6)
  seal(f,t,0,.05,0,2.15,1,a)
  seal(f,-t,0,3.54,0,1.7,'#399aff',a)
  f.fog(0,3.5,0,1.9,.37,1.9,'#409cff',.64*a)
  for(let i=0;i<65;i++){
    const b=i*turn,d=.75+.96*f.rand(i),x=d*cos(b),z=d*sin(b)
    const v=sat((t-.39*f.rand(i))/.25)
    if(!v)continue
    arrow(f,x,3.72*(1-v*v),z,.77,i%3?'#3d9fff':'#ffb51e')
    if(v===1)f.fog(x,.34,z,.19,.68,.19,1,.65*a)
  }
  if(t>hit-.23)arrow(f,0,3.7*(1-sat((t-hit+.23)/.23)**2),0,2.11,1)
  if(!u)return
  f.fog(0,1.78,0,.81,2.54,.81,2,life(u))
  for(let i=0;i<4;i++)spiral(f,t*8+i*turn,0,0,.61+.13*i,3.51,1.73,i%2?1:'#68bcff',life(u))
  ripple(f,u)
  cracks(f,u)
  debris(f,u)
}

function archers(f,t,{hit}){
  f.fog(0,.14,0,1.59,.48,1.59,1,.48,1)
  for(let i=0;i<3;i++){
    const a=turn*i,x=1.72*cos(a),z=1.72*sin(a),h=3.1+.44*sin(a)
    const c=i%2?1:'#327dff',alpha=sat(4-4.5*t)
    seal(f,t*5,x,h,z,.69,c,alpha)
    f.fog(x,h,z,.72,.24,.72,1,alpha)
    for(let k=0;k<11;k++){
      const b=-t*6+tau*k/11
      f.gem(x+.59*cos(b),h,z+.59*sin(b),.041,.16,.041,k%2?1:c,alpha,.6*sin(b),b,-.6*cos(b))
    }
    for(let j=0;j<3;j++){
      const v=(t-hit-.205*j-.044*i)/.27
      if(v< -1||v>1)continue
      const X=.69*cos(a+j),Z=.69*sin(a+j)
      if(v<0){
        const p=X-(x-X)*v,q=Z-(z-Z)*v
        f.line(p,-h*v,q,p+(x-X)*.26,h*(.26-v),q+(z-Z)*.26,.029,2)
        f.fog(p,-h*v,q,.21,.25,.21,c,.93)
        f.gem(p,-h*v,q,.094,.13,.094,2)
        for(let l=0;l<12;l++){
          const w=l/12,b=t*33+l*.37
          const px=p+(x-X)*.61*w,pz=q+(z-Z)*.61*w
          f.fog(px+.12*cos(b),h*(w*.61-v),pz+.12*sin(b),.15,.22,.15,l%2?c:'#ff4ecb',1-w)
        }
      }else{
        f.fog(X,.32,Z,.62,.75,.62,c,life(v),2)
        cracks(f,v,5,X,Z,.58)
        debris(f,v,22,X,.15,Z,.53)
      }
    }
  }
}
export const volleys={rime,fetters,quills,sovereign,archers}
