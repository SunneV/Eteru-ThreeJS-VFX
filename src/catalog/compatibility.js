import {actionProfile} from './actions.js'

// IDs match the rig's weapon registry. This metadata also runs without a renderer.
export const EQUIPMENT_LABELS=Object.freeze({
  sword:'Sword',katana:'Katana',greatsword:'Greatsword',axe:'Axe',hammer:'Hammer',
  scythe:'Scythe',dagger:'Dagger',spear:'Spear',bow:'Bow',shield:'Shield',
  staff:'Staff',crescent_staff:'Crescent staff',crystal_staff:'Crystal staff',
  wand:'Wand',none:'Unarmed'
})

const blades=['sword','katana','greatsword','axe','hammer','scythe','dagger','spear']
const focuses=['staff','crescent_staff','crystal_staff','wand']
const equipment={
  melee:blades,
  archery:['bow'],
  throw:['dagger','spear','axe','none'],
  guard:['shield'],
  cast:focuses,ward:focuses,summon:focuses,
  ground:['hammer','staff','crescent_staff','crystal_staff','spear','axe','greatsword'],
  self:['none'],movement:['none'],impact:['none'],world:['none'],duel:['none']
}
const darkElements=new Set(['Ice','Water','Shadow','Void','Lightning'])

export function equipmentFor(record,profile=actionProfile(record)){
  const {action,weapon}=profile
  const allowed=profile.unarmed?['none']:action==='self'&&weapon?blades:equipment[action]
  if(!allowed)throw new Error('Unmapped equipment for '+action)
  const focus=darkElements.has(record.element)?'crystal_staff':'crescent_staff'
  const recommended=weapon??(allowed.includes(focus)?focus:allowed[0])
  if(!allowed.includes(recommended))throw new Error('Incompatible '+recommended+' for '+action)
  return {recommended,compatible:[recommended,...allowed.filter(w=>w!==recommended)]}
}
