// One timed contact per relic, from the motion score (score.js).
import {vaultHits} from './score.js'

const kinetic={
  impact:[1,.245],cut:[.49,.18],wave:[.44,.59],quake:[1.03,.53],blast:[1.12,.39],splash:[.58,.33]
}
export function vaultContacts(s){
  if(s.loop)return []
  if(s.id===2733)return [
    {at:1.26/5.2,type:'impact',power:.39,span:.171,x:0,y:.87},
    {at:3.9/5.2,type:'blast',power:.98,span:.36,x:.05,y:-.54}
  ]
  const row=vaultHits[s.variant]
  if(!row)return []
  const [at,type]=row,[power,span]=kinetic[type]
  return [{at,type,power,span,x:type==='cut'?.86:0,y:type==='quake'?-1:.32}]
}
