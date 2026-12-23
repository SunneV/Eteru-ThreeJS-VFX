import {accentOf,accentPlan,blow,shotOf,trails,FIRE} from '../../core/formKit/index.js'

// An accent of the original bolt: a needle of flame that is wound tight
// before it goes, cuts more than ten metres of air and bursts forward.
export const plan=seed=>accentPlan(seed,{count:[6,11],debris:[300,440]})
export default function firebolt(group,recipe){
  const {roll,...own}=plan(recipe.seed),shot=shotOf(recipe),a=accentOf(group,recipe,{...own,roll},{...shot,style:FIRE,axis:[1,.35,0]}),hit=a.when(shot.hit)
  a.lights([{kind:'gather',at:a.when(0,.05),span:.5,radius:1.8,power:1.4},{kind:'wheel',at:a.when(0,.04),span:.45,radius:1.5},...blow(1,2,hit,3.3,a.when(shot.hit,.11)),{kind:'wheel',spot:1,at:hit,span:.5,radius:2.4},
    // Rings of torn air that the needle leaves behind.
    ...[.3,.55,.8].map((k,i)=>({kind:'wheel',spot:3,at:a.when(shot.hit*k),span:.45,radius:[1.1,1.4,1.7][(i+own.layout)%3],power:.8}))])
  a.crown({spot:1,at:hit,span:.6,bells:[[.7,3,1],[.35,2.6,1.8]]})
  a.layer('burst',{at:[shot.end[0],0,0],from:hit,span:1.7,size:.6*own.size,heavyBurst:true})
  a.ribbons({name:'Wound up',at:a.when(0,.05),span:.55,count:9,wide:.16,coil:[1.9,1.2*own.direction,.4,0]})
  trails(a,{count:own.count,wide:.2,length:.22,radius:[.35,.6,.9][own.layout],turns:2.2,fan:.7})
  a.sparks([{mode:'shed',spot:3,at:[a.when(.02),hit],count:own.debris*.4,span:.8},{mode:'burst',spot:1,at:hit,count:own.debris*.6,span:1.2}],
    {throwOf:[13,.6,7,.2],shedOf:[1,.18,2,.2],stretch:9})
  return a.tick
}
firebolt.accent=true
