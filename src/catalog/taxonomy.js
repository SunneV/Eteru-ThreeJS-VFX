import {kindOf} from '../core/registry.js'

export function classify(e) {
  const loop=Boolean(e.loop)
  const scaleTag=e.scaleTag??(e.size<=.8?'small':e.size>=1.12?'epic':'medium')
  // Classic kinds declare their emitter period (effects/classic/period.js).
  return {loop,duration:kindOf(e.kind).period(e,loop),scaleTag,inspiration:e.inspiration??'Originals',element:e.element}
}
