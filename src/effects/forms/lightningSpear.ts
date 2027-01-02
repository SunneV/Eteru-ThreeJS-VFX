import {accentOf,accentPlan,blow,onRing,shotOf,trails,VOLT} from '../../core/formKit/index.js'

// An accent of the original spear: the charge draws together, the spear flies
// more than ten metres, drops arcs to the ground below it and strikes with
// a thunderclap that forks into the ground.
export const plan=seed=>accentPlan(seed,{count:[6,11],debris:[320,480]})
export default function lightningSpear(group,recipe){
  const {roll,...own}=plan(recipe.seed),shot=shotOf(recipe),a=accentOf(group,recipe,{...own,roll},{...shot,style:VOLT,axis:[-1,.45,0]}),hit=a.when(shot.hit)
  const angle=i=>own.pattern+i/own.count*6.2832+roll.range(-.3,.3),[sx,sy]=shot.start,[ex,ey]=shot.end
  const charge=Array.from({length:own.count},(_,i)=>{const r=roll.range(.6,1.5);return {to:[sx+Math.cos(angle(i))*r,sy+Math.sin(angle(i))*r*.8,roll.range(-.7,.7)],at:a.when(0,-.55+.5*i/own.count),span:roll.range(.12,.22)}})
  const dropped=Array.from({length:own.count},(_,i)=>{const k=(i+.6)/own.count;return {from:3,to:[sx+(ex-sx)*k+roll.range(-.6,.6),.05,roll.range(-.9,.9)],at:a.when(shot.hit*k*.97),span:roll.range(.18,.36)}})
  const forks=Array.from({length:own.count*3},(_,i)=>{const r=roll.range(1,3)
    const to=own.layout===0||i%2?onRing(angle(i),r,.05,shot.end):own.layout===1?[ex+Math.cos(angle(i))*r,ey+Math.sin(angle(i))*r,roll.range(-1,1)]:[ex+r,ey+Math.sin(angle(i))*r*.5,Math.cos(angle(i))*r*.6]
    return {from:1+i%2,to,at:a.when(shot.hit,1.1*(i/own.count/3)**1.8),span:roll.range(.18,.45)}})
  a.links([...charge,...dropped,...forks],{wide:.5})
  a.lights([{kind:'gather',at:a.when(0,.06),span:.62,radius:2.5,power:1.4},{kind:'flash',at:a.when(0,.05),span:.4,radius:2.2},...blow(1,2,hit,4.2,a.when(shot.hit,.12)),{kind:'wheel',spot:1,at:hit,span:.6,radius:3}])
  trails(a,{count:10,wide:.17,length:.2,radius:.75,turns:1.6})
  a.puffs({spot:2,at:hit,span:1.6,count:10,push:[1.5,1.2,.7],shade:a.uniforms.deep,lit:a.uniforms.body,dense:.26})
  a.sparks([{mode:'gather',at:a.when(0,.05),count:own.debris*.15,span:.55},{mode:'shed',spot:3,at:[a.when(.02),hit],count:own.debris*.35,span:.8},{mode:'burst',spot:1,at:hit,count:own.debris*.5,span:1.2}],
    {throwOf:[11,.9,8,.18],pullOf:[2.4,.4,.7,0],shedOf:[1.5,.12,2.4,.3],stretch:8})
  return a.tick
}
lightningSpear.accent=true
