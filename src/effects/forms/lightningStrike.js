import {accentOf,accentPlan,onRing,VOLT} from '../../core/formKit/index.js'

// An accent of the original strike: the ground is charged first, streamers
// climb towards the sky, the bolt answers, the current runs out over the
// ground and leaves smoke.
export const plan=seed=>accentPlan(seed,{count:[6,11],debris:[260,420]})
export default function lightningStrike(group,recipe){
  const {roll,...own}=plan(recipe.seed),a=accentOf(group,recipe,{...own,roll},{spots:[[0,.05,0],[0,1.1,0]],style:VOLT}),hit=a.when(0)
  const angle=i=>own.pattern+i/own.count*6.2832*[1,.6,1][own.layout]+roll.range(-.25,.25)
  const streamers=Array.from({length:own.count*2},(_,i)=>{const at=a.when(0,-.52+.5*Math.sqrt(i/own.count/2)),r=roll.range(0,.9)
    return {to:[Math.cos(angle(i))*r,.4+2.6*(i/own.count/2)*roll.range(.5,1),Math.sin(angle(i))*r],at,span:roll.range(.1,.2)}})
  const creeping=Array.from({length:own.count*3},(_,i)=>{const far=[1,1.35,.8][own.layout]
    return {to:onRing(angle(i),roll.range(1.2,3.3)*far,.06),at:a.when(0,1.7*(i/own.count/3)**1.6),span:roll.range(.2,.5),lift:roll.range(0,.35)}})
  a.links([...streamers,...creeping])
  a.lights([{kind:'gather',spot:1,at:hit,span:.6,radius:3.1,power:1.4},{kind:'glow',at:hit,span:2,radius:4.6,power:1.3},{kind:'flash',spot:0,at:hit,span:.7,radius:3.8,power:1.2},
    {kind:'ring',at:hit,span:.9,radius:4.8},{kind:'ring',at:a.when(0,.13),span:.8,radius:3.1,power:.8}])
  a.crown({at:hit,span:.55,bells:[[1.5,1.5,.5],[.8,1.6,1.5]]})
  a.puffs({at:hit,span:2,count:12,push:[1.5,1.5,.75],shade:a.uniforms.deep,lit:a.uniforms.body,dense:.3})
  a.sparks([{mode:'gather',at:hit,count:own.debris*.25,span:.55},{mode:'burst',at:hit,count:own.debris*.5,span:1.3},{mode:'rise',at:hit,count:own.debris*.25,span:2}],{throwOf:[10,.8,9,.2],airOf:[1.4,2.2,1,.4],pullOf:[2.6,.3,.2,.1],stretch:7})
  return a.tick
}
lightningStrike.accent=true
