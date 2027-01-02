import * as T from 'three'
import {smooth} from '../../combat/math.js'
import {fallingRock,hazardPosition} from '../abilities.js'
import {MAX_HAZARDS} from '../arena.js'
import {WEAPONS} from '../data.js'
import {meteorLandingHeight,meteorRadius} from '../ultimateFx/meteorPlan.js'
import {BOLIDE_CAPACITY,bolideFlight} from './bolides.js'

const cinder=[0x3e0808,0xff3d09,WEAPONS.meteor.accent,0xffebbd].map(c=>new T.Color(c))
const danger=[0x540011,0xfb0021,0xff073d,0xff8a91].map(c=>new T.Color(c))

export function fallingRocks(parent,emit){
  // Splitting the list by allegiance can add at most one partial batch.
  const limit=Math.ceil(MAX_HAZARDS/BOLIDE_CAPACITY)+1
  const flights=Array.from({length:limit},()=>bolideFlight(parent,cinder,true))
  const pose={t:0,delay:0,radius:0,evolved:false,hostile:false}
  const p=new T.Vector3(),v=new T.Vector3()
  let used=0
  function group(hazards,hostile,time,lod){
    const colors=hostile?danger:cinder
    let flight,count=0
    for(const h of hazards){
      if(!!h.hostile!==hostile||!fallingRock(h)||h.t>=h.delay)continue
      if(!count){
        if(used===limit)return
        flight=flights[used++]
        const {u}=flight
        u.clock.value=time+(hostile?3.15:0)
        u.ink.value=colors[1]
        u.gold.value=colors[2]
        u.white.value=colors[3]
        u.heat.value=hostile?.59:.54
      }
      const {u}=flight
      // A freshly announced attack can be rendered before the first
      // physics step. Evaluate its exact pose without mutating game state.
      let from=h
      if(h.offset==null||h.height==null){
        pose.t=h.t
        pose.delay=h.delay
        pose.radius=h.radius
        pose.evolved=h.evolved
        pose.hostile=hostile
        hazardPosition(pose)
        from=pose
      }
      const x=h.x+from.offset,y=from.height,z=h.z
      const size=meteorRadius(h)
      const glow=.34+.66*smooth(h.t/.11)
      const tail=u.tails.value[count]
      u.heads.value[count].set(x,y,z,glow)
      u.roots.value[count].set(h.x,z,h.t-h.delay,size)
      tail.set(-from.offset,meteorLandingHeight(h)-y,0,0).normalize()
      tail.w=1
      if(lod){
        const sparks=lod*3+(h.evolved?4:0)
        const phase=(h.x*.618+h.z*.311)%1+1
        for(let i=0;i<sparks;i++){
          const t=(i*.382+h.t*2.7+phase)%1
          const a=h.t*4.6+i*2.39996+phase*6.28
          const spread=Math.cos(a)*size*(1+t*.47)
          p.set(x-tail.x*t*size*3+spread,y-tail.y*t*size*3+.4*size,z+Math.sin(a)*size)
          v.set(-tail.x+spread*.21,-tail.y,.25*Math.sin(a))
          emit(p,v,size*.024*(1-t),size*(.16+.15*t),colors[i%2?1:2],2.65*glow*(1-t))
        }
      }
      if(++count===BOLIDE_CAPACITY){
        flight.draw(true,lod>0,lod,count)
        count=0
      }
    }
    if(!count)return
    for(let i=count;i<BOLIDE_CAPACITY;i++){
      flight.u.heads.value[i].set(0,0,0,0)
      flight.u.roots.value[i].set(0,0,-1,0)
    }
    flight.draw(true,lod>0,lod,count)
  }
  return (run,lod)=>{
    used=0
    const detail=run.hazards.length>BOLIDE_CAPACITY?Math.min(lod,1):lod
    group(run.hazards,false,run.elapsed,detail)
    group(run.hazards,true,run.elapsed,detail)
    for(let i=used;i<limit;i++)flights[i].draw(false,false,0,0)
  }
}
