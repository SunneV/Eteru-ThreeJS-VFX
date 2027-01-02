import {accentOf,accentPlan,shoots,shotOf,SOFT} from '../../core/formKit/index.js'

// An accent of the original bolt: light is drawn into one point, runs ten
// metres on a clean ribbon of gold and opens at the hit like a sun.
export const plan=seed=>accentPlan(seed,{count:[5,8],debris:[440,620]})
export default function goldenBolt(group,recipe){
  const {roll,...own}=plan(recipe.seed),shot=shotOf(recipe),a=accentOf(group,recipe,{...own,roll},{...shot,style:SOFT,axis:[-.55,.3,.8]}),cycle=recipe.duration
  const hit=shoots(a,shot,own.debris,{radius:5.2,power:.85,wake:{count:12,wide:.36,length:.46,radius:.5,turns:[.6,1.8,1.1][own.layout]},bells:[[1.5,3.6,.3],[1,3.2,1.1]],shell:.55,look:{throwOf:[12,1,5,.2],stretch:9},extra:[{kind:'bead',spot:3,at:a.when(.01),span:(a.when(shot.hit)-a.when(.01))*cycle,radius:1.7,power:1},{kind:'wheel',spot:1,at:a.when(shot.hit),span:.9,radius:5},{kind:'wheel',spot:1,at:a.when(shot.hit,.12),span:.9,radius:3.6,power:.8}]})
  a.bloom({spot:1,at:hit,span:1.1,petals:own.count*2,reach:[3.2,2.8,3.6][own.layout],cup:[.1,.5,.2][own.layout],rings:2,wide:.42})
  a.ribbons({name:'Rays that stay',spot:1,at:[hit,hit+.12/cycle],span:1.5,count:18,wide:.3,way:'outward',coil:[3.6,.6,.3,.5]})
  return a.tick
}
goldenBolt.accent=true
