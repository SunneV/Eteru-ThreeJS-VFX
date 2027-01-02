const {PI,min,max,sin,cos,sqrt,floor}=Math
export const tau=PI*2
export const turn=2.39996323
export const sat=x=>min(1,max(0,x))
export const rise=x=>1-(1-sat(x))**3
export const life=x=>sat(8*x)*sat(2-2*x)
export const remap=(t,start)=>sat((t-start)/(1-start))

export function fork(f,t,x,y,z,X,Y,Z,color=2,width=.021,alpha=1,seed=0){
  let a=x,b=y,c=z
  const k=seed*47+floor(t*19)*137
  const dx=X-x,dy=Y-y,dz=Z-z,len=sqrt(dx*dx+dy*dy+dz*dz)
  const bend=min(.58,.14+.14*len),jag=min(.27,.076*len)
  for(let i=1;i<=12;i++){
    const u=i/12,j=bend*sin(PI*u)
    const p=x+dx*u+j*(f.rand(k+i)-.5)
    const q=y+dy*u+j*(f.rand(k+i+20)-.5)
    const r=z+dz*u+j*(f.rand(k+i+40)-.5)
    const w=width*(1-.61*u),gain=alpha*(.74+.26*f.rand(k+i+87))
    f.line(a,b,c,p,q,r,w*2.35,1,gain*.32)
    const m=(a+p)*.5+jag*(f.rand(k+i+112)-.5)
    const n=(b+q)*.5+jag*(f.rand(k+i+144)-.5)
    const o=(c+r)*.5+jag*(f.rand(k+i+199)-.5)
    f.line(a,b,c,m,n,o,w,color,gain)
    f.line(m,n,o,p,q,r,w,2,gain)
    if(i===3||i===6||i===9){
      const sx=(f.rand(k+i+77)-.5)*len*.6,sz=(f.rand(k+i+90)-.5)*len*.6
      const sy=(f.rand(k+i+33)-.58)*len*.58
      let tx=m,ty=n,tz=o
      for(let j=1;j<=6;j++){
        const s=j/6,wiggle=jag*.68
        const ex=m+sx*s+wiggle*(f.rand(k+i*j)-.5)
        const ey=n+sy*s+wiggle*(f.rand(k+33+i*j)-.5)
        const ez=o+sz*s+wiggle*(f.rand(k+44+i*j)-.5)
        f.line(tx,ty,tz,ex,ey,ez,w*(.58-.39*s),j%3?color:2,gain)
        tx=ex;ty=ey;tz=ez
      }
    }
    a=p;b=q;c=r
  }
}

// A fixed launch direction per particle keeps fragments on the same path after a seek.
export function debris(f,u,n=42,x=0,y=0,z=0,size=1,shape='rock',color:string|number=0){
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
  for(let i=0;i<6;i++)f.ring(x,.075+.065*sin(u*6+i),z,r*(.78+.04*i),.007+.003*i,i%2?1:color,
    .7*alpha,.026*sin(i),i*turn,.022*cos(i),i+u*3,.78+.72*sin(i)**2)
  f.ring(x,.075,z,r,.026,color,alpha)
  f.ring(x,.11,z,r*.93,.009,color,.7*alpha)
  f.fog(x,.08,z,r,.19,r,1,.29*alpha,3)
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
      f.line(X,.037,Z,p,.037,q,(7-j)*.007,j===1?2:1,1-u*u)
      if(j%2){
        const branch=b+(i%2?.62:-.62)
        f.line(p,.039,q,p+.31*r*cos(branch),.039,q+.31*r*sin(branch),.011,1,1-u)
      }
      X=p;Z=q
    }
  }
}

export function cloud(f,u,y=.35,size=1,color:number|string=0){
  for(let i=0;i<16;i++){
    const a=i*turn,d=size*(.35+rise(u)*1.8)*(.65+.45*f.rand(i))
    const r=(.24+u*.44)*size
    f.fog(d*cos(a)+f.wx*u*.11,y+u*(.12+f.rand(i+50)*.5),d*sin(a)+f.wz*u*.11,r,r*.86,r,color,.84*(1-.7*u),1)
  }
}

export function seal(f,t,x,y,z,r,color:number|string=1,alpha=1){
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
