import {accentOf,accentPlan,onRing,VOLT} from '../../core/formKit/index.js'

// An accent of the original blast: plasma is drawn together before it, forks
// shoot out over the ground with it and die in the scorched ring.
export const plan=seed=>accentPlan(seed,{count:[7,12],debris:[320,480]})
export default function lightningBlast(group,recipe){
  const {roll,...own}=plan(recipe.seed),a=accentOf(group,recipe,{...own,roll},{spots:[[0,1,0],[0,.04,0]],style:VOLT}),hit=a.when(.02)
  const angle=i=>own.pattern+i/own.count*6.2832+roll.range(-.2,.2)
  const inward=Array.from({length:own.count*2},(_,i)=>({to:onRing(angle(i),roll.range(.8,2.4),roll.range(.05,2.2)),at:a.when(0,roll.range(-.5,-.04)),span:roll.range(.1,.2)}))
  const out=Array.from({length:own.count*3},(_,i)=>({from:i%2,to:onRing(angle(i),roll.range(1.8,3.8),i%4&&own.layout<2?.06:roll.range(.4,2.6)),at:a.when(.02,roll.range(0,[.25,.6,.4][own.layout])),span:roll.range(.2,.5),lift:roll.range(0,.5)}))
  a.links([...inward,...out],{wide:.5})
  a.lights([{kind:'gather',at:hit,span:.6,radius:3},{kind:'flash',at:hit,span:.65,radius:4.6,power:1.4},{kind:'ring',spot:1,at:hit,span:.9,radius:5},{kind:'ring',spot:1,at:a.when(.02,.15),span:1,radius:3.4,power:.8},{kind:'glow',spot:1,at:hit,span:1.5,radius:4.6,power:1.3}])
  a.crown({spot:1,at:hit,span:.6,bells:[[1.5,2.4,.35],[1.1,2.5,1.1],[.5,2.2,1.8]]})
  a.sparks([{mode:'gather',at:hit,count:own.debris*.35,span:.6},{mode:'burst',at:hit,count:own.debris*.65,span:1.1}],{throwOf:[12,1,7,.2],pullOf:[3.2,.4,.6,0],stretch:8})
  return a.tick
}
lightningBlast.accent=true
