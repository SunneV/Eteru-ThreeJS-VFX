import {Color} from 'three'
import {countries,lightsOf} from '../../shared/flags/countries.js'
import {HIT} from '../../shared/flags/arrivals.js'
import {flagOfSparks} from '../../shared/flags/sparks.js'
import {common,gl,lamp,wonder} from '../../shared/showKit.js'
import {climbing} from './climb.js'
import {glitter} from './glitter.js'
import {greeting} from './greeting.js'
import {scenery} from './scenery.js'
import {LONG,MIDDLE,SHOW,showOf,STAFF,TALL} from './timing.js'

// A flag as an effect of its own. Sparks gather and climb, one blow throws
// them apart, they run together to the flag, it waves, and a second blow from
// inside turns it into rain.
// forming: a ball that turns into ribbons, a winding from the staff, two
// comets that sew, or there on one blow: strikes of colour, a shell, a rush of
// sparks from all around, a scroll that unrolls. ending: torn from the free end, burst from the middle,
// fallen like a curtain. climbing: how many sparks rise. side: all from the
// left, from the right, from all around. layout: where loose sparks hang.
export const plan=seed=>common(seed,roll=>({forming:roll.int(0,6),ending:roll.int(0,2),climbing:roll.int(3,7),side:roll.int(-1,1),layout:roll.int(0,2),
  gusts:[roll.range(.55,.95),SHOW.stands+roll.range(.25,1.0),SHOW.stands+roll.range(1.7,2.7)],folds:[roll.range(2.05,2.95),roll.range(.55,1.35),roll.sign(),1],wave:roll.range(.56,.68)}))
// `entrance` 0 leaves it to the seed, 1 is the first way.
export const ownOf=recipe=>{const own=plan(recipe.seed);return recipe.entrance>0?{...own,forming:Math.min(6,Math.round(recipe.entrance)-1)}:own}
// In the world the flag has a fixed place. One may walk around it.
const facing=gl`void facing(out vec3 right,out vec3 up,out vec3 front){right=vec3(1.,0.,0.);up=vec3(0.,1.,0.);front=vec3(0.,0.,1.);}
`
// The palette of the record belongs to its flag. When another country is
// chosen its own colours light the show, colours of one's own always stay.
const palettes=countries.map(lightsOf),same=(a,b)=>a.every((c,i)=>c.toLowerCase()===b[i]?.toLowerCase())
export const lightsIn=(colors,country)=>palettes.some(p=>same(p,colors))?palettes[country]:colors

export function render(group,recipe){
  const country=Math.min(countries.length,Math.max(1,Math.round(recipe.country??1)))-1,own=ownOf(recipe),{forming,ending,size,direction}=own,quick=forming>2,spread=[.34,.24,.36][ending]
  group.scale.setScalar(recipe.spellReach??1)
  const tall=TALL*size,heart=[forming===1?-1.9:0,MIDDLE,.25],bar=recipe.beat??0,lights=lightsIn(recipe.colors,country),show=showOf(recipe)
  const w=wonder(group,{...recipe,colors:lights},own,{spots:[heart],uniforms:{lights:{value:lights.map(c=>new Color(c))},gone:{value:show.rip}}}),{detail,crowd}=w
  // With the large greeting it hangs high in the air: there is no ground to light.
  const high=(recipe.greeting??0)>1,all={...w,own,heart,high,show}
  scenery(all)
  climbing(all)
  flagOfSparks(w,{code:countries[country],facing,many:detail.pick(2300,1200,countries[country]==='us'?900:600),trails:detail.pick(760,380,150),rows:detail.pick(10,7,4),steps:detail.pick(8,7,6),
    long:LONG*size,tall,tempo:own.wave,turn:.10*direction,pole:[STAFF*size,MIDDLE,0],wind:[...own.gusts,1.5+.8*own.gusts[0]],folds:own.folds,torn:crowd(150,24),
    when:quick?[SHOW.blow-HIT,.62,show.rip,spread]:[SHOW.blow,SHOW.stands-SHOW.blow,show.rip,spread],beat:[bar,SHOW.blow,quick?1:0],ways:[forming,ending,.11,SHOW.last-SHOW.rip-spread-.04],staff:[-MIDDLE+.05,tall/2+.22],heart,order:7})
  glitter(all)
  greeting(all,recipe.greeting??0,country,facing,recipe.seed,bar)
  return lamp(w,[{at:.05,rise:.3,hold:.2,fall:.3,power:4,place:[0,.7,1.2]},{at:SHOW.climb,rise:.2,hold:.5,fall:.2,power:7,place:t=>[0,1+Math.max(0,t-SHOW.climb)*4,1]},
    {at:SHOW.blow,rise:.03,hold:.10,fall:.8,power:32,place:[heart[0],MIDDLE,1.5]},{at:SHOW.blow+.5,rise:.5,hold:Math.max(0,show.rip-SHOW.blow-1.6),fall:.5,power:12,place:[0,3.4,2.4]},
    {at:show.rip,rise:.03,hold:.14,fall:1.3,power:52,place:[0,MIDDLE,1.5]},{at:show.rip+.6,rise:.4,hold:.6,fall:1,power:10,place:[.8,1.2,2]}])
}
// Seconds, degrees round the stage, distance, height of the eye and of the
// aim, lens, how far it looks aside. It starts among the first sparks, backs
// away with the blow, and looks to where the flag begins: a ball needs room
// all around, a winding starts at the staff, two comets at both corners.
export const flights=[[[1.35,3,11.0,2.1,4.55,51,0],[1.72,1,13.3,2.35,4.85,51,0]],[[1.35,3,10.9,2.1,4.5,51,-1.1],[1.85,1,13.3,2.3,4.8,51,-1.5],[2.2,0,13.4,2.3,4.8,51,-1.3]],[[1.35,3,11.0,2.1,4.55,51,-.5],[1.68,1,13.0,2.3,4.8,51,-.6]]].map(own=>
  [[0,9,5.2,1.15,.9,46,0],[.75,6,7.7,1.6,2.5,49,0],...own,[2.6,-1,13.0,2.35,4.8,50,-.35],[4.2,-9,12.5,1.8,4.85,49.5,-.45],[6.05,-17,12.8,1.6,4.85,51,-.3],[6.75,-17,14.2,1.8,4.5,52,.2],[8.8,-9,14.0,2.2,3.3,51,.2]])
// The quick ways need room at once: the eye is far out before the blow.
const quickFlight=own=>[[0,9,5.6,1.15,1.2,46,0],[.55,6,9.6,1.8,3.2,50,0],...own,[2.2,-1,12.8,2.3,4.8,50,-.35],[4.2,-9,12.5,1.8,4.85,49.5,-.45],[6.05,-17,12.8,1.6,4.85,51,-.3],[6.75,-17,14.2,1.8,4.5,52,.2],[8.8,-9,14.0,2.2,3.3,51,.2]]
for(let i=0;i<4;i++)flights.push(quickFlight([[1.22,3,13.6,2.2,4.7,51,-.2],[1.42,2,14.2,2.4,4.8,51.5,-.3]]))
export const calm={eye:[0,2.4,14.2],aim:[0,4.6,0],lens:50}
