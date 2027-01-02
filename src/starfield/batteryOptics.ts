import {Vector3} from 'three'
import {fireStyle} from './fireStyles.js'
import {shapeFlight} from './batteryFlight.js'
import {shapePayload} from './batteryPayload.js'

// A pool entry belongs to a studio effect, not to one gun model. All the
// variants of that effect share a program. Only the uniforms change between
// shots, including when a stock weapon borrows a specialist's previous slot.
export function batteryOptics(group,profile){
  const u=group.getObjectByName('Muzzle and payload').material.uniforms
  const impulse=group.getObjectByName('Contact star').material.uniforms.impulse.value
  const baseline=impulse.clone(),hue=u.hue.value.clone(),ink=u.ink.value.clone(),pearl=u.pearl.value.clone()
  const weight=u.weight.value,spread=u.spread.value,scale=u.unitSize.value,phase=u.phaseShift.value
  const guided=!!u.departure
  const cartridge={value:new Vector3()}
  group.traverse(mesh=>{
    if(!mesh.isMesh)return
    const m=mesh.material
    m.uniforms.cartridge=cartridge
    const vertex=shapePayload(shapeFlight(m.vertexShader,profile),profile,mesh.name)
    if(vertex!==m.vertexShader)m.vertexShader='uniform vec3 cartridge;\n'+vertex
  })
  let modified=false
  return (event,round=event.round??0)=>{
    const style=fireStyle(event.model)
    if(!style){
      if(!modified)return
      modified=false
      cartridge.value.setScalar(0)
      u.hue.value.copy(hue)
      u.ink.value.copy(ink)
      u.pearl.value.copy(pearl)
      u.unitSize.value=scale
      u.spread.value=spread
      u.phaseShift.value=phase
      if(!guided)u.weight.value=weight
      impulse.copy(baseline)
      return
    }
    modified=true
    // The first half drains the shield. The second cuts through armor.
    const tandem=style.second?(round%2?1:-1):0
    const mark=event.grade?1:0
    const spin=Math.imul((event.serial??round)+11,2654435761)>>>0
    const seed=spin*(Math.PI*2/4294967296)
    cartridge.value.set(style.variant,mark,tandem)
    u.phaseShift.value=phase+seed
    u.hue.value.set(tandem>0?style.second:style.hue)
    u.ink.value.set(style.ink)
    u.pearl.value.copy(u.hue.value).lerp(white,.87+mark*.08)
    u.unitSize.value=scale*style.scale
    // launchControl resets the base thrust of a guided missile on every
    // trigger, including carrier launches that share the same pool.
    u.weight.value=(guided?u.weight.value:weight)*style.width*(1+.12*mark-.12*tandem)
    u.spread.value=spread*style.spread*(1-.18*tandem)
    impulse.fromArray(style.impulse)
    if(tandem>0)impulse.set(-.71,.06,-1.34,.056)
  }
}

const white={r:1,g:1,b:1}
