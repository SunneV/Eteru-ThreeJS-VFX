import {band,clamp,layout} from './mesh.js'

const {sin,abs,hypot,min,max,floor,sqrt}=Math

// Six indices advance one station. Limit reads to the live prefix, including
// the last pair, because the remainder still contains the previous frame.
function scan(g,observe){
  const pos=g.attributes.position.array,paint=g.attributes.paint.array
  const stop=min(g.index.count,g.drawRange.start+g.drawRange.count)
  const end=min(paint.length/8,floor(stop/6)+1)
  let i=Math.ceil(g.drawRange.start/6)
  while(i<end){
    if(!paint[i*8+1]){i++;continue}
    const begin=i
    let width=abs(paint[i*8+1]),length=0
    i++
    while(i<end&&paint[i*8+1]&&paint[i*8+2]>paint[i*8-6]){
      const k=i*6
      length+=hypot(pos[k]-pos[k-6],pos[k+1]-pos[k-5],pos[k+2]-pos[k-4])
      width=max(width,abs(paint[i*8+1]))
      i++
    }
    const n=i-begin
    if(n<2)continue
    const f=paint[begin*8+3]
    // A pinched endpoint terminates the current path even when another
    // stroke immediately starts at the same source position.
    const key=f<0?0:n*2+Number(f>1.5)
    const area=length*width*min(1.7,abs(f))
    const rank=f<0?.21+min(.9,sqrt(area)):.1+sqrt(area)*n**.24
    const taper=max(abs(paint[begin*8+1]),abs(paint[(i-1)*8+1]))<width*.82
    observe(key,2*begin,2*(i-1),rank,taper)
  }
}

function tube(faces,at,a){
  if(a.extra){
    const end=at+1+3*(a.steps-1)
    band(faces,at+1,a.steps,3)
    for(let i=0;i<3;i++){
      const j=(i+1)%3
      faces.push(at,at+1+i,at+1+j,end+3,end+j,end+i)
    }
    return
  }
  band(faces,at,a.steps,a.unit)
  const end=at+a.unit*(a.steps-1)
  faces.push(at,at+1,at+2,end,end+2,end+1)
  if(a.unit===4)faces.push(at,at+2,at+3,end,end+3,end+2)
}

// Three crossing, closed six-sided lenses retain a soft falloff end-on.
// The poles carry intensity and the surrounding rim fades to zero.
const rays=Array.from({length:6},(_,i)=>[Math.cos(i*Math.PI/3),Math.sin(i*Math.PI/3)])
function flare(faces,at,{extra}){
  for(let k=at;k<at+extra;k+=8)for(let i=0;i<6;i++){
    const a=k+i,b=k+(i+1)%6
    faces.push(k+6,a,b,k+7,b,a)
  }
}

function build(slots,capacity){
  // Dense fields may contain hundreds of short lines. Preserve their extent
  // with closed triangular cross sections before sacrificing any stroke.
  const floorCost=slots.reduce((n,s)=>n+(s.key?4*min(4,floor(s.key/2)):24),0)
  const dense=floorCost>capacity*.86
  return layout(slots,capacity,s=>{
    if(!s.key)return {s,steps:0,max:0,extra:dense?8:24,unit:1,rank:s.rank,faces:flare}
    const n=floor(s.key/2)
    // Pinched tips keep a feather narrow and free two more cross sections
    // for the bend. Closed circles and hard-edged beams retain full caps.
    if(dense&&s.taper&&n>=3&&n<28)return {s,steps:n>5?2:1,max:n-2,rank:s.rank,extra:2,unit:3,faces:tube}
    const steps=dense&&n<28?min(3,n):min(4,n)
    return {s,steps,max:n,rank:s.rank,extra:0,unit:dense?3:4,faces:tube}
  })
}

