// Local +Y is up. Each parcel keeps its launch direction through impact,
// wrap and lift. Reconstruct the visible interval on seek, including its
// leading and trailing edges, without accumulating per-frame simulation.
const {PI,asin,atan2,cos,hypot,max,min,sin,sqrt}=Math
const TAU=2*PI
const nozzle=-2.35,height=1.48,cx=.75,radius=.91
const offset=cx-nozzle
const start=.55,stop=3.19,speed=(offset-radius)/(1.25-start)
const rate=14,lifetime=2.45
const strands=6
const cache=new WeakMap()
function ramp(a,b,x){
  const u=min(1,max(0,(x-a)/(b-a)))
  return u*u*(3-2*u)
}

// Only join adjacent parcels. A sudden change of aim must leave the
// previous stream in place rather than stretching a line across the scene.
function trace(f,prev,i,x,y,z,width,color,alpha){
  const k=3*i,X=prev[k],Y=prev[k+1],Z=prev[k+2]
  if((x-X)**2+(y-Y)**2+(z-Z)**2<.24)f.line(X,Y,Z,x,y,z,width,color,alpha)
  prev[k]=x;prev[k+1]=y;prev[k+2]=z
}

function target(f,time){
  f.gem(cx,height,0,radius,radius,radius,'#253c57',1,0,time*.33,0,'orb')
  f.fog(cx,height,0,1.05,1.05,1.05,'#559ed3',.54,3)
  for(let i=0;i<3;i++){
    const spin=i*TAU/3+.31*time
    f.ring(cx,height,0,radius+.016,.008,'#92d8ff',.46,.17,spin,1.09)
    f.ring(cx,height,0,radius+.038,.013,'#c7f5ff',.58,.17,spin,1.09,2*time+i,.32)
  }
  const fire=ramp(0,start,time)*(1-ramp(stop,stop+.33,time))
  const size=.13+fire*(.14+.023*sin(30*time))
  f.fog(nozzle,height,0,size*1.35,size,size,2,fire,2)
  f.ring(nozzle,height,0,size,.014,1,.76*fire,0,0,PI/2)
}

// Front contact launches a pressure ring in the actual tangent plane.
function shock(f,time,x,y,z){
  const p=max(0,time-1.25)%1.22
  const life=(1-ramp(.02,.53,p))*(1-ramp(stop+.7,stop+1.17,time))
  if(life<=0)return
  const reach=.17+1.28*ramp(0,.64,p)
  const ax=atan2(z,y),az=-asin(max(-1,min(1,x)))
  for(let i=0;i<3;i++){
    const a=TAU*i/3+time*3
    f.ring(cx+x*radius,height+y*radius,z*radius,reach,.014+.012*life,2,life*.74,ax,0,az,a,1.64)
  }
  f.fog(cx+x,height+y,z,.49,.59,.56,2,life*.79)
}

function feed(f,prev,time,age,key,x,y,z,free){
  const travel=age*speed
  const cooling=free?ramp(1.02,1.81,age):0
  const life=1-ramp(1.43,2.13,age)
  if(life<=0)return
  const spread=.078+travel*.069
  const b=key*.44+time*2.7
  const X=nozzle+x*travel,Y=height+y*travel+cooling*.54,Z=z*travel
  const core=.14+spread*(.88+.18*sin(b*2.13))
  f.fog(X,Y,Z,.41+spread*.63,core,core,cooling>.54?'#414154':1,
    .82*life,cooling>.54?1:2,0,-asin(z),atan2(y,x))
  trace(f,prev,0,X,Y,Z,.026,2,life*(1-cooling)*.58)
  for(let k=0;k<2;k++){
    const a=b+PI*k,r=spread*(1.12+.33*sin(b*2.51+k))
    const dx=-y*r*cos(a),dy=x*r*cos(a),dz=r*sin(a)
    const w=core*(.65+.21*cos(key*.61+k))
    const shade=cooling>.54?'#575160':k?1:0
    f.fog(X+dx,Y+dy,Z+dz,.36+spread*.61,w,w,shade,life*.78,cooling>.54?1:2,a,0,atan2(y,x))
    trace(f,prev,k+1,X+dx,Y+dy,Z+dz,.014,k?1:2,.49*life*(1-cooling))
  }
}

