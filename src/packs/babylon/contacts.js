// Contacts of astral gates: the landing of the flight, then the growth of
// tall impacts.
import {gateContact} from '../../engine/events/flames.js'
import {contact as event} from '../../engine/events/kit.js'

const hardFlights=new Set(['lance','zig','bite','spear','drill','rake','cut','chain','refract'])
const landings={
  crater:['quake',1.02,.46],wall:['quake',.81,.36],lava:['blast',.97,.41],
  cuts:['cut',.67,.22],rift:['cut',.78,.31],cross:['impact',.65,.27],
  prison:['impact',.58,.25],fence:['impact',.51,.17],wave:['splash',.43,.31],
  shard:['impact',.44,.24],crown:['impact',.53,.21],net:['impact',.38,.18]
}
export function gateContacts(s){
  if(s.loop)return []
  const hit=landings[s.impact]
  if(!hit||(!hardFlights.has(s.flight)&&!['crater','wall','lava','wave','cuts'].includes(s.impact)))return []
  const [type,power,span]=hit
  const side=s.flight==='rake'?Math.sin(gateContact*15):s.flight==='bite'?-.5:type==='cut'?.86:.08
  const out=[event(gateContact,type,power,span,side,-.72)]
  // The rising spires / caldera finish their growth at .65, after the beam lands.
  if((s.impact==='wall'||s.impact==='crater')&&s.duration>=4.8)
    out.push(event(.65,'wave',power*.41,.33,-side*.4,.66))
  return out
}
