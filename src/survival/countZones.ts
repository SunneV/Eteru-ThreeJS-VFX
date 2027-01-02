import {hurt} from './damage.js'

export const MAX_BANDS=6
export const TRACE_TIME=.32
export const isZone=action=>action==='shears'||action==='lattice'||action==='eclipse'

// A band is a finite strip, or a ring when opening > 0. Both hit testing
// and the instanced warning use this same frozen world-space frame.
function band(x,z,angle,extent,width,opening=0){
  return {x,z,dx:Math.sin(angle),dz:Math.cos(angle),extent,width,opening}
}

export function prepareZone(e){
  const final=e.stage===2,bands=[]
  const {x,z,teleX,teleZ,teleAngle,action}=e
  if(action==='shears'){
    const pairs=final?2:1,span=7.25
    for(let i=-pairs;i<=pairs;i++){
      const ray=band(x,z,teleAngle+i*(final?.52:.68),span,final?.51:.46)
      ray.x+=ray.dx*span
      ray.z+=ray.dz*span
      bands.push(ray)
    }
  }else if(action==='lattice'){
    const spacing=final?3.12:3.64
    for(const side of [-1,1]){
      const angle=teleAngle+side*Math.PI*.25
      for(let i=-1;i<=1;i++){
        const row=band(teleX,teleZ,angle,spacing*1.83,final?.54:.48)
        row.x+=row.dz*i*spacing
        row.z-=row.dx*i*spacing
        bands.push(row)
      }
    }
  }else{
    // One ring always passes through the locked target. Even at point
    // blank range the core and the corridors between rings stay open.
    const distance=Math.max(1.6,Math.hypot(teleX-x,teleZ-z))
    const start=distance-(distance>11.5?6.4:distance>4.8?3.2:0)
    const gap=teleAngle+(e.tideSide?1:-1)*.92
    for(let i=0;i<3;i++)bands.push(band(x,z,gap,start+i*3.2,.72,.39))
  }
  e.zone={bands,age:0,released:false}
}

export function insideZone(zone,x,z){
  for(const band of zone.bands){
    const dx=x-band.x,dz=z-band.z
    const forward=dx*band.dx+dz*band.dz
    if(band.opening){
      const distance=Math.hypot(dx,dz)
      if(Math.abs(distance-band.extent)<=band.width&&forward<=distance*Math.cos(band.opening))return true
    }else if(Math.abs(forward)<=band.extent&&Math.abs(dx*band.dz-dz*band.dx)<=band.width)return true
  }
  return false
}

function disturb(mist,b){
  if(!b.opening){
    const x=b.extent*b.dx,z=b.extent*b.dz
    mist.emitBlade(b.x-x,.17,b.z-z,b.x+x,.25,b.z+z,b.dx,b.dz,1.56)
    return
  }
  const angle=Math.atan2(b.dx,b.dz)+b.opening
  const step=(Math.PI-b.opening)*.25
  for(let i=0;i<9;i++){
    const dx=Math.sin(angle+i*step),dz=Math.cos(angle+i*step)
    mist.emitRotor(b.x+b.extent*dx,b.z+b.extent*dz,dx,dz,b.width,2.4)
  }
}

export function releaseZone(run,e){
  const zone=e.zone
  if(!zone||zone.released)return
  zone.released=true
  run.fx?.cue(e.action==='eclipse'?'eclipse':e.action==='lattice'?'decree':'waveCut')
  if(run.mist)for(const b of zone.bands)disturb(run.mist,b)
  // Crossing strips form a single attack, even at their intersection.
  if(insideZone(zone,run.x,run.z)){
    hurt(run,e.damage+Number(e.action==='eclipse'),e.name,e.x-run.x,e.z-run.z,null,e.action==='eclipse')
  }
}
