import {tau,sat,ease,seal,sparks,cracks,wave} from './fieldsMotifs.js'
const {cos,sin,PI,max,min}=Math

export function wellspring(f,t){
  seal(f,t,2.1)
  wave(f,(2*t)%1,.11,1.96)
  f.fog(0,.92,0,1.4,1.98,1.4,1,.43)
  for(let i=0;i<9;i++){
    const a=tau*i/9+t
    f.ring(.63*cos(a),.08,.63*sin(a),.62,.009,1,.65)
    const p=(t*1.6+i*.38)%1,x=1.27*cos(a),y=.2+2.9*p,z=1.27*sin(a)
    const w=sin(PI*p)*.15
    f.line(x,y-w,z,x,y+w,z,.032,2,w*6)
    f.line(x-w,y,z,x+w,y,z,.032,2,w*6)
    f.fog(x,y,z,.26,.26,.26,1,w*4)
  }
  sparks(f,t,1.8,3,44)
}

export function embers(f,t){
  seal(f,t,2.05)
  cracks(f,t,1.64)
  for(let i=0;i<42;i++){
    const a=tau*i/42,r=.3+1.24*f.rand(i),p=(f.rand(i+112)+3*t)%1
    const h=.29+sin(p*PI)*(.34+.91*f.rand(i+300))
    const x=r*cos(a),z=r*sin(a)
    f.fog(x,.35*h,z,.31,h,.29,1,.68,2,.17*sin(21*t+i),0,.22*cos(a))
    f.fog(x,.15,z,.14,h*.43,.14,2,.85,2)
  }
  sparks(f,2*t,1.62,2.4,110)
}

export function compass(f,t){
  seal(f,-t,2.08)
  f.fog(0,.11,0,2.1,.52,2.1,1,.37,1)
  for(let i=0;i<6;i++){
    const a=i*tau/6,c=cos(a),s=sin(a),h=.52+.72*sin(PI*t)
    const r=1.6*ease(t*4)
    f.line(0,.1,0,r*c,.1,r*s,.022,2)
    for(let j=1;j<=3;j++)for(let k=-1;k<=1;k+=2){
      const x=r*c*j/4,z=r*s*j/4
      f.line(x,.1,z,x+r*.23*cos(a+k),.1,z+r*.23*sin(a+k),.015,2)
    }
    const p=(t*1.7+i*.37)%1
    f.fog(c*r,.16,s*r,.29,h,.29,1,.65)
    f.gem(c*r,.26+p*h,s*r,.09,.26,.09,2,sin(p*PI),.15,t*8)
  }
  sparks(f,t,1.75,2.3,96)
}

export function matrix(f,t){
  const reach=3.4*ease(t*3),y=.43+.19*sin(6*t)
  f.fog(0,y,0,2.3,.46,2.3,1,.35)
  for(let i=0;i<=5;i++){
    const d=i*.68-1.7
    f.line(-1.7,y,d,reach-1.7,y,d,.013,1)
    f.line(d,y,-1.7,d,y,reach-1.7,.013,1)
  }
  for(let i=0;i<9;i++){
    const step=t*3+i*.3+(f.variant?f.rand(71+i):0),p=step%1,column=(i+Math.floor(step))%3
    const x=(column-1+ease(p)*(column===2?-2:1))*1.13
    const z=(Math.floor(i/3)-1)*1.13,h=y+.42+.96*sin(PI*p)
    f.line(x,y,z,x,h,z,.008,2,.39)
    f.fog(x,h,z,.34,.49,.34,1,.64)
    f.gem(x,h,z,.12,.27,.12,2,.84,0,t*8)
    for(let k=0;k<4;k++){
      const a=k*PI/2+step
      f.line(x+.29*cos(a),h,z+.29*sin(a),x-.29*sin(a),h,z+.29*cos(a),.019,2)
    }
  }
}

