import {accentOf,accentPlan,FIRE} from '../../core/formKit/index.js'

// The original breath, no head and no throat: a wide and long stream. Hot
// tongues run from the mouth to the far end, thick black smoke rolls off it
// and the end washes over the ground.
export const plan=seed=>accentPlan(seed,{count:[4,7],debris:[420,600]})
export default function dragonFire(group,recipe){
  const {roll,...own}=plan(recipe.seed),from=[-5.1,1.42,0],far=5.2,rise=[-.35,.7,.15][own.layout],end=[far,1.42+rise,0],spots=[from,end,[far,.04,0],[far*.55,1.42+rise*.6,0]],beats=Array.from({length:own.count},(_,i)=>(i+roll.range(0,.6))/own.count)
  const a=accentOf(group,recipe,{...own,roll},{spots,style:FIRE,axis:[1,rise/(far-from[0])+.1,0]})
  a.ribbons({name:'Tongues',count:26,wide:.85,rows:[40,24,14],extra:{cone:{value:[.18,1.15*own.path**.5]}},way:`
uniform vec2 cone;
vec3 wayOf(float v){
  float u=fract(life*seat.y+trait.x)*1.35-v*(.2+.16*trait.y),a=trait.w*6.2832+turn*u*2.4,r=mix(cone.x,cone.y,pow(max(0.,u),1.3))*sqrt(trait.z)*size;
  vec3 p=mix(spot(0.,0.),spot(1.,0.),u);
  p+=vec3(0.,cos(a)*r+.5*u*u*trait.z,sin(a)*r)+wander(u*3.*way-life*cycle*.6,seat.w*7.)*wild*.34*u;
  p.y=max(p.y,.06);
  return p;
}
float powerOf(vec4 seat,vec4 trait,float v){float u=fract(life*seat.y+trait.x)*1.35-v*(.2+.16*trait.y);return smoothstep(.0,.08,u)*smoothstep(1.08,.7,u);}
`,fill:i=>[[0,roll.int(6,10),0,i+1],[roll.next(),roll.next(),roll.next(),(i+roll.next())/26]]})
  // The stream of the original twice: at the hand and carried on.
  for(const [x,y,size,k] of [[-1.15,.02,1.2,0],[1.55,.1+rise*.45,1.55,1]])a.layer('flame',{at:[x,y-.2*k,0],span:recipe.duration,size:[size*1.12*1.12,size,size],turned:rise*.07,flameJet:true,classicFlame:true,loop:true,seed:k*31})
  a.lights([{kind:'bead',spot:0,at:0,span:recipe.duration*.9999,radius:1,power:1.2},...beats.flatMap((at,i)=>[{kind:'flash',spot:1,at,span:.6,radius:2.7,power:1.1},{kind:'ring',spot:2,at:at+.02,span:1,radius:3.4},{kind:'glow',spot:2,at,span:1.1,radius:4,power:1.2},...(i%2?[]:[{kind:'wheel',spot:3,at,span:.5,radius:1.7,power:.7}])])])
  a.crown({spot:1,at:beats,span:.75,bells:[[1.1,2.1,.8]]})
  a.puffs({spot:[1,3],at:beats.concat(beats.map(b=>(b+.07)%1)),span:2.2,count:26,push:[1.2,2.8,1.25],dark:true,dense:.62})
  a.sparks([{mode:'burst',spot:0,at:.5,spread:.5,count:own.debris*.45,span:1.1},...beats.map(at=>({mode:'burst',spot:1,at,count:own.debris*.55/own.count,span:1.1}))],{throwOf:[13,.28,4,.2],stretch:8})
  return a.tick
}
