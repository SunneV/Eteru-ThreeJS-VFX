import {Vector4} from 'three'
import {blaze,clockOf,detailOf,dice,gainOf,mark,paletteOf,streamed,strikes,FIRE} from '../../core/formKit/index.js'

// Fire that stands in a line of ground that burns. A flare runs along it from
// hearth to hearth: each one shoots up as a tall tongue, flashes and throws
// its embers over the wall.
export function plan(seed){
  const roll=dice(seed)
  return {roll,layout:roll.int(0,3),count:roll.int(4,8),order:roll.int(0,2),direction:roll.sign(),size:roll.range(.86,1.16),path:roll.range(.7,1.3),pattern:roll.range(0,40),debris:roll.int(420,640)}
}
// The line: straight, bent towards the eye, a wave, two halves with a step.
const line=`
uniform float form,way;
float lineAt(float x){
  if(form<.5)return .12*sin(x*1.7);
  if(form<1.5)return .13*x*x-1.1;
  if(form<2.5)return .85*sin(x*1.15*way);
  return .75*way*smoothstep(-.5,.5,x)-.38*way;
}
`
const lines=[x=>.12*Math.sin(x*1.7),x=>.13*x*x-1.1,(x,way)=>.85*Math.sin(x*1.15*way),(x,way)=>{const t=Math.min(1,Math.max(0,x+.5));return .75*way*t*t*(3-2*t)-.38*way}]
const LONG=3.9
const hearths=`
uniform vec4 hearths[8];
uniform float tall;
// Height of the fire over a place of the line: every hearth stands taller,
// and far taller at its moment.
float highAt(float x){
  float high=1.5;
  for(int i=0;i<8;i++){
    vec4 h=hearths[i];
    if(h.w<=0.)break;
    float b=fract(life-h.y),near=(x-h.x)/h.w;
    high+=exp(-near*near)*(h.z+2.15*smoothstep(0.,.035,b)*exp(-9.*b));
  }
  return high*tall;
}
`
const fire=line+hearths+`
vec2 fire(vec3 m){
  float high=highAt(m.x),h=m.y/high,thick=mix(.6,.16,min(1.,h)),off=abs(m.z-lineAt(m.x))/thick,ends=smoothstep(${LONG.toFixed(1)},${(LONG-.7).toFixed(1)},abs(m.x));
  return vec2((1.-off*off)*.95-.95*(1.-ends)-.62*max(0.,h-.25),h);
}
`
const burnt=streamed+line+`
uniform float life,pattern;
uniform vec3 deep,body,glow;
vec4 mark(vec2 p,float r,float a){
  float n=strata(vec3(p*2.4,pattern)),d=abs(p.y-lineAt(p.x))+1.6*max(0.,abs(p.x)-${(LONG-.4).toFixed(1)}),run=streamed(vec3(p*3.1,pattern),vec3(0.,0.,1.5),life*4.);
  float hot=smoothstep(.42,.05,d+.5*(run-.5)),light=exp(-1.05*d)*(.55+.6*n);
  float soot=smoothstep(1.2,.2,d+.8*(n-.5));
  return vec4(mix(vec3(.012,.01,.01),mix(deep,body,.4)*(.5+n),min(1.,light+hot))+mix(body,glow,.4)*hot,clamp(soot*.75+light*.55,0.,.93)*smoothstep(5.6,4.4,r));
}
`

export default function wallOfFire(group,recipe){
  const form=plan(recipe.seed),{roll,count,layout,order,direction,size}=form,detail=detailOf(recipe),clock=clockOf(recipe)
  const place=i=>((i+.5)/count-.5)*2*(LONG-.55)+roll.range(-.22,.22),xs=Array.from({length:count},(_,i)=>place(i))
  // From one end to the other, from the middle outwards, both ends to the middle.
  const turn=xs.map((_,i)=>{const s=direction>0?i:count-1-i,mid=Math.abs(i-(count-1)/2)/((count-1)/2);return order===0?s/count:(order===1?mid:1-mid)*.8+.1*(i%2)})
  const at=turn.map(t=>(.06+.8*t+roll.range(0,.05))%1)
  const own={form:{value:layout},way:{value:direction},tall:{value:size},hearths:{value:Array.from({length:8},(_,i)=>i<count?new Vector4(xs[i],at[i],roll.range(.5,1.5),roll.range(.42,.75)):new Vector4(0,0,0,0))}}
  const uniforms={...paletteOf(recipe),...clock.uniforms,pattern:{value:form.pattern},...own}
  mark(group,{name:'Burning line',radius:5.6,uniforms,detail,paint:burnt})
  blaze(group,{name:'Wall',centre:[0,2,0],radii:[4.9,2.7,2.3],uniforms,detail,fire,grain:2.5,climb:3,torn:.85+.25*form.path,strength:3.2,steps:[34,20,11]})
  const feet=xs.map(x=>[x,.06,lines[layout](x,direction)]),tops=feet.map(([x,,z])=>[x,1.5,z]),a=gainOf(group,recipe,form,{spots:[...feet,...tops],style:FIRE})
  strikes(a,at.map((when,i)=>({at:when,spot:count+i,ground:i,radius:2.7,power:.75})),{gather:.55,bells:[[.6,2.9,2.4]],span:.8})
  a.risers({spot:feet.map((_,i)=>i),count:count*3,wide:.34,radius:.5,height:4.4,twist:.25,length:.45,wire:.3})
  a.sparks([{mode:'drift',spot:feet.map((_,i)=>i),count:form.debris*.45,span:3},...at.map((when,i)=>({mode:'burst',spot:count+i,at:when,count:form.debris*.55/count,span:1.6}))],{throwOf:[7.5,.6,4.4,.14],airOf:[.9,4.2,1,.8*form.path],stretch:6})
  return a.with(clock.tick)
}
