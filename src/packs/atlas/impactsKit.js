const {PI,min,max,sin,cos,sqrt,floor}=Math
export const tau=PI*2
export const turn=2.39996323
export const sat=x=>min(1,max(0,x))
export const rise=x=>1-(1-sat(x))**3
export const life=x=>sat(8*x)*sat(2-2*x)
export const remap=(t,start)=>sat((t-start)/(1-start))

export function fork(f,t,x,y,z,X,Y,Z,color=2,width=.021,alpha=1,seed=0){
  let a=x,b=y,c=z
  const k=seed*31+floor(t*28)*137
  for(let i=1;i<=12;i++){
    const u=i/12,j=.35*sin(PI*u)
    const p=x+(X-x)*u+j*(f.rand(k+i)-.5)
    const q=y+(Y-y)*u+j*(f.rand(k+i+20)-.5)
    const r=z+(Z-z)*u+j*(f.rand(k+i+40)-.5)
    f.line(a,b,c,p,q,r,width*(1-.66*u),color,alpha)
    if(i===4||i===8){
      const dx=f.rand(k+i+77)-.5,dz=f.rand(k+i+90)-.5
      f.line(a,b,c,a+dx,b-.19,c+dz,width*.48,color,alpha)
      f.line(a+dx,b-.19,c+dz,a+dx*1.3,b-.55,c+dz*1.7,width*.21,color,alpha)
    }
    a=p;b=q;c=r
  }
}

// A fixed launch direction per particle keeps fragments on the same path after a seek.
export function debris(f,u,n=42,x=0,y=0,z=0,size=1,shape='rock',color=0){
  if(u<=0||u>=1)return
  const count=f.count(n)
  for(let i=0;i<count;i++){
    const a=turn*i,d=(.5+2.25*f.rand(i))*size*u
    const h=y+size*u*(3+7*f.rand(i+150)-9*u)
    if(h<0)continue
    const w=(.025+.115*f.rand(i+300))*size
    const X=x+d*cos(a),Z=z+d*sin(a)
    if(i%3)f.line(X,h,Z,X-.18*cos(a)*size,h+.15*(4*u-1)*size,Z-.18*sin(a)*size,w*.11,2,life(u))
    else f.gem(X,h,Z,w,w*(shape==='rock'?1:2.6),w,color,life(u),a,u*11,a+u*5,shape)
  }
}

export function ripple(f,u,size=2.8,x=0,z=0,color=2){
  if(u<=0||u>=1)return
  const r=size*rise(u),alpha=life(u)
  f.ring(x,.075,z,r,.026,color,alpha)
  f.ring(x,.11,z,r*.93,.009,color,.7*alpha)
  f.fog(x,.08,z,r,.23,r,color,.52*alpha,3)
}

export function cracks(f,u,n=9,x=0,z=0,size=1){
  if(u<=0)return
  for(let i=0;i<n;i++){
    const a=turn*i,r=size*(1+1.6*f.rand(i))
    let X=x,Z=z
    for(let j=1;j<=6;j++){
      const d=r*j/6
      if(d>r*rise(2*u))break
      const b=a+.35*(f.rand(i*6+j)-.5)
      const p=x+d*cos(b),q=z+d*sin(b)
      f.line(X,.037,Z,p,.037,q,(7-j)*.006,j===1?2:1,1-u*u)
      X=p;Z=q
    }
  }
}

export function cloud(f,u,y=.35,size=1,color=0){
  for(let i=0;i<16;i++){
    const a=i*turn,d=size*(.35+rise(u)*1.8)*(.65+.45*f.rand(i))
    const r=(.24+u*.44)*size
    f.fog(d*cos(a)+f.wx*u*.11,y+u*(.12+f.rand(i+50)*.5),d*sin(a)+f.wz*u*.11,r,r*.86,r,color,.84*(1-.7*u),1)
  }
}

export function seal(f,t,x,y,z,r,color=1,alpha=1){
  f.ring(x,y,z,r,.015,color,alpha)
  f.ring(x,y+.035,z,.84*r,.009,2,alpha)
  for(let i=0;i<24;i++){
    const a=t+tau*i/24,b=a+tau/3
    const d=(i%2?.93:.86)*r
    f.line(x+d*cos(a),y,z+d*sin(a),x+r*cos(a),y,z+r*sin(a),.009,color,alpha)
    if(i%4===0)f.line(x+d*cos(a),y,z+d*sin(a),x+d*cos(b),y,z+d*sin(b),.012,color,.72*alpha)
  }
}

export function star(f,x,y,z,r,color=3,alpha=1){
  f.line(x-r,y,z,x+r,y,z,.009+r*.04,color,alpha)
  f.line(x,y-r*1.4,z,x,y+r*1.4,z,.009+r*.04,color,alpha)
  f.line(x,y,z-r*.7,x,y,z+r*.7,.008+r*.03,color,alpha)
}

export function rays(f,u,x,y,z,r,color=2,n=70){
  if(u<=0)return
  const count=f.count(n)
  for(let i=0;i<count;i++){
    const a=i*turn,b=2*(i+.5)/count-1,h=sqrt(1-b*b)
    const d=r*(.45+.55*f.rand(i))*rise(u)
    const dx=d*h*cos(a),dy=d*b,dz=d*h*sin(a),s=.25+.7*u
    f.line(x+dx*s,y+dy*s,z+dz*s,x+dx,y+dy,z+dz,.004+.017*f.rand(i+250),color,life(u))
  }
}
