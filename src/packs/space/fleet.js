import {spaceFields,spaceWeapons} from './catalog.js'
import {makeField} from './field.js'
import {makeWeapon} from './weapon.js'
export {createSpaceTargets} from './targets.js'

// The combat scene retains its vectors, so a replay can replace the muzzle,
// surface normal and hull hit position without rebuilding any geometry.
function resolve(rows,id){
  const record=rows.find(row=>row.id===id)
  if(!record)throw new RangeError('Unknown Space Game effect '+id)
  return record
}
export const createSpaceField=(group,options)=>makeField(group,options,resolve(spaceFields,options.id))
export const createSpaceWeapon=(group,options)=>makeWeapon(group,options,resolve(spaceWeapons,options.id))
