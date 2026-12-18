// One timed contact per relic, from the motion score (score.js).
import {vaultHits} from './score.js'

const kinetic={
  impact:[1,.245],cut:[.49,.18],wave:[.44,.59],quake:[1.03,.53],blast:[1.12,.39],splash:[.58,.33]
}
export function vaultContacts(s){
  if(s.loop)return []
  if(Array.isArray(s.contacts))return s.contacts
  const row=vaultHits[s.variant]
  if(!row)return []
  const [at,type]=row,[power,span]=kinetic[type]
  return [{at,type,power,span,x:type==='cut'?.86:0,y:type==='quake'?-1:.32}]
}