function light(s,at,attr,out,extra){
  const p=attr.position.array,a=s.first*3,b=s.last*3
  const x=(p[a]+p[b])*.5,y=(p[a+1]+p[b+1])*.5,z=(p[a+2]+p[b+2])*.5
  const power=abs(attr.paint.array[s.first*4+3]),r=abs(attr.paint.array[s.first*4+1])
  for(let k=at;k<at+extra;k+=8){
    const axis=extra===8?2:(k-at)/8
    for(let i=0;i<6;i++){
      const dx=rays[i][0]*r*.48,dy=rays[i][1]*r*.48
      out.put(k+i,x+(axis===0?0:dx),y+(axis===1?0:axis===0?dx:dy),z+(axis===2?0:dy),0,1.2,.03,0)
    }
    for(let i=0;i<2;i++){
      const d=(i?1:-1)*r*(extra===8?.16:.038)
      out.put(k+6+i,x+(axis===0?d:0),y+(axis===1?d:0),z+(axis===2?d:0),0,.48,1.8,.72*power)
    }
  }
}

function render({s,start,steps,unit,extra},attr,u,out){
  if(!s.key){light(s,start,attr,out,extra);return}
  const pos=attr.position.array,flow=attr.flow.array,paint=attr.paint.array
  const count=(s.last-s.first)/2,scale=u.mode===1?.79:u.mode===2?1.21:1
  if(extra){
    const a=3*s.first,b=3*s.last,energy=.7*paint[s.first*4+3]
    out.put(start,pos[a],pos[a+1],pos[a+2],0,.34,1.14,energy)
    out.put(start+3*steps+1,pos[b],pos[b+1],pos[b+2],0,.34,1.14,energy)
    start++
  }
  let ux=0,uy=0,uz=0
  for(let j=0;j<steps;j++){
    const f=extra?(j+1)*count/(steps+1):j*count/(steps-1),a=floor(f),v=f-a,r=1-v
    const id=s.first+2*a,p=id*3,q=min(p+6,s.last*3),k=id*4,l=min(k+8,s.last*4)
    const x=pos[p]*r+pos[q]*v,y=pos[p+1]*r+pos[q+1]*v,z=pos[p+2]*r+pos[q+2]*v
    let tx=flow[p]*r+flow[q]*v,ty=flow[p+1]*r+flow[q+1]*v,tz=flow[p+2]*r+flow[q+2]*v
    const length=hypot(tx,ty,tz)
    if(length>.000001){tx/=length;ty/=length;tz/=length}
    else{tx=0;ty=1;tz=0}
    // Project the previous cross section into the tangent plane. A full
    // loop can pass through a pole without flipping its bright spine.
    const dot=tx*ux+ty*uy+tz*uz
    ux-=tx*dot;uy-=ty*dot;uz-=tz*dot
    let m=hypot(ux,uy,uz)
    if(m<.01){
      if(abs(tz)<.96){ux=-ty;uy=tx;uz=0}
      else{ux=tz;uy=0;uz=-tx}
      m=hypot(ux,uy,uz)
    }
    ux/=m;uy/=m;uz/=m
    const vx=ty*uz-tz*uy,vy=tz*ux-tx*uz,vz=tx*uy-ty*ux
    const width=scale*abs(paint[k+1]*r+paint[l+1]*v),power=paint[k+3]
    const b=paint[k+2]*r+paint[l+2]*v
    const flicker=.88+.093*sin(46*b-4.1*u.t+.93*sin(32*b+3*u.t))
    const hot=power>1.5,energy=clamp(flicker*(hot?power*.55:power)*1.24)
    const side=width*(u.mode===3?.38:.77),core=width*(hot?.34:.24)
    const glow=u.mode===3?.83:.13,star=u.mode===1?.66:hot?1.8:1.28
    const i=start+unit*j
    if(unit===3){
      const dx=core*vx,dy=core*vy,dz=core*vz
      out.put(i,x+.81*side*ux-dx,y+.81*side*uy-dy,z+.81*side*uz-dz,0,1.1,.4,.5*energy)
      out.put(i+1,x+1.6*dx,y+1.6*dy,z+1.6*dz,0,.32,star,energy)
      out.put(i+2,x-.81*side*ux-dx,y-.81*side*uy-dy,z-.81*side*uz-dz,0,1.1,.4,.5*energy)
      continue
    }
    out.put(i,x+side*ux,y+side*uy,z+side*uz,0,1.23,.05,glow*energy)
    out.put(i+1,x+core*vx,y+core*vy,z+core*vz,0,.32,star,energy)
    out.put(i+2,x-side*ux,y-side*uy,z-side*uz,0,1.23,.05,glow*energy)
    out.put(i+3,x-core*vx,y-core*vy,z-core*vz,0,.32,star,energy)
  }
}

export const streams={scan,build,render}
