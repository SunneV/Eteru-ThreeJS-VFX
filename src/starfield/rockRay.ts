import {clipStone,fromStone,rockSdf,stoneFrame,toStone} from './rockSdf.js'

const {max,min,sqrt}=Math
const dot=(p,d)=>p.x*d.x+p.y*d.y+p.z*d.z
const along=(p,d,t)=>({x:p.x+d.x*t,y:p.y+d.y*t,z:p.z+d.z*t})
const scaled=(p,k)=>({x:p.x*k,y:p.y*k,z:p.z*k})

export function shotLine(from,to,flight=0){
  const origin={x:from.x,y:from.y??0,z:from.z}
  const delta={x:to.x-from.x,y:(to.y??0)-origin.y,z:to.z-from.z}
  const range=Math.hypot(delta.x,delta.y,delta.z)
  if(range<1e-7)return null
  return {origin,delta,flight,range,direction:scaled(delta,1/range)}
}
export const pointOnLine=(line,t)=>along(line.origin,line.delta,t)

// Expand the interval by one end cap of a capsule. A cylinder and
// its two spheres form one convex volume, hence a single void per ray.
function cap(range,p,d,r){
  const mid=-dot(p,d)
  const h=r*r-dot(p,p)+mid*mid
  if(h<=0)return
  const step=sqrt(h)
  range[0]=min(range[0],mid-step)
  range[1]=max(range[1],mid+step)
}

function tunnel(cut,p,d){
  const {ax,ay,az,bx,by,bz,r}=cut
  const v={x:bx-ax,y:by-ay,z:bz-az}
  const a={x:p.x-ax,y:p.y-ay,z:p.z-az}
  const h=Math.hypot(v.x,v.y,v.z)
  const hole=[Infinity,-Infinity]
  cap(hole,a,d,r)
  if(h<1e-8)return hole
  cap(hole,{x:p.x-bx,y:p.y-by,z:p.z-bz},d,r)
  const q=dot(a,v)/h,t=dot(d,v)/h
  const aa=1-t*t,b=dot(a,d)-q*t,c=dot(a,a)-q*q-r*r
  const det=b*b-aa*c
  if(aa<=1e-12||det<=0)return hole
  const width=sqrt(det)
  const segment=[(-b-width)/aa,(-b+width)/aa]
  if(Math.abs(t)>1e-10){
    const first=-q/t,last=(h-q)/t
    segment[0]=max(segment[0],min(first,last))
    segment[1]=min(segment[1],max(first,last))
  }else if(q<0||q>h)return hole
  if(segment[0]<segment[1]){
    hole[0]=min(hole[0],segment[0])
    hole[1]=max(hole[1],segment[1])
  }
  return hole
}

// Spans are sorted entry/exit pairs. A second shot can travel through
// an old bore and then encounter untouched material at its far end.
function subtract(spans,[a,b]:readonly number[]){
  if(b<=a)return
  for(let i=spans.length-2;i>=0;i-=2){
    const from=spans[i],to=spans[i+1]
    if(a>=to||b<=from)continue
    if(a<=from&&b>=to)spans.splice(i,2)
    else if(a<=from)spans[i]=b
    else if(b>=to)spans[i+1]=a
    else spans.splice(i+1,0,a,b)
  }
}

function slice(rock,p,d,a,b,frame){
  const o=toStone(frame,p.x,p.y,p.z)
  const axis=toStone(frame,d.x,d.y,d.z)
  const spans=[a,b]
  clipStone(rock,o,axis,spans)
  if(spans[0]>=spans[1])return null
  if(rock.cuts)for(const cut of rock.cuts)subtract(spans,tunnel(cut,o,axis))
  if(!spans.length)return null
  return {spans,entry:along(o,axis,spans[0]),frame}
}

function faceNormal(rock,{entry,frame},direction){
  const {x,y,z}=entry,e=.0001
  const dx=rockSdf(rock,x+e,y,z)-rockSdf(rock,x-e,y,z)
  const dy=rockSdf(rock,x,y+e,z)-rockSdf(rock,x,y-e,z)
  const dz=rockSdf(rock,x,y,z+e)-rockSdf(rock,x,y,z-e)
  const size=Math.hypot(dx,dy,dz)
  if(size<1e-9)return scaled(direction,-1)
  return fromStone(frame,dx/size,dy/size,dz/size)
}

// Relative velocity gives exact interception with the moving sphere.
// Rotate the solid to the time of first contact, then freeze it for the
// short crossing. The contact cut uses this same local coordinate frame.
export function traceStone(rock,line,time,stop=1){
  if(!line||rock.hp<=0)return null
  const {origin,delta,flight}=line,r=rock.radius
  const x=origin.x-rock.x,y=origin.y-(rock.y??0),z=origin.z-rock.z
  const dx=delta.x-(rock.vx??0)*flight,dy=delta.y,dz=delta.z-(rock.vz??0)*flight
  const travel=Math.hypot(dx,dy,dz)
  if(travel<1e-7)return null
  const mid=-(x*dx+y*dy+z*dz)/travel
  const h=r*r+mid*mid-(x*x+y*y+z*z)
  if(h<=1e-10||mid+r<=0||mid-r>=stop*travel)return null
  const width=sqrt(h),a=max(0,mid-width)/r,b=min(stop*travel,mid+width)/r
  if(b<=a)return null
  const p={x:x/r,y:y/r,z:z/r},d={x:dx/travel,y:dy/travel,z:dz/travel}
  let clock=time+flight*a*r/travel
  let row
  for(let i=0;i<3;i++){
    row=slice(rock,p,d,a,b,stoneFrame(rock,clock))
    if(!row)return null
    const next=time+flight*row.spans[0]*r/travel
    if(!rock.spin||Math.abs(clock-next)<1e-6)break
    clock=next
  }
  const spans=row.spans
  let thickness=0
  for(let i=0;i<spans.length;i+=2){
    spans[i]*=r
    spans[i+1]*=r
    thickness+=spans[i+1]-spans[i]
  }
  if(thickness<1e-5)return null
  return {near:spans[0]/travel,far:spans.at(-1)/travel,spans,thickness,direction:d,
    normal:faceNormal(rock,row,d)}
}

// Deposit a fixed amount of work in solid material, skipping voids.
export function drillDepth({spans},budget){
  for(let i=0;i<spans.length;i+=2){
    const solid=spans[i+1]-spans[i]
    if(budget<=solid)return spans[i]-spans[0]+budget
    budget-=solid
  }
  return spans.at(-1)-spans[0]
}
