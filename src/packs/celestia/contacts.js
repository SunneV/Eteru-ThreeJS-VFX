// Contacts of celestia scores, shared by grimoire and umbra.
import {contact as event} from '../../engine/events/kit.js'

// Restorative, ceremonial and transport casts can use lightning, cuts
// and cracks to trace their shapes without actually delivering a blow.
const quiet=new Set([3103,3105,3142,3147,3164,3166,3168,3169,3200,3403,3404,3408,3411,3414,
  3418,3419,3420,3421,3425,3427,3429,3430,3432,3433,3440,3444,3448,3449,3450,
  3454,3459,3466,3474,3475,3477,3480,3483,3486,3490,4104,4107,4110,4119,4120,
  4122,4127,4158,4159,4161,4168,4176,4178,4186,4190])
// Invert ageAt() in celestia. Falling contacts arrive near the end of
// the 0..0.51 approach, cuts crest when the head clears the midpoint.
const starts=[0,.088,.29,.505],lengths=[.61,.74,.62,.495]
const hits={
  comet:[.47,'impact',.89,.36,.48,-.88],smite:[.485,'impact',.86,.34,0,-1],
  storm:[.47,'impact',.65,.26,.04,-1],fault:[.24,'quake',.53,.39,.2,-.91],
  cross:[.155,'cut',.4,.16,.78,.62],duel:[.17,'cut',.46,.17,-.76,.62],
  claw:[.17,'cut',.47,.19,.81,-.55],bite:[.485,'impact',.58,.22,0,-1],
  weight:[.49,'quake',.74,.35,0,-1],fissure:[.225,'quake',.57,.31,.2,-.89],
  spark:[.23,'blast',.4,.2,.11,.73],dart:[.32,'impact',.32,.16,.71,-.43],
  ray:[.24,'blast',.48,.21,.97,-.24],sickle:[.22,'cut',.35,.17,-.87,.42],
  rip:[.225,'cut',.36,.18,.26,.96],arrow:[.48,'impact',.32,.22,.35,-.84]
}
export function scoreContacts(s){
  if(s.loop||!Array.isArray(s.score)||quiet.has(s.id))return []
  const mass=s.scaleTag==='wielki'?1.16:.91
  const candidates=[]
  s.score.forEach((key,i)=>{
    if(!hits[key]||i>=4)return
    const [f,type,power,span,x,y]=hits[key]
    candidates.push(event(starts[i]+lengths[i]*f,type,mass*power,span,x,y))
  })
  // A ground fracture and the missile which causes it share one reaction.
  const kept=[]
  for(const e of candidates.sort((a,b)=>b.power-a.power)){
    if(kept.every(p=>Math.abs(p.at-e.at)*(s.duration||3)>.32))kept.push(e)
    if(kept.length===3)break
  }
  return kept.sort((a,b)=>a.at-b.at)
}
