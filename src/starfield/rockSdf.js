// The intact solid is an ellipsoid clipped by six mineral planes.
// The composed signed field is conservative near edges. The ray test
// clips against each surface analytically. Local coordinates are in units of rock radius.
const {sin,cos,sqrt,max,min,abs}=Math
const formations=new WeakMap()
export const cutLimit=16

function planes(rock){
  const phase=rock.phase??0
  let shape=formations.get(rock)
  if(shape?.phase===phase)return shape
  const p=sin(phase*3.2+1),q=sin(phase*5.7+.6),r=sin(phase*9.1+2.1)
  const l=1/Math.hypot(p,q,r)
  const sx=.81+.19*abs(r),sy=.74+.25*abs(q)
  shape={phase,x:p*l,y:q*l,z:r*l,sx,sy,least:min(sx,sy),
    a:.64+.14*abs(r),b:.71+.09*abs(p),c:.82+.085*abs(q),
    e:.72+.18*abs(q),f:.69+.17*abs(r),g:.75+.11*abs(p)}
  formations.set(rock,shape)
  return shape
}

export const rockShapeGLSL=`
float stoneRadius(vec3 direction,float phase){
  vec3 seed=sin(phase*vec3(3.2,5.7,9.1)+vec3(1.,.6,2.1));
  vec3 normal=normalize(seed);
  vec3 reach=vec3(dot(direction,normal),-dot(direction,normal.yzx),dot(direction,normal.zxy));
  vec3 plane=vec3(.64,.71,.82)+vec3(.14,.09,.085)*abs(seed.zxy);
  vec3 back=vec3(.72,.69,.75)+vec3(.18,.17,.11)*abs(seed.yzx);
  vec3 h=min(plane/max(reach,vec3(.001)),back/max(-reach,vec3(.001)));
  vec2 axes=vec2(.81,.74)+vec2(.19,.25)*abs(seed.zy);
  float support=1./length(vec3(direction.xy/axes,direction.z));
  return min(support,min(h.x,min(h.y,h.z)));
}`

export function baseStone(rock,x,y,z){
  if(!rock.stone)return sqrt(x*x+y*y+z*z)-1
  const m=planes(rock)
  const u=x/m.sx,v=y/m.sy
  const sphere=(sqrt(u*u+v*v+z*z)-1)*m.least
  const a=x*m.x+y*m.y+z*m.z,b=-x*m.y-y*m.z-z*m.x,c=x*m.z+y*m.x+z*m.y
  return max(sphere,a-m.a,b-m.b,c-m.c,-a-m.e,-b-m.f,-c-m.g)
}

function clip(bounds,dot,slope){
  if(Math.abs(slope)<1e-10){
    if(dot>0)bounds[1]=-1
  }else if(slope<0)bounds[0]=max(bounds[0],-dot/slope)
  else bounds[1]=min(bounds[1],-dot/slope)
}

// Intersect the interval inside the unit sphere with the same planes
// used by the distance field and by the vertex shader.
export function clipStone(rock,p,d,bounds){
  if(!rock.stone)return
  const m=planes(rock)
  const px=p.x/m.sx,py=p.y/m.sy,dx=d.x/m.sx,dy=d.y/m.sy
  const a=dx*dx+dy*dy+d.z*d.z,b=px*dx+py*dy+p.z*d.z
  const h=b*b-a*(px*px+py*py+p.z*p.z-1)
  if(h<=0){bounds[1]=-1;return}
  bounds[0]=max(bounds[0],(-b-sqrt(h))/a)
  bounds[1]=min(bounds[1],(-b+sqrt(h))/a)
  const q=p.x*m.x+p.y*m.y+p.z*m.z,u=d.x*m.x+d.y*m.y+d.z*m.z
  const r=-p.x*m.y-p.y*m.z-p.z*m.x,v=-d.x*m.y-d.y*m.z-d.z*m.x
  const s=p.x*m.z+p.y*m.x+p.z*m.y,w=d.x*m.z+d.y*m.x+d.z*m.y
  clip(bounds,q-m.a,u)
  clip(bounds,-q-m.e,-u)
  clip(bounds,r-m.b,v)
  clip(bounds,-r-m.f,-v)
  clip(bounds,s-m.c,w)
  clip(bounds,-s-m.g,-w)
}

