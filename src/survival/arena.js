import {clamp} from '../core/ballistics.js'

export {updateRuins} from './districts.js'
export const BARRIER_RADIUS=1.24
export const MAX_ENEMIES=128
export const MAX_PICKUPS=256
export const MAX_BLADES=12
export const MAX_ARROWS=24
export const MAX_NEEDLES=28
export const MAX_BEAMS=4
export const MAX_CRESCENTS=8
export const MAX_WAVES=MAX_CRESCENTS*3
export const MAX_HAZARDS=32
export const MAX_CHESTS=8
export const TAU=Math.PI*2

export function separateWalls(walls,body,radius){
  for(const w of walls){
    const dx=body.x-w.x,dz=body.z-w.z
    const px=w.hx+radius-Math.abs(dx)
    const pz=w.hz+radius-Math.abs(dz)
    if(px<=0||pz<=0)continue
    if(px<pz)body.x+=dx<0?-px:px
    else body.z+=dz<0?-pz:pz
  }
}

// Segment/AABB slabs return first contact in [0,1]. Infinity is a clear path.
export function wallContact(walls,x,y,z,bx,by,bz,r=0,landingOnly=false){
  const vx=bx-x,vy=by-y,vz=bz-z
  let best=Infinity
  for(const w of walls){
    const hx=w.hx+r,hz=w.hz+r
    if(landingOnly&&(Math.abs(w.x-bx)>=hx||Math.abs(w.z-bz)>=hz))continue
    const dx=w.x-x,dz=w.z-z
    if(!vx&&Math.abs(dx)>=hx||!vz&&Math.abs(dz)>=hz)continue
    if(Math.abs(dx)>hx+Math.abs(vx)||Math.abs(dz)>hz+Math.abs(vz))continue
    const tx0=vx?(dx-hx)/vx:-Infinity,tx1=vx?(dx+hx)/vx:Infinity
    const tz0=vz?(dz-hz)/vz:-Infinity,tz1=vz?(dz+hz)/vz:Infinity
    const roof=w.height+r
    if(y>roof&&by>roof)continue
    const enter=Math.max(0,Math.min(tx0,tx1),Math.min(tz0,tz1),vy<0?(roof-y)/vy:0)
    const exit=Math.min(1,Math.max(tx0,tx1),Math.max(tz0,tz1),vy>0?(roof-y)/vy:1)
    if(enter<=exit&&exit>1e-8&&enter<best)best=enter
  }
  return best
}

export function discContact(ax,az,bx,bz,cx,cz,radius){
  const vx=bx-ax,vz=bz-az,dx=cx-ax,dz=cz-az
  const gap=dx*dx+dz*dz-radius*radius
  if(gap<=0)return 0
  const along=vx*dx+vz*dz
  if(along<=0)return Infinity
  const length=vx*vx+vz*vz
  const det=along*along-length*gap
  if(det<0)return Infinity
  const time=(along-Math.sqrt(det))/length
  return time>1?Infinity:time
}

export function pathDistance(point,dash){
  const vx=dash.bx-dash.ax,vz=dash.bz-dash.az
  const dx=point.x-dash.ax,dz=point.z-dash.az
  const u=clamp((vx*dx+vz*dz)/(vx*vx+vz*vz||1),0,1)
  return Math.hypot(dx-u*vx,dz-u*vz)
}

// The prompt and the purchase must agree even when two chests overlap.
export function nearbyGold(run){
  let nearest=null,distance=2.6**2
  for(const c of run.chests){
    if(c.chestType!=='gold'||c.opened)continue
    const d=(run.x-c.x)**2+(run.z-c.z)**2
    if(d<=distance){nearest=c;distance=d}
  }
  return nearest
}

export const missingCoins=(run,chest)=>Math.max(0,chest.cost-run.runCoins)

export function nearest(run,x,z,range,exclude=null,clear=false){
  let best=null,dist=range*range
  for(const e of run.enemies){
    if(e.hp<=0||exclude?.has(e.id))continue
    const d=(e.x-x)**2+(e.z-z)**2
    if(d>=dist||clear&&wallContact(run.walls,x,0.9,z,e.x,0.9,e.z,0.9)<1)continue
    dist=d
    best=e
  }
  if(best)return best
  for(const chest of run.chests){
    if(chest.barrierBroken||exclude?.has(chest.id))continue
    const d=(chest.x-x)**2+(chest.z-z)**2
    if(d<dist){dist=d;best=chest}
  }
  return best
}
