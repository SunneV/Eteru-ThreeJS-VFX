import * as T from 'three'
import {disposeTree} from '../core/dispose.js'
import {sparks} from '../combat/surfaces.js'
import {MAX_BEAMS,MAX_WAVES} from './arena.js'
import {createRay} from './beamFx/rays.js'
import {createWave} from './beamFx/waves.js'

const empty=[]
const detail=[0,1,2]

// Pool by simultaneous effects, not by cast. Each slot owns its materials,
// so its palette can change when a different weapon reuses it next frame.
function pool(root,name,limit,build,emit){
  const slots=Array.from({length:limit},(_,index)=>{
    const group=new T.Group()
    group.name=name
    group.visible=false
    root.add(group)
    const colors=Array.from({length:6},()=>new T.Color())
    const draw=build(group,colors,emit,index<detail[2])
    return {group,draw}
  })
  let alive=0
  return function sync(items,lod){
    let count=0
    for(const item of items){
      if(count===limit)break
      const duration=item.duration??item.life
      if(!(item.age>=0&&item.age<duration&&item.radius>0))continue
      const slot=slots[count]
      if(!slot.draw(item,lod,count<detail[lod]))continue
      slot.group.visible=true
      count++
    }
    for(let i=count;i<alive;i++)slots[i].group.visible=false
    alive=count
  }
}

export function createBeamFx(parent){
  const root=new T.Group()
  root.name='Survival beams and waves'
  parent.add(root)
  const motes=sparks(root,768)
  const rays=pool(root,'Beam channel',MAX_BEAMS,createRay,motes.emit)
  const waves=pool(root,'Travelling blade',MAX_WAVES,createWave,motes.emit)
  let disposed=false
  function sync(run,lod=2){
    if(disposed)return
    motes.clear()
    rays(run.beams??empty,lod)
    waves(run.aetherWaves??empty,lod)
    motes.flush()
  }
  function reset(){
    rays(empty,0)
    waves(empty,0)
    motes.clear()
    motes.flush()
  }
  function dispose(){
    if(disposed)return
    disposed=true
    disposeTree(root)
  }
  reset()
  return {sync,reset,dispose}
}
