import {accentOf,accentPlan,shoots,shotOf,FROST} from '../../core/formKit/index.js'

// Cold is wound into a lance of light, long and thin and without a body. It
// flies more than ten metres, and where it strikes a flower of ice opens,
// holds for a moment and shatters.
export const plan=seed=>accentPlan(seed,{count:[7,12],debris:[420,600]})
const hitOf=(a,shot)=>a.when(shot.hit)
export default function iceLance(group,recipe){
  const {roll,...own}=plan(recipe.seed),shot=shotOf(recipe),a=accentOf(group,recipe,{...own,roll},{...shot,style:FROST,axis:[-.6,.25,.75]})
  const hit=shoots(a,shot,own.debris*.7,{radius:5,wake:{count:14,wide:.42,length:.34,radius:.75,turns:1.6},bells:[[1.5,3.2,.3],[.8,3,1.2]],extra:[{kind:'bead',spot:3,at:a.when(.01),span:(hitOf(a,shot)-a.when(.01))*recipe.duration,radius:1.5,power:1.1},{kind:'flash',spot:1,at:a.when(shot.hit,.72),span:.7,radius:4,power:1.2},{kind:'ring',spot:2,at:a.when(shot.hit,.72),span:.9,radius:4.6}]}),broken=a.when(shot.hit,.72)
  a.ribbons({name:'Lance',count:9,wide:.8,rows:[34,20,12],way:`
vec3 wayOf(float v){float c=clamp(phaseOf(life)+.07-v*(.2+.1*trait.y),0.,HIT),q=1.-v;vec3 p=flightAt(c);return p+vec3(0.,cos(trait.x*6.2832),sin(trait.x*6.2832))*(.34*sin(3.1416*min(1.,1.6*v))*(1.-.6*v)+.02)*trait.w;}
float powerOf(vec4 seat,vec4 trait,float v){float c=phaseOf(life);return smoothstep(-.01,.03,c)*smoothstep(HIT+.04,HIT,c)*1.8;}
`,fill:(i,n)=>[[3,0,0,i+1],[i/n,roll.next(),roll.next(),roll.next()]]})
  // Layouts: one open flower, a narrow double one, a wheel of three rings.
  a.bloom({spot:1,at:hit,span:1.2,petals:own.count,reach:[2.9,2.4,3.3][own.layout],cup:[.35,.9,.1][own.layout],rings:[2,2,3][own.layout],wide:.62})
  a.rime([{spot:2,at:hit,span:1.9,radius:4.2,grow:.7}])
  a.sparks([{mode:'burst',spot:1,at:broken,count:own.debris*.3,span:1.3}],{name:'Broken flower',throwOf:[8.5,1,8,.2],stretch:6,grain:[.02,.075]})
  return a.tick
}