function embers(f,key,time,x,y,z,dx,dy,dz,heat){
  const n=f.count(3)
  for(let j=0;j<n;j++){
    const index=key*7+j
    const age=(time*1.81+f.rand(index))%1
    const length=.05+age*(.26+f.rand(index+71)*.81)
    const vx=dx+f.rand(index+218)-.24,vy=dy+f.rand(index+332)-.33,vz=dz+f.rand(index+518)-.5
    const X=x+vx*length,Y=max(.05,y+vy*length+.36*age*age),Z=z+vz*length
    const tail=.05+.13*(1-age)
    f.line(X,Y,Z,X-vx*tail,Y-vy*tail,Z-vz*tail,.006+.009*f.rand(index+712),
      j%2?1:2,heat*(1-age))
  }
}

// Compute the great-circle tangent frame at the ray/sphere intersection.
// Off-axis hits compress the fan downstream. The incoming velocity projected
// onto the surface biases each tangent without moving the contact point.
function wrap(f,prev,time,age,key,nx,ny,nz,dx,dy,dz){
  const h=hypot(nx,ny)||1,ux=ny/h,uy=-nx/h
  const vx=-nz*uy,vy=nz*ux,vz=-h
  const dot=nx*dx+ny*dy+nz*dz
  const biasX=(dx-dot*nx)*.91,biasY=(dy-dot*ny)*.91,biasZ=(dz-dot*nz)*.91
  const release=ramp(.49,1.42,age)
  const tail=1-ramp(1.08,1.73,age)
  const fadeIn=ramp(-.04,.22,age)
  if(tail<=0)return
  for(let k=0;k<strands;k++){
    const seed=k*37+key,pulse=sin(key*.87+2.6*k-time*3.1)
    const a=TAU*k/strands+.32*sin(time*2.38)+age*.57+pulse*.11
    const tx=ux*cos(a)+vx*sin(a)+biasX,ty=uy*cos(a)+vy*sin(a)+biasY,tz=vz*sin(a)+biasZ
    const inv=1/hypot(tx,ty,tz)
    const theta=min(2.26,age*(3.25+.49*sin(k*3.4)+.19*pulse))
    const c=cos(theta),s=sin(theta)*inv
    const rx=c*nx+s*tx,ry=c*ny+s*ty,rz=c*nz+s*tz
    const r=radius+.08+fadeIn*(.14+.084*pulse)+release*.46
    const X=cx+r*rx+release*(.73+.22*dx)
    const Y=max(.09,height+r*ry+release*(1.17+.28*dy))
    const Z=r*rz+release*.38*dz
    const heat=1-ramp(.38,.93,age+.07*sin(2*k))
    const w=(.22+fadeIn*.21+.21*release)*(.94+.26*pulse)
    const alpha=tail*(.25+.64*fadeIn)
    const angle=atan2(ry,rx)
    if(heat>.02){
      f.fog(X,Y,Z,w*.92,w*1.52,w*.92,pulse<-.64?0:1,alpha*heat,2,0,-asin(max(-1,min(1,rz))),angle)
      if((key+k)%4===0)embers(f,seed,time,X,Y,Z,rx,ry,rz,heat)
    }
    if(heat<.98&&(heat<=.02||(key+k)%2===0)){
      f.fog(X,Y,Z,w*1.08,w*1.32,w,heat>.5?'#b34322':'#58525e',alpha*(1-heat),1,a,0,angle)
    }
    trace(f,prev,k+3,X,Y,Z,.009+.019*heat,pulse>.53?2:1,heat*.76)
  }
}

export function deflect(f,t){
  const time=t*5
  target(f,time)
  let prev=cache.get(f)
  if(!prev){prev=new Float32Array(3*(strands+3));cache.set(f,prev)}
  prev.fill(Infinity)
  let flash=false
  const first=max(0,Math.ceil((time-start-lifetime)*rate))
  const last=Math.floor((min(time,stop)-start)*rate)
  for(let key=last;key>=first;key--){
    const age=time-start-key/rate
    const aim=f.history?f.history(age):f.pointer
    const x=(aim?.x??cx)-nozzle,y=(aim?.y??height)-height,z=aim?.z??0
    const length=hypot(x,y,z)
    const dx=length>1e-5?x/length:1,dy=length>1e-5?y/length:0,dz=length>1e-5?z/length:0
    const along=offset*dx,disc=radius*radius-offset*offset+along*along
    const hit=disc>=0&&along>0?along-sqrt(disc):Infinity
    if(age*speed<hit){
      feed(f,prev,time,age,key,dx,dy,dz,hit===Infinity)
      continue
    }
    const nx=(dx*hit-offset)/radius,ny=dy*hit/radius,nz=dz*hit/radius
    const since=age-hit/speed
    if(!flash&&since<.15){shock(f,time,nx,ny,nz);flash=true}
    wrap(f,prev,time,since,key,nx,ny,nz,dx,dy,dz)
  }
}
