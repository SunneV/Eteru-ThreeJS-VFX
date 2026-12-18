// Contacts of spell scores (mythos, shared by ritual and pyre), on the
// schedules the GPU builders also read (engine/events/flames.js).
import {pyreHold,spellSchedule} from '../../engine/events/flames.js'
import {contact as event} from '../../engine/events/kit.js'

// [local age, impulse family, amplitude, decay seconds, horizontal, vertical]
const accents={
  // A ribbon head reaches its endpoint when 1.12 * smoothstep(0,.48,q) = 1.
  meteor:[.39,'impact',1.04,.34,-.68,-.89],
  bolt:[.39,'impact',.58,.2,0,-1],
  jet:[.39,'impact',.39,.18,0,-1],
  cannon:[.39,'blast',.96,.29,.12,-.45],
  bladeRain:[.5,'impact',.67,.26,.12,-.91],
  detonate:[.13,'blast',1.29,.48,.12,.48],
  burst:[.16,'blast',.72,.29,0,.7],
  blast:[.19,'blast',.68,.22,.21,.63],
  rupture:[.14,'impact',.53,.22,.36,.24],
  shock:[.19,'wave',.52,.32,0,-.7],
  wavefront:[.32,'wave',.48,.29,0,.48],
  teeth:[.13,'quake',.42,.34,0,.86],
  prongs:[.31,'cut',.56,.16,.29,-.88],
  scythe:[.3,'cut',.42,.14,-.96,-.24],
  sweep:[.24,'cut',.51,.17,1,.08]
}
const quietMagic=new Set([3203,3207,3217,3220,3227,3235,3259,3261,3264,3269,3277,3294,3298,3635,3636,3653,3664,4212,4213,4217,4221,4228,4229,4242,4245,4247,4248,4249,4250,4263,4267])
// `hold`: the pyre pause stretches every onset after it.
export function spellContacts({hold=false}={}){
  return s=>{
    if(s.loop||typeof s.score!=='string')return []
    const id=s.id
    // Healing, protective fields and utility tricks may use decorative fireworks.
    if((s.score.includes('heal')&&!s.score.includes('detonate')&&id!==3279)||id>=3641&&id<=3650||id>=4231&&id<=4240||quietMagic.has(id))return []
    const pause=hold&&pyreHold(s.variant)
    const schedule=spellSchedule(s.kind)
    const hits=[]
    for(const [i,cue] of s.score.split(' ').entries()){
      const [start,duration]=schedule[i]
      // A single dominant impulse for simultaneous layers of the same gesture.
      let hit
      for(const key of cue.split('+')){
        if(!Object.hasOwn(accents,key))continue
        if(i===0&&!['meteor','detonate','sweep','prongs'].includes(key))continue
        if(key==='jet'&&!s.score.includes('blast')&&!s.score.includes('burst'))continue
        const [age,type,power,span,x,y]=accents[key]
        let at=start+duration*age
        if(pause&&at>pause[0]){
          const [stop,hold]=pause
          at=stop+hold+(at-stop)*(1-stop-hold)/(1-stop)
        }
        if(!hit||power>hit.power)hit=event(at,type,power,span,x,y)
      }
      if(!hit)continue
      const prev=hits.at(-1)
      if(prev&&(hit.at-prev.at)*s.duration<.29){
        if(prev.power<hit.power)hits[hits.length-1]=hit
      }else hits.push(hit)
    }
    return hits
  }
}
