import {accentOf,accentPlan,strikes,FROST} from '../../core/formKit/index.js'

// An accent of the original nova: everything cold streams in and tightens,
// for a blink it is still, then the wave breaks out, the ground turns white
// and needles of ice stand in its way.
export const plan=seed=>accentPlan(seed,{count:[14,24],debris:[460,640]})
const Y=1.94
export default function frostNova(group,recipe){
  const {roll,...own}=plan(recipe.seed),a=accentOf(group,recipe,{...own,roll},{spots:[[0,Y,0],[0,.04,0]],style:FROST}),hit=a.when(.8),cycle=recipe.duration
  strikes(a,[{at:hit,radius:7.4,power:1.3},{at:hit+.13/cycle,radius:8.6,power:.7}],{gather:1.1,bells:[[1.55,5.4,.15],[1.3,5,.8],[.6,3.8,2]],span:1,shell:.72,extra:[{kind:'glow',spot:1,at:a.when(.35),span:1.4,radius:3.6}]})
  a.ribbons({name:'Cold drawn in',at:[a.when(.45),a.when(.62),hit],span:.85,spread:.03,count:24,wide:.26,coil:[4.6,1,.5,.05]})
  // Layouts: thrown flat, in a spiral, in rising arcs.
  a.ribbons({name:'Cold thrown out',at:hit,span:1.1,spread:.012,count:own.count*2,wide:.34,way:'outward',coil:[[6,.1,.95,1.6],[5.4,1.1,.9,1.4],[4.8,.3,.5,2.4]][own.layout]})
  a.rime([{spot:1,at:hit,span:(1-hit)*cycle*1.02,radius:6.4,grow:.7}],{cover:1.2})
  a.puffs({spot:1,at:[hit,hit+.02,hit+.05],span:1.7,count:24,push:[5.2,.6,1.1],shade:a.uniforms.deep,lit:a.uniforms.glow,dense:.34})
  a.sparks([{mode:'gather',at:hit,count:own.debris*.22,span:1.1},{mode:'burst',at:hit,count:own.debris*.55,span:1.7},{mode:'rise',spot:1,at:hit,count:own.debris*.23,span:1.8}],{throwOf:[15,1,6,.2],pullOf:[4.4,.8,.6,0],airOf:[4.6,2.6,1,.6],stretch:8,grain:[.014,.05]})
  return a.tick
}
frostNova.accent=true
