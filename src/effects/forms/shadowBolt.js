import {accentOf,accentPlan,shoots,shotOf,SOFT} from '../../core/formKit/index.js'

// An accent of the original bolt: shadow is sucked into one point, its flight
// tears a rag of black smoke with a violet edge, and the hit first swallows
// all light and then throws it out.
export const plan=seed=>accentPlan(seed,{count:[5,9],debris:[440,620]})
export default function shadowBolt(group,recipe){
  const {roll,...own}=plan(recipe.seed),n=own.count,shot=shotOf(recipe),a=accentOf(group,recipe,{...own,roll},{...shot,style:SOFT,axis:[-.6,.35,.7]}),cycle=recipe.duration,many=Array.from({length:12},(_,i)=>a.when(shot.hit*(i+.5)/12)),end=a.when(shot.hit)
  const hit=shoots(a,shot,own.debris,{radius:5.4,power:1.2,wake:{count:13,wide:.42,length:.4,radius:.85,turns:1.7},bells:[[1.5,3.4,.3],[.95,3.2,1.2]],shell:.55,extra:[{kind:'gather',spot:1,at:end,span:.45,radius:3.6,power:1.4},{kind:'bead',spot:3,at:a.when(.01),span:(end-a.when(.01))*cycle,radius:1.6,power:.9},{kind:'ring',spot:1,at:a.when(shot.hit,.16),span:1,radius:5.6}]})
  a.puffs({name:'Black smoke',spot:[...many.map(()=>3),1,1,1,1],at:[...many,hit,hit+.01,hit+.02,hit+.04],span:1.7,count:48,push:[.9,.8,1.05],dark:true,dense:.55})
  // Claws of shadow that reach out of the hit and curl back.
  a.ribbons({name:'Claws',count:n*3,wide:.6,rows:[34,20,12],extra:{hit:{value:hit}},way:`
uniform float hit;
float reachOf(){float b=past(life,hit)/1.5;return smoothstep(0.,.16,b)*smoothstep(1.,.55,b);}
vec3 wayOf(float v){vec3 x,z;square(axis,x,z);float a=(floor(trait.x*${n}.)+.5)/${n}.*6.2832+(trait.y-.5)*.3+turn*1.5*v*v,r=2.9*size*v*reachOf()*(.75+.5*trait.z);return spot(1.,life)+x*cos(a)*r+z*sin(a)*r+axis*(1.7*v*v*(1.+.5*sin(life*cycle*6.+trait.y*9.)))+wander(v*3.+trait.x*30.,seat.w*7.)*wild*.25*v;}
float powerOf(vec4 seat,vec4 trait,float v){float b=past(life,hit)/1.5;return b<0.||b>1.?0.:1.2*reachOf()*(1.-.7*v);}
`,fill:(i,m)=>[[1,0,0,i+1],[(i+.5)/m,roll.next(),roll.next(),0]]})
  return a.tick
}
shadowBolt.accent=true
