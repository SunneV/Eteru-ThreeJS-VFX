import {mulberry32} from '../../core/rng.js'
import {struck} from '../../core/wardModes.js'

// Integral turns keep the same pose on both sides of the loop. Each patch
// has a different start along the same wave, including the rear of a dome.
export function pulsePattern(r){
  const next=mulberry32(r.seed??r.id??1)
  const turns=(next()<.5?-1:1)*(2+Math.floor(next()*2))
  return [turns,next(),2+Math.floor(next()*3),.083+.157*next()]
}

const gate=(v,lo,hi)=>{
  const x=Math.min(1,Math.max(0,(v-lo)/(hi-lo)))
  return x*x*(3-2*x)
}

// One contact clock for the GPU, the canvas preview and arbitrary seeks.
export function barrierTime(s,t){
  const mode=s.shieldMode||'still',duration=s.duration||6
  const steady=mode==='still',breaking=mode==='break',raise=mode==='raise'
  const attack=struck(mode)
  const phase=steady?0:breaking||raise?Math.min(1,t/duration):(t/duration)%1
  const hit=attack?(phase-.36)*duration:1.6
  const force=attack?s.force??1:0
  const damage=mode==='absorb'?0:attack
    ?Math.max(breaking?.82:.13,s.damage??0)*gate(phase,.36,.52)*(breaking?1:1-gate(phase,.72,.98))
    :s.damage??0
  const build=raise?gate(phase,0,.24)*(1-gate(phase,.8,1)):1
  const fracture=!breaking?0:s.wardBreak==='cleave'?gate(phase,.47,.81)
    :s.wardBreak==='implode'?gate(phase,.436,.69):gate(phase,.39,.77)
  const shine=breaking?1-gate(phase,.78,1):1
  return {phase,hit,force,damage,build,fracture,shine}
}

// The trail and its head follow a signed distance measured from the hit.
// A penetrating lance loses speed in the glass, then continues on the
// same tangent. A deflected or absorbed one stops precisely at the pane.
export function lanceAt(hit,breach){
  if(hit>0)return breach?-hit*(1.08+.31*hit):0
  const t=1.+hit*.98
  return 1.-t*(.54+.46*t)
}
