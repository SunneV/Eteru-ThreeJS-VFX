import {accentOf,accentPlan,shoots,shotOf,SOFT} from '../../core/formKit/index.js'

// An accent of the original spear: bone dust is wound into a long shaft, a
// white streak hangs in the air behind it, and it splinters at the hit.
export const plan=seed=>accentPlan(seed,{count:[6,10],debris:[460,640]})
export default function boneSpear(group,recipe){
  const {roll,...own}=plan(recipe.seed),n=own.count,shot=shotOf(recipe),a=accentOf(group,recipe,{...own,roll},{...shot,style:SOFT,axis:[-.8,.3,.5]}),cycle=recipe.duration,many=Array.from({length:10},(_,i)=>a.when(shot.hit*(i+.5)/10))
  const hit=shoots(a,shot,own.debris,{radius:5.2,power:.8,wake:{count:12,wide:.4,length:.5,radius:.45,turns:.9},bells:[[1.5,3.6,.3],[.8,3.4,1.5]],look:{throwOf:[12,.9,9,.22],stretch:7}})
  // The shaft: a bundle of threads, thin at the point, longer than a man.
  a.ribbons({name:'Shaft',count:9,wide:.5,rows:[28,16,10],way:`
vec3 wayOf(float v){float c=clamp(phaseOf(life)+.05-v*.16,0.,HIT);vec3 p=flightAt(c);float t=trait.x*6.2832+v*7.*turn;return p+vec3(0.,cos(t),sin(t))*.13*smoothstep(0.,.3,v)*(1.-.4*v);}
float powerOf(vec4 seat,vec4 trait,float v){float c=phaseOf(life);return smoothstep(-.01,.03,c)*smoothstep(HIT+.03,HIT,c)*.6;}
`,fill:(i,m)=>[[3,0,0,i+1],[i/m,roll.next(),roll.next(),0]]})
  // Splinters of bone: long needles that fly on, open and fall.
  a.ribbons({name:'Splinters',count:n*4,wide:.3,rows:[6,5,4],extra:{hit:{value:hit}},way:`
uniform float hit;
vec3 placeAt(vec4 seat,vec4 trait,float s){vec3 x,z;square(axis,x,z);float a=trait.x*6.2832,o=.2+1.1*trait.y;vec3 d=normalize((x*cos(a)+z*sin(a))*sin(o*1.3)-axis*(.75-.9*trait.z)*cos(o));vec3 p=spot(1.,life)+d*(6.5+5.*trait.z)*(1.-exp(-2.2*s))/2.2-vec3(0.,3.6*s*s,0.);return vec3(p.x,max(p.y,.06),p.z);}
vec3 wayOf(float v){float s=max(0.,past(life,hit));return placeAt(seat,trait,max(0.,s-.075*v*(.6+trait.w)));}
float powerOf(vec4 seat,vec4 trait,float v){float s=past(life,hit);return s<0.||s>1.4?0.:1.5*smoothstep(1.4,.7,s);}
`,fill:(i,m)=>[[1,0,0,i+1],[(i+roll.next())/m,roll.next(),roll.next(),roll.next()]]})
  a.puffs({name:'Bone dust',spot:[...many.map(()=>3),1,1,1,1],at:[...many,hit,hit+.01,hit+.02,hit+.04],span:1.8,count:42,push:[1,.5,1],shade:a.uniforms.deep,lit:a.uniforms.body,dense:.34})
  return a.tick
}
boneSpear.accent=true
