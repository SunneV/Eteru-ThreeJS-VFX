import {accentOf,accentPlan,onRing,strikes,SOFT} from '../../core/formKit/index.js'

// An accent of the original spikes: the ground rumbles, light runs through its
// cracks, the spikes break out in a wall of dust, two aftershocks shake them
// and at the end they burst.
export const plan=seed=>accentPlan(seed,{count:[4,7],debris:[460,640]})
export default function rockSpikes(group,recipe){
  const {roll,...own}=plan(recipe.seed),n=own.count,cycle=recipe.duration,feet=Array.from({length:n},(_,i)=>onRing(own.pattern+i/n*6.283,[1.3,2,.8+1.8*i/n][own.layout],.05)),a=accentOf(group,recipe,{...own,roll},{spots:[[0,.9,0],[0,.05,0],...feet],style:SOFT})
  const up=a.when(.004),down=a.when(.72),shakes=[.22,.46].map(v=>a.when(v+(own.path-1)*.07)),around=feet.map((_,i)=>i+2)
  strikes(a,[{at:up,radius:5.6,power:1.1},...shakes.map(at=>({at,radius:3.6,power:.8})),{at:down,radius:6,power:1.1}],{gather:0,bells:[[1.45,4.4,.4],[.45,4.6,2.4]],span:.8,shell:.55,extra:feet.map((_,i)=>({kind:'flash',spot:i+2,at:up+.05*i/n,span:.6,radius:2,power:1.1}))})
  // Cracks that carry light: they creep out before each blow.
  a.ribbons({name:'Cracks',count:n*5,wide:.16,rows:[30,18,10],way:`
vec3 wayOf(float v){float a=trait.x*6.2832,r=.3+(2.4+2.2*trait.y)*v*size;vec3 k=wander(v*3.+trait.x*30.,seat.w*7.)*wild*.7*v;return vec3(cos(a)*r+k.x,.05,sin(a)*r*.85+k.z);}
float powerOf(vec4 seat,vec4 trait,float v){float b=past(life,seat.y);return smoothstep(v*.45,v*.45+.05,b)*exp(-1.5*max(0.,b-.45))*(1.-.7*v)*1.4;}
`,fill:(i,m)=>[[1,i%2?up-.4/cycle:shakes[i%4>1?1:0]-.05,0,i+1],[(i+roll.next())/m,roll.next(),roll.next(),0]]})
  a.puffs({spot:[1,...around],at:[up,up+.01,up+.02],span:2.4,count:32,push:[3.6,2.6,1.7],shade:a.uniforms.deep,lit:a.uniforms.body,dense:.5})
  a.puffs({name:'Dust of the end',spot:[1,...around],at:[down,down+.01],span:1.9,count:20,push:[4.2,.9,1.4],shade:a.uniforms.deep,lit:a.uniforms.body,dense:.5})
  a.sparks([{mode:'burst',spot:1,at:up,count:own.debris*.4,span:1.7},...shakes.map(at=>({mode:'burst',spot:around,at,count:own.debris*.1,span:1.2})),{mode:'burst',at:down,count:own.debris*.4,span:1.5}],{throwOf:[11,.55,13,.3],stretch:3,grain:[.018,.085]})
  return a.tick
}
rockSpikes.accent=true
