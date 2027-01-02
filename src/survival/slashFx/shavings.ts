import * as T from 'three'
import {sat,stream} from '../../combat/math.js'

const random=stream(179,5)
const seeds=Array.from({length:128},(_,i)=>({
  edge:(i*.61803398875+.029)%1,lift:random(),kick:random()-.5,size:.5+random()
}))

// Sparks inherit the local tangent at a fixed point along the cut. Derive
// travel from blade progress, so a pause or seek cannot leave particles behind.
export function shavings(emit,blade,path){
  const at=new T.Vector3(),v=new T.Vector3(),radial=new T.Vector3()
  const last=path.length-1
  function toss(seed,trait?){
    const {edge,lift,kick,size}=seed
    if(edge<start||edge>=end)return
    const age=(end-edge)*.65+retreat*.54
    const life=sat(1-age)
    if(!life)return
    const index=(edge-start)/(end-start)*last
    const i=Math.min(last-1,Math.floor(index))
    const {tip,base}=path[i],next=path[i+1].tip
    at.lerpVectors(tip,next,index-i).lerp(base,.04+lift*.28)
    radial.set(at.x,0,at.z).normalize()
    v.subVectors(next,tip).normalize().multiplyScalar(.64+.72*lift)
    v.addScaledVector(radial,kick*2.35)
    v.y+=kick*2.26
    const strength=trait?.strength||0
    const shade=trait?.color||(kick>0?blade.colors[3]:blade.colors[2])
    let r=(.018+.003*blade.level+.007*strength)*size*scale
    let l=(.095+.16*Math.abs(kick))*size*scale
    switch(trait?.id){
      case 'cinder_burn':
        v.y+=1.3+1.5*strength
        r*=1.53
        l*=.68
        break
      case 'frost_edge':
        v.copy(radial).multiplyScalar(.48)
        v.y=kick*1.12
        r*=1.57
        l*=1.75+strength
        break
      case 'storm_arc':
        v.y+=Math.sin(edge*71+end*11)*.86
        l*=1.75+strength
        break
      case 'vortex_draw':
        v.set(radial.z*turn,0,-radial.x*turn).multiplyScalar(1.7)
        v.addScaledVector(radial,-1.34*strength)
        v.y=lift
        break
      case 'soul_siphon':
        v.copy(at).multiplyScalar(-1)
        v.y+=1.14+lift*.7
        v.multiplyScalar(.85+.26*strength)
        l*=1.36
        break
      case 'aether_wave':
        v.addScaledVector(radial,1.34+1.19*strength)
        l*=2
        break
    }
    at.addScaledVector(v,age)
    at.y=Math.max(.038,at.y-.45*age*age)
    emit(at,v,r*life,l*life,shade,(1.8+strength)*light*life)
  }
  let start,end,retreat,turn,scale,light
  return (swing,from,to,drop,sign,fade,lod,vertical,fan)=>{
    start=from;end=to;retreat=drop;turn=sign
    scale=Math.sqrt(swing.profile.sizeMult)
    light=fade*blade.energy
    const offset=((Number(swing.id)||0)*19+(sign<0?37:0))&127
    const density=(fan?.45:1)*(.31+.345*lod)
    const count=Math.floor((34+blade.level*8+(swing.profile.evolved?7:0))*density)
    for(let i=0;i<count;i++)toss(seeds[(i+offset)&127])
    if(fan)return
    let lane=offset+43
    for(const trait of blade.affixes){
      if(trait.strength){
        const n=Math.ceil((7+trait.strength*11)*density)
        for(let i=0;i<n;i++)toss(seeds[(i+lane)&127],trait)
      }
      lane+=13
    }
    if(end<.95&&lod>0){
      v.subVectors(path[last].tip,path[last-1].tip)
      emit(path[last].tip,v,.032*scale,.28*scale,blade.colors[3],2*light)
    }
    if(vertical&&end>.86){
      for(let i=0;i<(lod+1)*6;i++){
        const s=seeds[i]
        v.set(Math.sin(31*i),.32+s.lift,Math.cos(31*i))
        at.copy(path[last].tip).addScaledVector(v,.25+drop*1.3)
        emit(at,v,.021*scale,.24*s.size*scale,blade.colors[2],2*light)
      }
    }
  }
}
