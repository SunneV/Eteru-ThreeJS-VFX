import {wallContact,pathDistance} from './arena.js'

// The gates can cross solids. Split the ground effect where it enters
// and leaves each obstacle. Both the renderer and the hit test use it.
export function openSegments(walls,d){
  if(!d.crossing||!d.element)return null
  const dx=d.bx-d.ax,dz=d.bz-d.az
  const gaps=[]
  const one=[]
  for(const w of walls){
    one[0]=w
    const a=wallContact(one,d.ax,.06,d.az,d.bx,.06,d.bz,.055)
    if(a>=1)continue
    const b=1-wallContact(one,d.bx,.06,d.bz,d.ax,.06,d.az,.055)
    if(b>a)gaps.push([a,b])
  }
  if(!gaps.length)return null
  gaps.sort((a,b)=>a[0]-b[0])
  const out=[]
  let t=0
  function add(end){
    if(end-t<.006)return
    out.push({from:t,to:end,ax:d.ax+dx*t,az:d.az+dz*t,bx:d.ax+dx*end,bz:d.az+dz*end})
  }
  for(const [a,b] of gaps){
    add(a)
    t=Math.max(t,b)
  }
  add(1)
  return out
}

function clear(walls,line,e,radius){
  if(pathDistance(e,line)>radius)return false
  if(!walls.length)return true
  const dx=line.bx-line.ax,dz=line.bz-line.az
  const u=Math.min(1,Math.max(0,((e.x-line.ax)*dx+(e.z-line.az)*dz)/(dx*dx+dz*dz||1)))
  return wallContact(walls,line.ax+dx*u,.08,line.az+dz*u,e.x,.08,e.z)>1
}
export function touchesTrail(walls,d,e){
  if(e.hp<=0||e.lift>.58)return false
  if(!d.segments)return clear(walls,d,e,d.radius+e.radius)
  for(const s of d.segments)if(clear(walls,s,e,d.radius+e.radius))return true
  return false
}
