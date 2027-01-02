// Contacts of the collections, on the normalized local clock.
import {cue as event,foldCues,forces} from '../../engine/events/kit.js'
import {bladeContacts} from './catalog.js'
import {cataclysmClock} from './catalog.js'

// Contacts come from the same score that draws the blade (see blade.js).
export const bladeHits=s=>s.loop?[]:foldCues(s,bladeContacts(s).map(({at,power,ground,x,y})=>
  event(at,ground?'quake':power>1.18?'blast':power<.81?'cut':'impact',power*.84,x,y)))

function elements(s){
  const move=Math.floor((s.variant??s.id-1741)/10)
  switch(move){
    case 1:return [event(.56,'splash',.42,1)]
    // The breaker peaks at .44 and its lip lands when the crest has folded.
    case 2:return [event(.44,'wave',.49),event(.815,'splash',1.12,0,-1)]
    case 4:return [event(.34,'impact',.59,0,1),event(.815,'impact',.55,0,-1)]
    // Basalt travels left to right with a .37 delay across the whole row.
    case 6:return [event(.094,'quake',.81,-.77),event(.284,'quake',1.04),event(.442,'quake',.77,.77)]
    // Four successive rows. Each clears ground near h=.11, separated by .34/3.
    case 8:return [0,1,2,3].map(i=>event(.11+i*.34/3,'quake',.61+.13*i,0,1))
    case 11:return [event(.35,'cut',.46,.86,.27)]
    case 12:return [event(.29,'wave',.71)]
    case 16:return [event(.22,'impact',.61,0,1)]
    default:return []
  }
}
export const elementalHits=s=>s.loop?[]:foldCues(s,elements(s))

export function cataclysmHits(s){
  if(s.loop)return []
  const {add,beats}=forces(s)
  const v=s.variant??s.id-1501,i=Math.floor(v/12),water=v%12===6
  const {peak,height,bend,shards}=cataclysmClock(s)
  // The style eases the score clock. Invert that motion to get the moment
  // of contact in playback time instead of using shader time directly.
  const warp=p=>{
    let x=p
    for(let j=0;j<4&&bend;j++){
      const a=x*2*Math.PI
      x-=(x+bend*Math.sin(a)-p)/(1+bend*2*Math.PI*Math.cos(a))
    }
    return x
  }
  const land=(p,power,x=0)=>add(warp(p),water?'splash':'impact',power,x,-.9)
  const type=['blast','quake','quake','impact','blast','wave','quake','blast','quake','wave',
    'quake','impact','blast','impact','wave','impact','blast','quake','blast','blast'][i]
  const power=[1.29,1.08,1.49,1.18,1.33,.87,1.17,1.19,1.09,.93,1.17,1.12,1.1,1.11,1.12,1.27,1.14,1.43,1.5,1.47][i]
  add(warp(peak),water&&height<.5?'splash':type,power,i===12?.93:0,(height-2.1)*.52)
  if(i===2){
    // These eleven meteors survive the lowest density budget.
    for(let j=0;j<11;j++)land(.289+.39*shards[j][0],.25+.24*shards[j][3],2*shards[j][1]-1)
  }else if(i===3){
    for(const j of [0,6,12])land(.394+j*.014,.42,Math.cos(j*2*Math.PI/15))
  }else if(i===8){
    for(let j=0;j<23;j+=3)land(.21*shards[j][0],.31,Math.cos(j*2*Math.PI/23))
  }else if(i===10){
    for(let j=0;j<9;j+=3)land(.199+j*.04,.44,(j-4)*.25)
  }else if(i===12){
    // Inverse smoothstep of the orbital sweep's progress.
    for(const u of [.1666666667,.5,.8333333333])land(.74*(.5-Math.sin(Math.asin(1-2*u)/3)),.45,2*u-1)
  }else if(i===14){
    for(let j=0;j<21;j+=4)land(.14*shards[j][1],.32)
  }else if(i===15)add(warp(.71),'blast',1.33,0,.34)
  else if(i===17)for(const j of [2,5,8])add(warp(.041*j),'quake',.46,0,.64)
  else if(i===19)for(const j of [0,4,8])land(.37+.028*j,.5,Math.cos(j*Math.PI/8))
  return beats(.365)
}
export function riftHits(s){
  if(s.loop)return []
  const {add,beats}=forces(s)
  const form=Math.floor((s.variant??s.id-2501)/10)
  // Only the violent tear, pressure crests and collapse have a recoil.
  // Permanent openings and quiet reveals have no physical contacts.
  if(form===1)add(.255,'cut',.65,.74,.68)
  if(form===3)for(const j of [1,2])add(Math.PI*(.5+2*j)/27,'wave',j===1?.46:.39)
  if(form===5)add(.83,'wave',.52,-.41,-.32)
  if(form===7){add(.255,'wave',.66,.22,.61);add(.83,'wave',.37,-.21,-.43)}
  return beats(.185)
}
