import {arsenal} from './arsenal.js'
import {canMount,outfit,systems} from './catalog.js'
import {fieldTypes} from './fieldTypes.js'
import {clearedContracts} from './locker.js'
import {campaignTours} from './patrol.js'

// Unlock the design on the first clear. Buying and installing a physical
// copy remains a separate decision for each ship and each hardpoint.
const projects=[...fieldTypes,...Object.values(arsenal).flat()]
  .filter(p=>p.at>0).sort((a,b)=>a.at-b.at)
export const contractTotal=campaignTours*systems.length
export function research(save){
  const cleared=clearedContracts(save)
  const next=projects.find(item=>item.at>cleared)?.at
  const offers=next===undefined?[]:projects.filter(item=>item.at===next)
  const recent=projects.filter(item=>item.at===cleared)
  return {cleared,next,offers,recent}
}
export const projectId=item=>item.family?item.model+'/'+item.grade:item.key

export function inspectProject(state,id){
  const item=projects.find(part=>projectId(part)===id)
  if(!item)return
  if(!item.family){
    state.tab='field'
    state.fieldPreview=item.key
    return
  }
  const model=outfit(state.save)
  const suits=model.slots.filter(s=>canMount(model.key,s.slot,item.model))
  state.tab='arm'
  state.rack=(suits.find(s=>!s.weapon)??suits[0])?.slot??0
  state.bank=item.model
  state.sample=item.grade
}
