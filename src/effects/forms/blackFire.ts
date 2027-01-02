import {Vector4} from 'three'
import {blaze,clockOf,detailOf,dice,gainOf,mark,paletteOf,streamed,strikes,SOFT} from '../../core/formKit/index.js'

// Fire that eats light. Its body is black, only the rim burns. It draws in
// every glimmer around it, swells, and throws the light back in one ring.
export function plan(seed){
  const roll=dice(seed)
  return {roll,count:roll.int(1,5),layout:roll.int(0,2),rhythm:roll.int(1,3),direction:roll.sign(),size:roll.range(.88,1.14),path:roll.range(.7,1.3),pattern:roll.range(0,40),debris:roll.int(360,540)}
}
// Places of the flames: a ring, a row, a spiral that starts in the middle.
const stand=({count,layout,direction,pattern},i)=>{
  if(count===1)return [0,0]
  const a=pattern+direction*i*(layout===2?2.2:6.2832/count),r=layout===2?.45+.42*i:1.25
  return layout===1?[(i-(count-1)/2)*1.25,.35*Math.sin(i*2.4+pattern)]:[Math.cos(a)*r,Math.sin(a)*r]
}
const flames=`
uniform vec4 flames[5];
uniform float wound,beats;
// It swells while it draws in, and sinks when it lets go.
float breath(){float b=fract(life*beats);return .82+.42*smoothstep(.0,.72,b)*smoothstep(1.,.86,b);}
vec2 fire(vec3 m){
  float best=-9.,h=0.,b=breath();
  for(int i=0;i<5;i++){
    vec4 f=flames[i];
    if(f.w<=0.)break;
    float up=m.y/(f.z*b);
    // The flames lean to one another and wind around their middle.
    vec2 at=spun(wound*up)*f.xy*(1.-.42*min(1.2,up)),off=m.xz-at;
    float thick=f.w*mix(1.,.16,smoothstep(.1,1.05,up))*(1.+.12*sin(m.y*3.-life*18.85+f.x*3.));
    float x=1.-dot(off,off)/(thick*thick)-.5*max(0.,up-.5);
    if(x>best){best=x;h=up;}
  }
  return vec2(max(best,-2.),h);
}
`
const ground=streamed+`
uniform float life,pattern,beats;
uniform vec3 deep,body,glow;
uniform vec4 flames[5];
vec4 mark(vec2 p,float r,float a){
  float d=9.;
  for(int i=0;i<5;i++)if(flames[i].w>0.)d=min(d,length(p-flames[i].xy)-flames[i].w*.8);
  float n=streamed(vec3(p*1.7,pattern),vec3(-normalize(p+1e-3)*1.6,0.),life*3.),thread=pow(max(0.,1.-abs(2.*n-1.)),5.),b=fract(life*beats);
  float pull=thread*smoothstep(3.6,.4,r)*smoothstep(.1,.8,b),dark=smoothstep(1.7,-.1,d+.6*(n-.5)),rim=exp(-abs(d+.3*(n-.5))*7.);
  return vec4(mix(body,glow,.6)*(pull*.9+rim*1.1),clamp(dark*.9+pull+rim*.6,0.,.95)*smoothstep(4.6,3.4,r));
}
`

export default function blackFire(group,recipe){
  const form=plan(recipe.seed),{roll,count,rhythm,size,direction}=form,detail=detailOf(recipe),clock=clockOf(recipe)
  const big=[1.25,1,.88,.8,.74][count-1],rows=Array.from({length:count},(_,i)=>{const [x,z]=stand(form,i);return [x*size,z*size,(4.3*big*roll.range(.8,1.16))*size,.98*big*roll.range(.85,1.15)*size]})
  const own={flames:{value:Array.from({length:5},(_,i)=>new Vector4(...(rows[i]??[0,0,1,0])))},wound:{value:direction*roll.range(.4,1.9)},beats:{value:rhythm}}
  const uniforms={...paletteOf(recipe),...clock.uniforms,pattern:{value:form.pattern},...own}
  mark(group,{name:'Drained ground',radius:4.7,uniforms,detail,paint:ground})
  blaze(group,{name:'Black flames',centre:[0,2.2,0],radii:[3.1,3,2.6],uniforms,detail,fire:flames,tint:'dark',grain:1.9,climb:3,torn:.8+.2*form.path,strength:6.5,steps:[36,22,12]})
  const feet=rows.map(([x,z])=>[x,.06,z]),a=gainOf(group,recipe,form,{spots:[[0,1.5,0],[0,.05,0],...feet],style:SOFT}),at=Array.from({length:rhythm},(_,i)=>(i+.86)/rhythm)
  a.ribbons({name:'Light that is drawn in',at,span:1.6/rhythm**.5,spread:.05,count:42,wide:.17,coil:[4.4,.55*direction,.35,.1],rows:[44,26,14]})
  strikes(a,at.map(when=>({at:when,radius:4.6,power:.9})),{gather:1.3/rhythm**.5,bells:[[1.5,3.6,.2]],shell:.75})
  a.risers({name:'Violet licks',spot:feet.map((_,i)=>i+2),count:count*2+8,wide:.26,radius:1,height:4.4,twist:.5*form.path,length:.5,narrow:.7,power:1.1})
  a.sparks([{mode:'drift',spot:feet.map((_,i)=>i+2),count:form.debris*.35,span:4},...at.flatMap(when=>[{mode:'gather',at:when,count:form.debris*.35/rhythm,span:1.2,spread:.04},{mode:'burst',at:when,count:form.debris*.3/rhythm,span:1.3}])],{throwOf:[7,.95,3,.12],pullOf:[3.8,.7,.6,0],airOf:[1.1,4.2,1,.7],stretch:6})
  return a.with(clock.tick)
}
