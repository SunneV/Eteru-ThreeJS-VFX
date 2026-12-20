const {sin,cos,PI,pow,sqrt,min,max}=Math
const TAU=2*PI

function funnel(f,t,s){
  const reach=min(1,.16+4*t,.3+5*(1-t))
  const width=s.storm?1.32:s.sand?1.18:.94
  const twist=TAU*(s.runes?1.1:1.55)
  const speed=t*(s.sand?10:17)
  const lean=sin(5*t)*.35+f.wx*.11
  for(let i=0;i<18;i++){
    const a=TAU*i/18+t*2,d=.7+f.rand(i)*.78
    f.fog(cos(a)*d,.16,sin(a)*d,.74,.19+.21*f.rand(i+12),.6,s.burn?0:1,.32,1)
  }
  for(let j=0;j<3;j++){
    let px,py,pz
    for(let i=0;i<=64;i++){
      const u=i/64,h=reach*u,a=speed+j*TAU/3-twist*u
      const d=(.14+pow(h,1.35)*1.12+.05*sin(17*h+speed))*width
      const x=d*cos(a)+lean*h,y=.09+3.45*h,z=d*sin(a)
      const w=(.2+.22*h)*sin(PI*u)**.38
      if(i%2===1)f.fog(x,y,z,w,w*(s.burn?2.45:1.45),w,s.burn&&j===0?2:1,
        s.burn?.66:.43,s.burn?2:1,cos(a)*.58,0,-sin(a)*.56)
      if(i)f.line(px,py,pz,x,y,z,w*(s.sand?.042:.1),j===1?2:1,s.sand?.34:.73)
      px=x;py=y;pz=z
    }
  }
  // A second, offset current turns the three ribbons into a hollow cone.
  for(let i=0;i<62;i++){
    const u=(f.rand(i+60)+t*.78)%1,h=reach*u,a=speed*1.4-twist*1.7*u+i*2.4
    const radius=width*(.15+.93*h**1.4),w=(.21+.34*h)*sin(PI*u)**.38
    const x=radius*cos(a)+lean*h,z=radius*sin(a)
    f.fog(x,h*3.51,z,w,w*(s.burn?2.45:1.55),w,s.burn?i%6?1:0:i%3?1:2,
      s.sand?.67:s.burn?.59:.31,s.burn?2:1,cos(a)*.67,0,-sin(a)*.67)
  }
  if(s.runes)for(let k=0;k<4;k++){
    const h=(k+t*3)%4/4,r=.42+h*1.14,y=3.45*h*reach+.12
    f.ring(lean*h,y,0,r,.024,2,.75,.13,0,0,speed+h,5.3)
    for(let i=0;i<7;i++){
      const a=i*TAU/7+speed/2
      f.gem(lean*h+cos(a)*r,y-.13*r*sin(a),sin(a)*r,.074,.13,.06,2,.95,0,-a,t)
    }
  }
  const count=f.count(s.sand?160:79)
  for(let i=0;i<count;i++){
    const h=(f.rand(i+840)+t*(.74+f.rand(i+402)))%1
    const a=f.rand(i+80)*TAU+speed-h*5
    const d=(.24+h*f.rand(i+510)*1.57)*width
    const x=cos(a)*d+lean*h,y=.15+3.6*h*reach,z=sin(a)*d
    const w=(.012+.033*f.rand(i+201))*sin(h*PI)
    if(s.burn)f.line(x,y,z,x-w*sin(a),y+3*w,z+w*cos(a),w*.34,2)
    else f.gem(x,y,z,w,s.leaves?3*w:w,s.leaves?w*.26:w,i%3?1:2,.93,a,4*h,a+h*9)
  }
  if(s.storm)storm(f,t)
}

function storm(f,t){
  f.ring(0,.15,0,.4+(t*3%1)*2.1,.033,2,1-(t*3%1))
  const seed=Math.floor(t*33)*90
  for(let k=0;k<3;k++){
    let x=0,y=3.7,z=0
    for(let j=0;j<=23;j++){
      const u=j/23,a=TAU*k/3+t*12-u*5,d=1.56-.7*sin(PI*u)+.5*f.rand(seed+26*k+j)
      const X=cos(a)*d,Y=3.66*(1-u),Z=sin(a)*d
      if(j)f.line(x,y,z,X,Y,Z,.02,'#51bfff',.98)
      x=X;y=Y;z=Z
    }
  }
}

function plume(f,t,s){
  const n=s.steam?55:82
  for(let i=0;i<n;i++){
    const u=(i/n+t*(s.steam?2.32:.93))%1
    const d=(.08+.46*u)*f.rand(i)*(.65+.35*sin(t*4+i))
    const y=.08+3.5*u,a=i*2.4+t*3
    const w=s.steam?.095+u**3*.92:.18+u*.88
    f.fog(cos(a)*d*1.58+u*u*f.wx*.24,y,sin(a)*d*1.58+u*u*f.wz*.24,w,w*1.28,w,
      s.steam?2:i%3?1:0,(1-u**2)*.52,1,cos(a)*.3)
  }
  if(s.steam)for(let i=0;i<f.count(45);i++){
    const u=(t*2+f.rand(i))%1,a=i*2.4
    f.line(u*.4*cos(a),u*2,u*.4*sin(a),u*.4*cos(a),u*2+.11,u*.4*sin(a),.008,2,1-u)
  }
}

function bank(f,t){
  for(let i=0;i<62;i++){
    const a=i*2.4+t*.6,d=sqrt(f.rand(i))*2.4
    const x=cos(a)*d+.47*sin(i+t*5),z=sin(a)*d
    f.fog(x+f.wx*(t-.5)*.24,.12+.23*f.rand(i+60),z+f.wz*t*.18,
      .66+f.rand(i+160)*.6,.18+f.rand(i+90)*.27,.56,i%4?1:2,.33,1,0,a)
  }
}

function puff(f,t){
  const size=1-(1-t)**5
  for(let i=0;i<36;i++){
    const a=i*2.4,d=f.rand(i)*size*(1+t),w=.1+size*.74
    f.fog(d*cos(a)+f.wx*t*t*.26,.38+size*f.rand(96+i)*1.34+.87*t,d*sin(a)+f.wz*t*t*.26,
      w,w,w,i%3?1:2,.69*(1-t)**1.4,1,a)
  }
}

function loom(f,t){
  const strands=f.variant?2+Math.floor(4*f.rand(37)):3
  const open=sin(PI*t),r=.42+open*1.13
  f.fog(0,1.7,0,r*.59,r*.59,r*.59,2,.68,3)
  f.gem(0,1.7,0,.39,r*.8,.39,1,.95,0,t*8,.16)
  for(let j=0;j<strands;j++){
    let px,py,pz
    for(let i=0;i<=72;i++){
      const u=i/72,a=u*TAU+(j%2?-1:1)*t*5+TAU*j/strands
      const d=r*(1+.25*sin(3*a+5*t+j))
      const x=d*cos(a),y=1.7+1.23*sin(2*a+t*7+j)*open,z=d*sin(a)
      const col=f.hue(u+t+j/strands)
      if(i)f.line(px,py,pz,x,y,z,.022,col)
      if(i%3===0)f.fog(x,y,z,.24,.46,.24,col,.43,0,0,a,.4)
      if(i%6===0)f.gem(x,y+t**5,z,.06,.12,.06,2,1,a,0,t*7)
      px=x;py=y;pz=z
    }
  }
}
export const painters={funnel,plume,bank,puff,loom}
