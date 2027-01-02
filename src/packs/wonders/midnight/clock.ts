import {common,lamp,wonder} from '../kit.js'
import {breaking} from './clockBreak.js'
import {dial} from './clockDial.js'
import {dust} from './clockDust.js'
import {hands} from './clockHands.js'
import {rim} from './clockRim.js'
import {trainOf} from './clockSigns.js'
import {streams} from './clockStreams.js'
import {orderOf,worksOf} from './clockTime.js'
import {CLOCK,HIGH,TICKS,tickAt} from './timing.js'

// A clock of light at five to twelve. Every tick frees one element of the
// year and winds it into the heart, the hands meet, the night holds its
// breath, and the clock breaks.
// The seed picks the wheels and the way the glass breaks (layout), how many
// pieces there are (count, arcs), the order of the elements and their ways.
export const plan=seed=>common(seed,roll=>({layout:roll.int(0,2),count:roll.int(20,30),arcs:roll.int(9,13),order:orderOf(roll),
  flow:Array.from({length:TICKS},(_,i)=>[roll.range(.55,1.15)+(i%2)*.25,roll.range(1.1,2.3),roll.range(-.10,.42),roll.range(0,40)])}))
export function render(group,recipe){
  const own=plan(recipe.seed),works=worksOf(own),train=trainOf(own),w=wonder(group,recipe,own,{spots:[[0,HIGH,0]],uniforms:works.uniforms}),base={uniforms:w.uniforms,detail:w.detail},parts={w,base,own,train}
  group.scale.setScalar(recipe.spellReach??1)
  dial(group,parts)
  rim(group,parts)
  hands(group,parts)
  streams(group,parts)
  breaking(group,parts)
  dust(group,parts)
  const numeral=k=>{const a=(k+1)*Math.PI/6;return [2*Math.sin(a),HIGH+2*Math.cos(a),1.2]}
  return lamp(w,[{at:.1,rise:.9,hold:9.8,fall:2.2,power:7,place:[0,HIGH-1,2.2]},...Array.from({length:TICKS},(_,k)=>({at:tickAt(k),rise:.04,fall:.6,power:14,place:numeral(k)})),
    {at:CLOCK.strike,rise:.04,fall:1,power:18,place:[0,HIGH,1.6]},{at:CLOCK.blow-.55,rise:.5,fall:.1,power:12,place:[0,HIGH,1.2]},{at:CLOCK.blow,rise:.05,hold:.15,fall:4.5,power:46,place:[0,HIGH,1.4]}],t=>{works.set(t);train.set(works.uniforms.beat.value.z,Math.min(t,CLOCK.blow))})
}
// It starts close to the hands and backs away in small steps until the whole
// clock stands in the picture, creeps in with the breath and is thrown back.
// [phase, eye, aim, lens]
const at=t=>+(t/CLOCK.last).toFixed(4)
export const camera=[[0,[-.9,4.9,7.3],[0,5.05,0],42],[at(1.25),[-.6,4.7,7.8],[0,4.85,0],42],[at(1.9),[-.35,4.5,9.2],[0,4.55,0],42],[at(2.6),[0,4.0,10.7],[0,4.32,0],42],[at(6.8),[.4,3.9,10.95],[0,4.32,0],42],[at(10.76),[.7,3.8,10.3],[0,4.32,0],42],[at(10.9),[.7,3.75,10.9],[0,4.32,0],42],[at(11.7),[.62,3.85,10.4],[0,4.32,0],42],
  [at(13.8),[.35,4.0,8.7],[0,4.3,0],42],[at(CLOCK.blow),[.3,4.0,8.9],[0,4.3,0],42],[at(14.45),[0,3.6,14.0],[0,4.4,0],50],[at(16.2),[-.5,3.3,13.2],[0,4.0,0],50],[1,[-1.0,2.7,11.4],[0,2.5,0],50]]
export const fit=1
