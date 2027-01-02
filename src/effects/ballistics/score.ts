// Phase score of a volley: charge, launch, flight, hit, breach and afterglow,
// read from the same shot plan the renderer uses.
import {shotPlan,hasTarget,blades,integrityAt} from './plan.js'

const flight={
  fan:'Trails fan out from a common launch line.',
  line:'The flight follows a straight firing lane.',
  helix:'Glowing wakes coil around the flight axis.',
  rain:'The projectiles drop from high above the target.',
  swarm:'Trails curl inwards from the surrounding ring.',
  orbit:'The incoming paths twist out of the launch ring.',
  barrage:'The shots leave scattered firing positions.',
  pincer:'Opposing flanks release their shots.',
  cascade:'The barrage sweeps down from a high line.',
  serpent:'The flight bends from side to side.',
  bow:'The projectiles arc upwards before descending.',
  sweep:'Trails spread across the firing lane.'
}
const aim={
  focus:'Every trajectory converges on one point.',
  cluster:'The shots converge on a small patch of the target.',
  scatter:'The shots spread out across the target.',
  cross:'The volley splits towards four separate sectors.',
  sweep:'The aim shifts along a diagonal.',
  whorl:'The impact points trace out a widening spiral.'
}
export function barrage(s,l){
  const paths=shotPlan(s),first=paths[0],last=paths.at(-1),d=s.duration
  const wall=hasTarget(s),swords=blades(s),single=paths.length===1
  const route=single?'A single luminous wake traces the trajectory.':flight[s.pattern]||flight.line
  const rows=[]
  const add=(t,title,description)=>rows.push([t/d,l(title),l(description)])
  add(0,swords?'Summon':'Charge',swords?
    'Light gates take shape around the suspended blades.':
    wall?'The shield lights up across from the charging shot.':
    'Light gathers at the launch point.')
  add(first.launch,single?'Launch':('Volley ×'+paths.length+''+paths.length),swords?
    'The blades break free of their gates.':route)
  add((first.launch+first.hit)*.5,'Flight',(!single&&aim[s.aim])||(
    wall?'The bright tip closes in on the shield.':
    'The trail stretches out behind the leading shot.'))
  add(first.hit,wall?'Shield hit':'Impact',
    wall?'A local flare spreads across the struck surface.':
    'A flash marks the end of the first trajectory.')
  if(wall){
    const broken=paths.find(p=>!p.passes&&integrityAt(s,p.hit,...p.uv as [number,number])<=0)
    if(broken)add(broken.hit,'Breach',
      'The shield loses its last local resistance at the impact point.')
    const through=paths.find(p=>p.passes)
    if(through)add(through.hit,'Pass-through',
      'The next shot passes through a gap without recoil.')
  }
  const recover=wall&&s.healing>0
  add(last.hit+(d-last.hit)*.41,recover?'Recovery':'Afterglow',recover?
    'Local damage recedes as the field recovers.':
    'The last wakes and flashes fade.')
  return rows
}
