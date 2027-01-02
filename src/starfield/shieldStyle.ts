import {spaceFields} from '../packs/space/catalog.js'

// Use the catalog swatches for the 3D field, deck strips, target scope and
// text together. These are display colors; the ring shader writes sRGB.
const palette=new Map(spaceFields.map(({id,colors})=>{
  const [ink,hue,pearl]=colors
  const bits=Number.parseInt(hue.slice(1),16)
  return [id,{ink,hue,pearl,r:(bits>>16)/255,g:((bits>>8)&255)/255,b:(bits&255)/255}]
}))

export const shieldColors=unit=>palette.get(unit.spec.fieldId)??palette.get(5017)
export const shieldTint=actor=>palette.get(actor.fieldId)?.hue??shieldColors(actor.unit).hue
export const chargeOf=(unit,i)=>unit.shields?unit.sectors[i]/unit.spec.shield:0
export const percentOf=ratio=>ratio>0?Math.max(1,Math.round(ratio*100)):0