export function cutDistance(cut,x,y,z){
  const u=cut.bx-cut.ax,v=cut.by-cut.ay,w=cut.bz-cut.az
  x-=cut.ax;y-=cut.ay;z-=cut.az
  const k=min(1,max(0,(x*u+y*v+z*w)/max(1e-14,u*u+v*v+w*w)))
  x-=u*k;y-=v*k;z-=w*k
  return sqrt(x*x+y*y+z*z)-cut.r
}

export function rockSdf(rock,x,y,z){
  let d=baseStone(rock,x,y,z)
  const cuts=rock.cuts
  if(cuts)for(let i=0;i<cuts.length;i++)d=max(d,-cutDistance(cuts[i],x,y,z))
  return d
}

// Inverse XYZ Euler rotation, identical to the rendering instance.
// Translation stays separate so a moving shot can use a relative ray.
export function stoneFrame(rock,time){
  const phase=rock.phase??0,angle=phase+time*(rock.spin??0)
  const a=cos(angle),b=sin(angle),c=cos(phase),d=sin(phase),e=cos(.39*angle),f=sin(.39*angle)
  return {xx:c*e,xy:a*f+b*d*e,xz:b*f-a*d*e,
    yx:-c*f,yy:a*e-b*d*f,yz:b*e+a*d*f,
    zx:d,zy:-b*c,zz:a*c}
}

export function toStone(m,x,y,z){
  return {x:m.xx*x+m.xy*y+m.xz*z,y:m.yx*x+m.yy*y+m.yz*z,z:m.zx*x+m.zy*y+m.zz*z}
}

export function fromStone(m,x,y,z){
  return {x:m.xx*x+m.yx*y+m.zx*z,y:m.xy*x+m.yy*y+m.zy*z,z:m.xz*x+m.yz*y+m.zz*z}
}

const frames=new WeakMap()
export function rockDistance(rock,time,x,y,z){
  x-=rock.x;y-=rock.y??0;z-=rock.z
  const r=rock.radius
  if(!rock.stone&&!rock.cuts?.length)return sqrt(x*x+y*y+z*z)-r
  let m=frames.get(rock)
  if(!m||m.time!==time||m.phase!==rock.phase||m.spin!==rock.spin){
    m=Object.assign(stoneFrame(rock,time),{time,phase:rock.phase,spin:rock.spin})
    frames.set(rock,m)
  }
  return r*rockSdf(rock,(m.xx*x+m.xy*y+m.xz*z)/r,(m.yx*x+m.yy*y+m.yz*z)/r,(m.zx*x+m.zy*y+m.zz*z)/r)
}

// Keep the lip of a short impact open at the surface. The rounded end
// reaches the requested depth, and a through cut includes its exit lip.
export function stoneCut(rock,time,point,direction,depth,radius,through=false){
  const size=rock.radius,length=Math.hypot(direction.x,direction.y??0,direction.z)
  if(!(depth>0&&radius>0&&size>0&&length>0))return null
  const m=stoneFrame(rock,time)
  const p=toStone(m,(point.x-rock.x)/size,((point.y??0)-(rock.y??0))/size,(point.z-rock.z)/size)
  const d=toStone(m,direction.x/length,(direction.y??0)/length,direction.z/length)
  const r=max(through?.133:.108,radius/size)
  const back=through?depth/size+.18*r:depth/size-r
  const start=min(-.15*r,back)
  return {ax:p.x+d.x*start,ay:p.y+d.y*start,az:p.z+d.z*start,
    bx:p.x+d.x*back,by:p.y+d.y*back,bz:p.z+d.z*back,r,time}
}

export function damageRock(rock,time,point,direction,depth,radius){
  if(rock.cuts?.length>=cutLimit)return null
  const cut=stoneCut(rock,time,point,direction,depth,radius)
  if(cut)(rock.cuts??=[]).push(cut)
  return cut
}
