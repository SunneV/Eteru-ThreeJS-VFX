// Contacts of cue scores (biome, tempest and duel). Sustained forms hold the
// pose and move continuously; growing plants, restorative spells and
// protective fields carry no discrete contact.
import {contact as event} from '../engine/events/kit.js'

// Measured arrival fractions include the angular spread of the emitters.
// For example, ballistic fronts travel 1.52 path lengths per cue and
// reach the ground after ~.11 + .89/1.52 of the cue has elapsed.
const arrival={
  crash:[.698,'impact',.74,.34,-90],comet:[.698,'impact',.83,.41,-56],
  crush:[.21,'quake',.66,.39,-87],fissure:[.315,'quake',.44,.36,9],
  tremor:[.315,'quake',.34,.3,-9],jaws:[.587,'impact',.39,.18,-90],
  burst:[.229,'blast',.77,.35,89],flare:[.223,'blast',.5,.28,66],
  bolt:[.296,'impact',.46,.21,90],cross:[.31,'cut',.49,.18,29],
  cut:[.31,'cut',.49,.21,31],sabre:[.309,'cut',.38,.19,11],
  claw:[.31,'cut',.32,.2,-151],axe:[.312,'cut',.54,.23,-65],
  parry:[.31,'impact',.39,.15,-52],counter:[.31,'cut',.38,.2,16],
  lance:[.315,'cut',.34,.16,0],auger:[.323,'impact',.38,.22,0],
  pressure:[.398,'wave',.44,.38,16],slug:[.403,'impact',.36,.2,0]
}
// `quiet` lists IDs without a contact; `lead(s, cues, direction, mass)` adds
// the pack's own opening contact before the cue contacts.
export function cueContacts({quiet=[],lead}:{
  quiet?:number[],lead?:(settings:{arms?:string,tilt?:number},cues:string[][],
    direction:(at:number,type:string,power:number,span:number,angle:number)=>void,mass:number)=>void
}={}){
  const silent=new Set(quiet)
  return s=>{
    if(s.loop||!s.cues||silent.has(s.id))return []
    const cues=s.cues.split(' ').map(item=>item.split(':'))
    const events=[]
    const direction=(at,type,power,span,angle)=>{
      const a=angle*Math.PI/180
      events.push(event(at,type,power,span,Math.cos(a),Math.sin(a)))
    }
    const mass=s.scaleTag==='epic'?1.13:s.scaleTag==='small'?.76:.94
    lead?.(s,cues,direction,mass)
    for(const [key,start,end,,rotation] of cues){
      if(!arrival[key])continue
      const [fraction,type,power,span,angle]=arrival[key]
      const at=(+start+(end-start)*fraction)*.01
      direction(at,type,mass*power,span,angle+(+rotation||0))
    }
    // A physical contact and its luminous echo must not double the impulse.
    const kept=[]
    for(const e of events.sort((a,b)=>b.power-a.power)){
      if(kept.every(other=>Math.abs(other.at-e.at)*s.duration>.29))kept.push(e)
      if(kept.length===3)break
    }
    return kept.sort((a,b)=>a.at-b.at)
  }
}
export const hasArrival=key=>!!arrival[key]
