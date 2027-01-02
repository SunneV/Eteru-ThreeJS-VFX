import {accentOf,accentPlan,SOFT} from '../../core/formKit/index.js'

// An accent of the original hole: a disc of light falls into it on a spiral,
// jets shoot out of its poles, and from time to time it swallows too much
// and flares.
export const plan=seed=>accentPlan(seed,{count:[2,4],debris:[460,640]})
const Y=2.02
export default function tinyBlackHole(group,recipe){
  const {roll,...own}=plan(recipe.seed),n=own.count,cycle=recipe.duration,lean=[.35,-.5,.15][own.layout]*own.direction,flares=Array.from({length:n},(_,i)=>(i+.4)/n),a=accentOf(group,recipe,{...own,roll},{spots:[[0,Y,0],[0,.05,0]],style:SOFT,axis:[Math.sin(-lean),Math.cos(lean),.34]})
  a.ribbons({name:'Falling light',count:54,wide:.5,rows:[64,38,20],way:`
vec3 onDisc(float a,float r){vec3 x,z;square(axis,x,z);return vec3(0.,${Y},0.)+(x*cos(a)+z*sin(a))*r;}
vec3 wayOf(float v){float u=fract(life*seat.y+trait.x)*1.3-v*.3,w=clamp(u,0.,1.),r=mix(4.2+.8*trait.z,1.12,pow(w,.6))*size,a=trait.y*6.2832+turn*(6.6/(1.12-w*.62)+life*6.2832);return onDisc(a,r)+axis*(trait.w-.5)*.2*r;}
float powerOf(vec4 seat,vec4 trait,float v){float u=fract(life*seat.y+trait.x)*1.3-v*.3;return smoothstep(0.,.3,u)*smoothstep(1.02,.93,u)*(.75+1.1*u*u);}
`,fill:i=>[[0,roll.int(2,4),0,i+1],[roll.next(),roll.next(),roll.next(),roll.next()]]})
  // The jets: thin threads along the axis, stronger while it flares.
  a.ribbons({name:'Jets',count:16,wide:.3,rows:[26,16,10],extra:{flares:{value:Array.from({length:4},(_,i)=>flares[Math.min(i,n-1)])}},way:`
uniform float flares[4];
vec3 wayOf(float v){vec3 x,z;square(axis,x,z);float s=trait.x>.5?1.:-1.,a=trait.y*6.2832+turn*(v*5.+life*6.2832*2.),r=(.12+.42*v*v)*trait.z;vec3 p=vec3(0.,${Y},0.)+axis*s*(.75+(s>0.?3.:1.15)*v)+(x*cos(a)+z*sin(a))*r;return p;}
float powerOf(vec4 seat,vec4 trait,float v){float p=.3;for(int i=0;i<4;i++){float b=past(life,flares[i]);p=max(p,smoothstep(0.,.08,b-v*.25)*exp(-1.4*max(0.,b-.2)));}return p*(1.-v)*2.4;}
`,fill:(i,m)=>[[0,0,0,i+1],[(i*2+.5)/m%1+(i*2>=m?.5/m:0),roll.next(),roll.next(),0]]})
  a.lights(flares.flatMap(at=>[{kind:'gather',spot:0,at,span:1,radius:3.4,power:1.3},{kind:'wheel',spot:0,at,span:.9,radius:4.8,power:.8},{kind:'ring',spot:1,at,span:1.1,radius:4.8},{kind:'ring',spot:1,at:at+.18/cycle,span:1.1,radius:3.4,power:.8},{kind:'glow',spot:1,at,span:2,radius:4.4,power:1.3}]))
  a.dome({at:flares,span:.9,radius:3.6,whole:true,tall:1})
  a.sparks([...flares.flatMap(at=>[{mode:'gather',at,count:own.debris*.3/n,span:1.2},{mode:'burst',at,count:own.debris*.35/n,span:1.4}]),{mode:'drift',spot:1,count:own.debris*.35,span:4}],{throwOf:[9,1,1.5,.14],pullOf:[4.2,.7,2.2,0],airOf:[3,3.6,.6,.5],stretch:8,grain:[.013,.045]})
  return a.tick
}
tinyBlackHole.accent=true
