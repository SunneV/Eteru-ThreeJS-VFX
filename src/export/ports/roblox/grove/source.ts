import type {RenderNode} from '../../../../core/renderNode.js'
import {Group,Vector3} from 'three'
import {ensureKind} from '../../../../loaders.js'
import {packKeyForKind,runtimeOf} from '../../../../core/registry.js'
import {disposeTree,windAt} from '../../../../engine/engine.js'
import {effectTime} from '../../../../engine/clock.js'

export function supportsGrove(s){
  return packKeyForKind(s?.kind)==='grove'&&s.main!==false&&!s.mods?.length&&!s.walkBehind&&!s.cutaway
}

// Go through the registered pack. This preserves the same plantFor seed,
// growth stage, branch graph, canopy budget, legacy cards and paint as the
// editor without introducing a static export → pack dependency.
export async function gardenAssets(s){
  if(!supportsGrove(s))throw Error('A single Watercolor Grove plant is required')
  await ensureKind(s.kind)
  const group=new Group(),roots=[group]
  const dispose=()=>roots.forEach(disposeTree)
  function detail(lod){
    const lower=new Group()
    roots.push(lower)
    runtimeOf(s.kind).render(lower,{...s,lod})
    return lower
  }
  try{
    const advance=runtimeOf(s.kind).render(group,s)
    const source:RenderNode=group.getObjectByName('Foliage')??group.getObjectByName('Wood')
    const clock=source.material.uniforms
    const scale=(s.scale??1)*(s.size??1)
    const dimensions=new Vector3(s.girth??1,s.stretch??1,s.girth??1).multiplyScalar(scale)
    function update(t){
      const seconds=effectTime(s,t*s.energy*s.rate)
      advance(seconds,...windAt(s,t))
      return {time:clock.time.value,gust:clock.gust.value,stem:clock.stem.value,crown:clock.crown.value,
        droop:clock.droop.value,flutter:clock.flutter.value,wind:clock.wind.value,
        x:clock.heading.value.x,z:clock.heading.value.y}
    }
    update(0)
    return {group,update,dispose,detail,dimensions,elevation:s.height??0,
      height:clock.height.value,reach:clock.reach.value||clock.height.value*.55,
      spring:clock.spring?.value??1,lag:clock.lag?.value??1,
      snow:clock.snow?.value??0,socket:clock.socket?.value,
      ribbons:s.windRibbons??1,legacy:!clock.spring,calm:s.wind===0,
      cycle:s.duration/(s.energy*s.rate)}
  }catch(e){dispose();throw e}
}
