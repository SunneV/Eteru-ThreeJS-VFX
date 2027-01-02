// Derive the lead-in from the actual emitter, even outside the camera track.
// Resolve moving targets from the unmodified pose once. This avoids mutual
// recursion when both actors aim at each other and makes scrubbing reproducible.
const attacks=new Map([
  ['blk-beam-tube','beam'],['blk-inferno-plume','beam'],['blk-arc-lightning','arc'],
  ['blk-beam-clash','opposed'],['blk-zoltraak-barrage','salvo'],['blk-homing-ribbons','salvo'],
  ['blk-force-beam','beam'],['blk-force-clash','opposed'],['blk-comet-volley','salvo'],['blk-wind-crescent','salvo']
])
const focus=ref=>typeof ref==='string'&&ref.endsWith('.staff_orb')
const radians=Math.PI/180
export function prepareCasts(schedule,actors,sample){
  const tracks=new Map()
  function attach(spec,params,source,destination,color,clash){
    if(!focus(source))return
    const name=source.split('.')[0]
    if(!actors.has(name))return
    const [start,end]=spec.at.map(p=>schedule.displayToSim(p*schedule.duration))
    const lead=Math.min(start,Math.min(1.2,.44+(end-start)*.19))
    const from=start-lead,until=end+.21
    // At arm's length a centimetre of interpolation error is visible as a
    // kink in the beam. Sample the opposing grip more densely for clashes.
    const count=Math.ceil((until-from)*(clash?120:24))
    let target=destination
    if(clash&&focus(target))target=target.split('.')[0]+'.hand_R'
    let points,axis
    if(target&&typeof target==='string'){
      points=Array.from({length:count+1},(_,i)=>sample(target,from+(until-from)*i/count))
      if(points.some(v=>!v))points=null
    }else if(Number.isFinite(params.yaw)){
      const yaw=params.yaw*radians,pitch=(params.pitch||0)*radians
      axis=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)]
    }
    const list=tracks.get(name)??[]
    list.push({from,start,end,until,points,axis,color:color??spec.doc.palette?.[1]??'#9beeff',clash})
    tracks.set(name,list)
  }
  for(const spec of schedule.actors){
    const render=spec.doc?.render
    if((spec.muted&&!spec.supportOnly)||!render||!attacks.has(render.kind))continue
    const p=render.params??{}
    const clash=attacks.get(render.kind)==='opposed'
    attach(spec,p,p.from,p.to,p.leftColor,clash)
    if(clash)attach(spec,p,p.to,p.from,p.rightColor,true)
  }
  for(const [name,list] of tracks)actors.get(name).setCastTrack?.(list.sort((a,b)=>a.start-b.start))
}
