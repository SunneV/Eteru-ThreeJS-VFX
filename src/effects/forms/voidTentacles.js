import {accentOf,accentPlan,onRing,strikes,SOFT} from '../../core/formKit/index.js'

// An accent of the original portal: arms of violet light whip out of the
// black, sway, coil, and at every beat they all snap shut over the middle.
export const plan=seed=>accentPlan(seed,{count:[6,9],debris:[460,640]})
export default function voidTentacles(group,recipe){
  const {roll,...own}=plan(recipe.seed),n=own.count,cycle=recipe.duration,beats=[.3,.8],a=accentOf(group,recipe,{...own,roll},{spots:[[0,1.3,0],[0,.05,0],...Array.from({length:n},(_,i)=>onRing(own.pattern+i/n*6.283,1.35,.05))],style:SOFT}),around=Array.from({length:n},(_,i)=>i+2)
  // An arm is a bundle of threads, thick at the root. grip closes them.
  a.ribbons({name:'Arms',count:n*7,wide:.7,rows:[48,28,16],extra:{beats:{value:beats}},way:`
uniform float beats[2];
float gripOf(){float p=0.;for(int i=0;i<2;i++){float b=ahead(life,beats[i]),s=past(life,beats[i]);p=max(p,max(smoothstep(.22,0.,b),smoothstep(1.1,.15,s)));}return p;}
vec3 wayOf(float v){
  float k=seat.x,g=gripOf(),a=pattern+k/${n}.*6.2832,q=life*6.2832,tall=(4.6+1.6*seat.z)*size,side=seat.y>1.5?1.:-1.;
  // Walked in ten steps: it leans out, sways like a whip and rolls up at its
  // tip. The grip bends all of them over the middle.
  vec2 at=vec2(0.);
  float step1=v*.1;
  for(int i=0;i<10;i++){
    float w=(float(i)+.5)*step1;
    float bend=mix(.2+1.7*sin(q*seat.y+k*2.1-w*4.6)*w+side*6.5*pow(w,5.),-.25-2.1*w*w,g);
    at+=vec2(sin(bend),cos(bend))*step1*tall;
  }
  float t=trait.x*6.2832+v*5.*turn,r=(.19*pow(1.-v,1.1)+.01)*size,round1=a+.3*sin(q*seat.y+k*3.+v*3.)*v*wild*turn,far=1.45+at.x+cos(t)*r;
  return vec3(cos(round1)*far,max(.05,at.y+.05),sin(round1)*far*.8)+vec3(-sin(round1),0.,cos(round1))*sin(t)*r;
}
float powerOf(vec4 seat,vec4 trait,float v){return (.62+.8*gripOf())*(1.+.15*v)*(.95+.25*sin(v*9.-life*6.2832*6.+seat.x));}
`,fill:i=>[[i%n,1+(i%n)%2,((i%n)*.618)%1,i+1],[(Math.floor(i/n)+.5)/7,roll.next(),roll.next(),0]]})
  strikes(a,beats.map(at=>({at,radius:6,power:1.15})),{gather:.9,bells:[[1.45,3.6,.35],[.35,3.6,2.4]],span:.9,shell:.58})
  a.risers({name:'Breath of the void',spot:[1,...around],count:22,wide:.4,radius:.8,height:3.2,twist:.6,length:.5,speed:[.5,.9],power:.55})
  a.puffs({name:'Black smoke',spot:[1,...around],at:Array.from({length:10},(_,i)=>i/10),span:2.4,count:26,push:[1.4,.5,1.1],dark:true,dense:.5})
  a.sparks([...beats.flatMap(at=>[{mode:'gather',at,count:own.debris*.12,span:.9},{mode:'burst',at,count:own.debris*.28,span:1.5}]),{mode:'drift',spot:1,count:own.debris*.2,span:3}],{throwOf:[9.5,.95,5,.18],pullOf:[3.4,.8,.8,0],airOf:[2,3.2,1,.4],stretch:7,grain:[.014,.05]})
  return a.tick
}
voidTentacles.accent=true