export function bind(f,t){
  const r=1.66-1.12*ease(t*1.5)
  f.fog(0,1.16,0,r,1.53,r,1,.6,1)
  for(let i=0;i<3;i++){
    const a=tau*i/3+2*t
    const u=1.4*cos(a),v=1.4*sin(a)
    f.ring(u,.08,v,.47,.036,2,1,0,0,0,a,PI*1.6)
    f.line(u+.47*cos(a),.08,v+.47*sin(a),.65*cos(a-1),.08,.65*sin(a-1),.034,1)
    let x=u,y=.08,z=v
    for(let k=1;k<=51;k++){
      const p=k/51,b=a+p*8,w=r*(1-.46*sin(PI*p))
      const X=cos(b)*w,Y=2.65*p,Z=sin(b)*w
      f.line(x,y,z,X,Y,Z,.034,1)
      if(k%3===0)f.gem(X,Y,Z,.076,.13,.076,2,.89,b,b,0,'box')
      x=X;y=Y;z=Z
    }
  }
}

export function dunes(f,t){
  for(let i=0;i<3;i++){
    const a=tau*i/3,b=a+tau/3,p=(2*t+i/3)%1
    for(let j=0;j<2;j++){
      const r=2.3-.23*j
      f.line(r*cos(a),.07,r*sin(a),r*cos(b),.07,r*sin(b),.027,j+1)
    }
    const h=.24+sin(PI*p)**2
    for(let j=0;j<9;j++){
      const x=cos(a)+.47*cos(j*2.4),z=sin(a)+.47*sin(j*2.4)
      f.fog(x,.08,z,.59,h*(.42+.45*f.rand(j)),.6,1,.73,1)
    }
    f.gem(cos(a),0,sin(a),.77,h*.71,.76,1,.83,0,t,0,'rock')
  }
  const n=f.count(154)
  for(let i=0;i<n;i++){
    const p=(f.rand(i)+1.4*t)%1,a=3*p+10*i,r=2.4*(1-p)
    f.gem(r*cos(a),.08+p*f.rand(i+12),r*sin(a),.028,.024,.044,2,.82,a,t)
  }
}

export function venom(f,t){
  seal(f,t,1.94)
  f.fog(0,.12,0,2.18,.68,2.18,1,.74,1)
  for(let i=0;i<13;i++){
    const a=tau*i/13,r=1.42*f.rand(i+30)
    const p=(1.87*t+f.rand(i))%1,x=r*cos(a),z=r*sin(a)
    const h=.08+min(.77,p)*1.1,w=(.14+.31*f.rand(i+100))*ease(p*4)
    if(p<.77){
      f.fog(x,h,z,w,w,w,1,.82,3)
      f.ring(x,h,z,w*.81,.008,2,.73,1.36,0,0,.4,1.49)
    }else{
      const k=(p-.77)/.23
      f.ring(x,.11,z,w+k*.54,.018,2,1-k)
      for(let j=0;j<6;j++)f.gem(x+k*.5*cos(j),h+.34*sin(4*k),z+k*.5*sin(j),.036,.07,.036,2,1-k)
    }
  }
}

export function relic(f,t){
  seal(f,t,2.14)
  const p=sat((t-.38)/.62),y=.78+2.57*(1-ease(t/.38))
  f.fog(0,y,0,.89,1.22,.89,1,.54)
  f.gem(0,y,0,.45,.76,.45,2,1,PI,t*3,0,'cone')
  for(let j=0;j<3;j++){
    const a=t*3+j*tau/3,b=a+tau/3
    f.line(0,y-.76,0,.89*cos(a),y+.76,.89*sin(a),.018,1)
    f.line(.89*cos(a),y+.76,.89*sin(a),.89*cos(b),y+.76,.89*sin(b),.018,1)
    for(let i=1;i<=13;i++){
      const d=i/14,u=y-.76+1.52*d
      f.line(d*.89*cos(a),u,d*.89*sin(a),d*.89*cos(b),u,d*.89*sin(b),.011,1,.6)
    }
    f.ring(0,.1+.16*j,0,1.28-j*.21,.014,j%2+1)
  }
  if(p>0){
    wave(f,p,.11,2.52)
    wave(f,max(0,p*1.49-.49),.17,2.14)
    for(let i=0;i<36;i++){
      const d=.44+1.91*p,h=(.31+1.58*f.rand(i))*sin(PI*p)
      f.gem(d*cos(i*7),h,d*sin(i*7),.09,.12,.08,0,1-p,p*12+i,p*4,0,'rock')
    }
  }
}
