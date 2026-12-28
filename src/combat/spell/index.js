import {isBlade} from '../plan.js'
import {accentOf} from '../strike/slots.js'
import {createBolts} from './bolt/index.js'
import {createSlash} from './blade/slash.js'
import {createWaves} from './blade/wave.js'
import {createCharge} from './charge.js'
import {createBeams} from './beam/index.js'
import {createDarts} from './dart.js'
import {createMeteors} from './meteor/index.js'
import {createOrbs} from './orb.js'
import {createStride} from './stride.js'
import {createVolleys} from './volley.js'

// The spells themselves, from the staff to the contact. Every layer reads the
// same colours in place, so a new palette needs no new materials.
function tonesOf(colors,skin){
  const accent=accentOf(colors,skin)
  return {tones:{uShade:{value:colors[0]},uBody:{value:colors[1]},uEdge:{value:colors[2]},uCore:{value:colors[3]},uTip:{value:accent}},
    recolor(){accentOf(colors,skin,accent)}}
}

// The two specials bring their own summoning and their own bodies.
const families={orb:createOrbs,beam:createBeams,wave:createWaves,lightning:createBolts,meteor:createMeteors,volley:createVolleys,bow:createDarts,crossbow:createDarts}
export function createSpell(context){
  const {c,colors}=context
  if(c.type==='special')return null
  const {tones,recolor}=tonesOf(colors,c.skin),own={...context,tones}
  const flight=families[c.type]?.(own)??null,swing=isBlade(c.type)?createSlash(own):null
  return {tones,charge:createCharge(own),flight:flight?.update,swing:swing?.update,stride:createStride(own)?.update,recolor}
}
