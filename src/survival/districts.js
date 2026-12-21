import worldText from '../i18n/en/survivalWorld.js'
import {lcgStep} from '../core/rng.js'

// The centre lines of adjacent districts always connect. Leave 2.4 m
// clear on either side of each axis, even around the largest monuments.
export const RUIN_SPACING=24
const span=2
const sites=4
export const SITE_CAPACITY=(2*span+1)**2*sites
export const SHRINE_RADIUS=2.74
export const monuments={
  gate:{half:1.66,depth:.38,height:1.85},
  graves:{half:1.45,depth:.47,height:1.26},
  ash:{half:.57,depth:.57,height:3.37},
  shrine:{half:.94,depth:.94,height:2.9},
  crypt:{half:1.68,depth:.76,height:1.46}
}

const districts=[
  {name:worldText.districtLantern,sites:['graves','gate','crypt','ash']},
  {name:worldText.districtAshen,sites:['ash','ash','graves','crypt']},
  {name:worldText.districtSunken,sites:['graves','gate','crypt','gate']},
  {name:worldText.districtRoyal,sites:['crypt','graves','gate','graves']}
]

const centre=[
  ['crypt',-3.5,-7.7,true],['ash',8.55,-4.55,false],
  ['graves',7.2,6.45,true],['gate',-4.9,3.8,false]
]

export function placeMonument(w,site,x,z,turn){
  const shape=monuments[site]
  w.site=site
  w.x=x
  w.z=z
  w.turn=turn
  w.hx=turn?shape.depth:shape.half
  w.hz=turn?shape.half:shape.depth
  w.height=shape.height
}

// One shrine per nine districts. Choosing between the first two rows and
// columns leaves at least one complete district between neighbouring shrines.
function sacredSite(seed,ix,iz){
  const u=Math.floor(ix/3),v=Math.floor(iz/3)
  const bits=lcgStep(lcgStep(seed^Math.imul(u,828887)^Math.imul(v,246259)))
  if(ix-u*3!==((bits>>>30)&1)||iz-v*3!==(bits>>>31))return -1
  return (ix||iz)?(bits>>>24)&3:0
}

function stamp(run,ix,iz,i){
  let bits=lcgStep(run.seed^Math.imul(ix,378551)^Math.imul(iz,458333))
  const district=districts[(bits>>>26)&3]
  const origin=!ix&&!iz
  const well=sacredSite(run.seed,ix,iz)
  if(ix===run.cellX&&iz===run.cellZ)run.district=origin?worldText.districtVigil:district.name
  const rotation=(bits>>>18)&3
  for(let n=0;n<sites;n++){
    const wall=run.walls[i+n]??={}
    wall.id=ix+'/'+iz+'/'+n
    wall.mark=lcgStep(bits^Math.imul(n+1,8793785))>>>0
    if(origin){
      const [site,x,z,turn]=centre[n]
      placeMonument(wall,n===well?'shrine':site,x,z,turn)
      continue
    }
    bits=lcgStep(bits)
    const x=(4.52+((bits>>>10)&255)*.017)*(n===0||n===3?-1:1)
    const z=(4.52+((bits>>>20)&255)*.017)*(n<2?-1:1)
    const site=n===well?'shrine':district.sites[(n+rotation)%sites]
    placeMonument(wall,site,ix*RUIN_SPACING+x,iz*RUIN_SPACING+z,bits<0)
  }
}

export function updateRuins(run){
  const cx=Math.round(run.x/RUIN_SPACING),cz=Math.round(run.z/RUIN_SPACING)
  if(cx===run.cellX&&cz===run.cellZ)return
  run.cellX=cx
  run.cellZ=cz
  let i=0
  for(let ix=cx-span;ix<=cx+span;ix++){
    for(let iz=cz-span;iz<=cz+span;iz++){
      stamp(run,ix,iz,i)
      i+=sites
    }
  }
  run.shrines.length=run.rubble.length=0
  let live=0
  for(let n=0;n<i;n++){
    const wall=run.walls[n],broken=run.broken.get(wall.id)
    if(broken){run.rubble.push(broken);continue}
    run.walls[live++]=wall
    if(wall.site==='shrine')run.shrines.push(wall)
  }
  run.walls.length=live
}

// Use the blast disc, including glancing hits at the ends of a fence. Keep
// snapshots rather than references to the recycled district wall objects.
export function meteorImpact(run,x,z,radius){
  run.fx?.crater(x,z,radius)
  for(let i=run.walls.length-1;i>=0;i--){
    const w=run.walls[i]
    if(w.site==='shrine'||w.id==null)continue
    const dx=w.x-x,dz=w.z-z
    const u=Math.max(0,Math.abs(dx)-w.hx),v=Math.max(0,Math.abs(dz)-w.hz)
    if(u*u+v*v>radius*radius)continue
    const power=Math.min(1.7,.58+.31*radius),d=Math.max(.6,Math.hypot(dx,dz))
    const broken={...w,time:run.airTime,vx:dx/d,vz:dz/d,power}
    run.broken.set(w.id,broken)
    run.rubble.push(broken)
    run.walls.splice(i,1)
    run.mist?.emitImpulse(w.x,w.z,dx,dz,1.9,1.26*power,.83,w.turn?1.7:-1.7,.52)
  }
}
