import {accentOf,accentPlan,strikes,SOFT} from '../../core/formKit/index.js'

// An accent of the original bubble: water climbs out of a pool into it, coils
// around whoever is inside, and with every pulse the ball closes tighter and
// throws a ring of drops.
export const plan=seed=>accentPlan(seed,{count:[3,5],debris:[420,600]})
const Y=2.34
export default function waterPrison(group,recipe){
  const {roll,...own}=plan(recipe.seed),n=own.count,cycle=recipe.duration,beats=[.1,.6],a=accentOf(group,recipe,{...own,roll},{spots:[[0,Y,0],[0,.05,0]],style:SOFT})
  strikes(a,beats.map(at=>({at,radius:4.6})),{gather:.6,bells:[[1.4,2.8,.4]],span:.8,extra:beats.flatMap(at=>[0,.12].map(d=>({kind:'ring',spot:1,at:at+d,span:1.1,radius:3.2,power:.8})))})
  a.dome({at:beats,span:.8,radius:2.7,whole:true,tall:1})
  a.orbits({name:'Coils of water',count:16,wide:.62,wire:.12,radius:1.65,height:.2,tilt:[.5,1.3,.9][own.layout],length:.4,speed:[.35,.7],power:1.1})
  // Streams that rise from the pool, bend in and close around the ball.
  a.ribbons({name:'Climbing water',count:n*7,wide:.6,wire:.12,rows:[44,26,14],way:`
vec3 wayOf(float v){float u=fract(life*seat.y+trait.x)*1.35-v*.35,k=seat.x+turn*u*seat.z*6.2832,w=clamp(u,0.,1.),r=mix(2.3+.5*trait.y,1.5,smoothstep(0.,.5,w))*sqrt(max(.03,1.-pow(max(0.,w-.45)/.6,2.)));return vec3(cos(k)*r,.06+4.*w*w*(1.6-.6*w)*.95,sin(k)*r)+wander(u*3.+trait.z*9.,seat.w*7.)*wild*.12;}
float powerOf(vec4 seat,vec4 trait,float v){float u=fract(life*seat.y+trait.x)*1.35-v*.35;return smoothstep(0.,.12,u)*smoothstep(1.,.8,u);}
`,fill:i=>[[own.pattern+(i%n)/n*6.283,Math.max(1,Math.round(cycle*roll.range(.35,.7))),.55+.25*(i%3),i+1],[roll.next(),roll.next(),roll.next(),0]]})
  a.puffs({spot:1,at:beats,span:1.8,count:12,push:[2.4,.5,.9],shade:a.uniforms.body,lit:a.uniforms.glow,dense:.28})
  a.sparks([...beats.map(at=>({mode:'burst',at,count:own.debris*.33,span:1.1})),{mode:'drift',spot:1,count:own.debris*.34,span:3}],{throwOf:[7,1,8,.18],airOf:[1.7,3.8,.6,.3],stretch:2.4,grain:[.02,.075]})
  return a.tick
}
waterPrison.accent=true
