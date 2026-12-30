import {silhouette} from './structure/silhouette.js'

// Support planes of the camera frustum in plant space. A low hanging tip
// and the opposite rock face have equal say in the fit. Only a change of
// viewpoint or window size needs to recompute the required distance.
function restPose(plant){
  const [x0,y0]=plant.focus
  const samples=[]
  const add=([x,y,z],rx=0,ry=rx,rz=rx)=>samples.push([x-x0,y-y0,z,rx,ry,rz])
  for(const [x,y,z,w,h,d] of plant.lobes)add([x,y,z],w*1.14,h*1.14,d*1.14)
  for(const b of plant.branches??[])for(const [i,p] of b.path.entries()){
    const k=i/(b.path.length-1)
    add(p,b.profile?.[i]??b.base*(1-k)+b.tip*k)
  }
  for(const rock of plant.mount?.rocks??[])for(const edge of rock.facets)for(const p of edge)add(p)
  for(const a of plant.accents??[])add(a.at,a.radius*(a.aspect??1))
  return (a,b,c)=>{
    let edge=0
    for(const p of samples){
      const t=a*p[0]+b*p[1]+c*p[2]
      const r=Math.sqrt((a*p[3])**2+(b*p[4])**2+(c*p[5])**2)
      if(t+r>edge)edge=t+r
    }
    return edge
  }
}

function planeSupport(plant,direction,gusts){
  const [w,h]=plant.extent
  const reach=plant.refined?silhouette(plant,direction,gusts):restPose(plant)
  return (yaw,polar,camera,wind=2.4)=>{
    const tan=Math.tan(camera.fov*Math.PI/360)
    if(!plant.garden)return [w*1.23/(camera.aspect*tan),h*.615/tan]
    const sx=Math.sin(yaw),cx=Math.cos(yaw),sy=Math.sin(polar),cy=Math.cos(polar)
    const x=sx*sy,y=cy,z=cx*sy
    const pole=Math.max(0,1-2*w/h)
    const margin=1.18+(.126+.23*pole)*cy*cy
    const u=margin/(tan*camera.aspect),v=margin/tan
    const horizontal=Math.max(reach(x+cx*u,y,z-sx*u,wind),reach(x-cx*u,y,z+sx*u,wind))
    const vertical=Math.max(reach(x-cy*sx*v,y+sy*v,z-cy*cx*v,wind),reach(x+cy*sx*v,y-sy*v,z+cy*cx*v,wind))
    return [horizontal,Math.max(vertical,Math.min(w,h)*.82/tan,h*(.18+.19*pole)/tan)]
  }
}

export function framing(plant){
  const support=planeSupport(plant)
  return (yaw,polar,camera,wind)=>Math.max(...support(yaw,polar,camera,wind))
}

// Bound the entire rail once. A fixed lens avoids a pulse every time a
// protruding branch passes the edge. For a wide plant, fit horizontal and
// vertical extents separately so a short crown does not shrink twice.
const rails=new WeakMap()
export function railFit(plant,high,wind=2.4,direction=90,gusts=0){
  let pair=rails.get(plant)
  if(!pair)rails.set(plant,pair=[])
  const index=high?1:0
  const last=pair[index]
  if(last&&(!plant.refined||last.wind===wind&&last.direction===direction&&last.gusts===gusts))return last.fit
  const support=planeSupport(plant,direction,gusts),lens={fov:42,aspect:1}
  const peak=Math.min(4.8,Math.abs(wind)*(1+Math.abs(gusts)))
  // Look over foreground grasses for low spreading plants.
  const [radius,tall]=plant.extent
  const prostrate=Math.max(0,1.23-tall/radius)
  const elevation=high?.62:.10+Math.min(.29,.30*prostrate+.104*Math.max(0,1-tall/3))
  let x=0,y=0
  for(const yaw of high?[.12]:[-.04,.06,.16,.26,.36]){
    for(const lift of high?[elevation]:[elevation-.035,elevation+.035]){
      const [width,height]=support(yaw,Math.PI*.5-lift,lens,peak)
      x=Math.max(x,width)
      y=Math.max(y,height)
    }
  }
  const distance=Math.max(y,.67*x)
  const fit={elevation,half:distance*Math.tan(lens.fov*Math.PI/360),fitAspect:x/distance}
  pair[index]={fit,wind,direction,gusts}
  return fit
}
