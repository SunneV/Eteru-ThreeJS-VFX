import {accentOf,accentPlan,blow,shotOf,trails,FIRE} from '../../core/formKit/index.js'

// An accent of the original fireball: flames are drawn together, the ball
// flies more than ten metres on a burning tail and ends in a real explosion.
export const plan=seed=>accentPlan(seed,{count:[8,13],debris:[380,560]})
export default function fireball(group,recipe){
  const {roll,...own}=plan(recipe.seed),shot=shotOf(recipe),a=accentOf(group,recipe,{...own,roll},{...shot,style:FIRE,axis:[-.5,1,0]}),hit=a.when(shot.hit)
  // Layouts: one large blast, two, a blast that rolls on.
  const [x]=shot.end,blasts=[[[0,0,1.05,0]],[[0,0,.85,0],[-1.5,1.1,.6,.22]],[[0,0,.8,0],[1.5,-.5,.62,.16],[2.7,.5,.45,.32]]][own.layout]
  for(const [dx,z,size,late] of blasts)a.layer('burst',{at:[x+dx,0,z*own.direction],from:a.when(shot.hit,late),span:2.2,size:size*own.size,heavyBurst:true,seed:dx*7+3})
  a.lights([{kind:'gather',at:a.when(0,.08),span:.68,radius:2.4,power:1.3},{kind:'flash',at:a.when(0,.05),span:.4,radius:2},...blow(1,2,hit,4.6,a.when(shot.hit,.13))])
  a.crown({spot:2,at:hit,span:.8,bells:[[1.5,2.8,.4],[1.1,2.4,1.1]]})
  trails(a,{count:own.count,wide:.42,length:.17,radius:.5,turns:.7,fan:1.5})
  a.sparks([{mode:'gather',at:a.when(0,.05),count:own.debris*.12,span:.6},{mode:'shed',spot:3,at:[a.when(.02),hit],count:own.debris*.38,span:1.1},{mode:'burst',spot:1,at:hit,count:own.debris*.35,span:1.6},{mode:'rise',spot:2,at:hit,count:own.debris*.15,span:2.2}],
    {throwOf:[12,.95,8,.22],pullOf:[2.4,.5,.7,0],shedOf:[1.1,.1,1.6,.45],airOf:[1.6,2.6,1,.5],stretch:7})
  return a.tick
}
fireball.accent=true
