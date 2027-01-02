import {atlasImpact} from './atlas.js'
import {dissolveCombat} from '../reactions/dissolve.js'
import {conductionCombat} from '../reactions/conduction.js'
import {frostCombat} from '../reactions/frost.js'
import {cutsCombat} from '../reactions/cuts.js'
import {shoreCombat} from '../reactions/shore.js'
import {drainCombat} from '../reactions/drain.js'
import {bloomCombat} from '../reactions/bloom.js'

// All events already have their final destination, interception and damage.
// The movement and impact tracks may overlap. Neither may edit the plan.
export function createResponses(group,c,plan,cast,colors,equipment){
  const warp=c.motion==='teleport'||c.motion==='blink'
  const movement:(ReturnType<typeof dissolveCombat> & {dispose?:()=>void})|null=warp?dissolveCombat(group,plan,cast,colors,equipment):null
  const impact={
    slash:cutsCombat,
    wave:c.skin==='ice'&&frostCombat,
    lightning:c.variant==='chain'&&conductionCombat,
    meteor:c.variant==='comet'&&shoreCombat,
    beam:c.variant==='channel'&&drainCombat,
    volley:c.variant==='rain'&&bloomCombat
  }[c.type]
  const hit=impact?impact(group,plan,cast,colors,c.skin):atlasImpact(group,plan,colors)
  return {
    update(t,pose){hit?.(t);movement?.(t,pose)},
    dispose(){hit?.dispose?.();movement?.dispose?.()}
  }
}
