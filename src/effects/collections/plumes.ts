import {lcg} from '../../core/rng.js'
import * as T from 'three'
import {voxelNoise} from './spatial.js'
import {uniform} from './profileBatch.js'
import {createPlumeBatch} from './plumeBatch.js'
import {plumePaths} from './plumePaths.js'
import {plumeVent,plumeGround,plumeJets,plumeGrains} from './plumeSources.js'
import {plumeVolume} from './plumeVolume.js'

// The eight profiles of each emitter describe a different transport regime.
// Profile numbers are stable so a saved scene can reconstruct it without the catalog.
export function plumes(group,r){
  const index=Number.isInteger(r.variant)?r.variant:r.id-1301
  const family=Math.floor(index/8),profile=index%8,is=(...types)=>types.includes(family)
  const loop=r.loop??family<17, duration=Math.max(.2,r.duration||4)
  const cinematic=r.style==='cinematic',eco=r.quality==='eco'
  const hot=is(1,2,5,6,7,8,9,18),lava=is(8,9,18)
  const atmospheric=is(10,12,13,14,16)
  const size=family===22?[.9,.65,.82,.79,1.23,.86,.92,1.08][profile]:[.67,.88,1.,.86,1.15,1.,1.16,1.21][profile]
  const speed=family===22?[1.,1.39,.76,.71,.85,1.21,1.07,.88][profile]:[.73,.95,1.1,.94,.62,1.26,1.42,1.37][profile]
  const pair=profile===3&&!is(22)
  const {cap=0,vent=0,count,opacity,path}=plumePaths[family]??{}
  const stepCount=eco?.68:1
  const detail=[1,.8,.58,.41][r.lod]??1
  const density=Math.min(2.4,Math.max(.15,r.density??1))
  const random=lcg((r.seed??r.id)^Math.imul(index+99,0x56135a7))
  // Two neighbouring z-planes in one fetch. This texture also drives the
  // surface cracks and the changing extent of the ash cap.
  const tex=voxelNoise(random)
  const [chroma,diffuse,pale]=r.colors.map(c=>uniform(new T.Color(c)))
  const uniforms={chroma,diffuse,pale,noiseMap:uniform(tex),time:uniform(0),phase:uniform(0),gust:uniform(new T.Vector2()),
    sizeFactor:uniform(size),speedFactor:uniform(speed),turb:uniform(r.turbulence??1),mode:uniform(profile),style:uniform(cinematic?0:r.style==='natural'?.24:r.style==='toon'?1:.58),
    heat:uniform(hot?1:0),magma:uniform(lava?1:0),ramp:uniform(0),pivot:uniform(random()*5.82),substance:uniform(family)}

  const draw=createPlumeBatch({group,uniforms,detail,random})
  const context={family,profile,is,loop,hot,lava,atmospheric,eco,stepCount,density,detail,pair,cap,vent,count,opacity,path}
  // Each batch consumes the same seed stream. Keep this order even when
  // a family omits its vent, contact patch, jets or airborne grains.
  plumeVent(draw,context)
  plumeGround(draw,context)
  plumeVolume(draw,context)
  plumeJets(draw,context)
  plumeGrains(draw,context)

  return (time,wx=0,wz=0)=>{
    const u=Math.min(1,Math.max(0,time/duration))
    const envelope=Math.min(1,u*34,(1-u)*7.5)
    const fade=loop?1:envelope*envelope*(3-2*envelope)
    uniforms.ramp.value=fade
    uniforms.time.value=time
    uniforms.phase.value=u
    uniforms.gust.value.set(wx,wz)
    group.visible=fade>0
  }
}
