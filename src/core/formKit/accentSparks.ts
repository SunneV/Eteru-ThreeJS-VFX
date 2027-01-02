import {copiesOf,motes} from './parts.js'
import {Vector4} from 'three'

// Loose matter in one draw. A group is {mode,spot,at,count,span}:
//   burst   thrown out of a spot at a moment, falls and bounces
//   gather  drawn into a spot, arrives at the moment
//   shed    left behind by a moving spot between at[0] and at[1]
//   drift   rises or sinks in the air around a spot all the time
//   rise    embers that leave a spot after its moment, one by one
const modes={burst:0,gather:1,shed:2,drift:3,rise:4}

const mote=`
uniform vec4 throwOf,pullOf,shedOf,airOf;
uniform vec2 grain;
vec3 ballAt(float a,float h){return vec3(vec2(cos(a),sin(a))*sqrt(max(0.,1.-h*h)),h).xzy;}
vec4 mote(float t){
  float k=seat.y,id=trait.z,g=mix(grain.x,grain.y,pow(fract(id*13.7),3.));
  vec4 none=vec4(0.);
  if(k<.5){
    float s=past(t,seat.z),b=s/trait.w;
    if(b<0.||b>1.)return none;
    vec3 all=ballAt(seat.w,trait.x*2.-1.),x,z;square(axis,x,z);
    vec3 cone=normalize(axis+(x*cos(seat.w)+z*sin(seat.w))*throwOf.y*1.6*sqrt(trait.x));
    vec3 d=throwOf.y>.98?all:cone,c=spot(seat.x,seat.z);
    vec3 p=c+(d*throwOf.x*(.2+trait.y*trait.y)*(1.-exp(-2.4*s))/2.4+wander(s*.8+id,id*31.)*wild*.16*s)*size;
    p.y-=.5*throwOf.z*s*s;
    if(p.y<.03)p.y=.03+throwOf.w*abs(sin(s*9.+id*7.))*(1.-b);
    return vec4(p,g*(1.-b*b)*smoothstep(0.,.03,b));
  }
  if(k<1.5){
    float a=ahead(t,seat.z)/trait.w;
    if(a<0.||a>1.)return none;
    float r=pullOf.x*pow(a,.62)*(.45+.55*trait.x),turned=seat.w+turn*pullOf.y*6.2832*(1.-a)*(1.-a)*(.5+trait.y);
    vec3 p=spot(seat.x,t)+(vec3(cos(turned)*r,(trait.y*2.-1.)*pullOf.z*r+pullOf.w*r,sin(turned)*r)+wander(a*.7+id,id*17.)*wild*.22*a)*size;
    p.y=max(p.y,.04);
    return vec4(p,g*smoothstep(1.,.8,a)*smoothstep(0.,.05,a)*(1.5-.8*a));
  }
  if(k<2.5){
    float s=past(t,seat.z),b=s/trait.w;
    if(b<0.||b>1.)return none;
    vec3 c=spot(seat.x,seat.z),go=(c-spot(seat.x,seat.z-.008))/(.008*cycle),d=ballAt(seat.w,trait.x*2.-1.);
    vec3 p=c+(d*shedOf.x*(.3+trait.y)+go*shedOf.y*trait.y)*(1.-exp(-2.6*s))/2.6*size+wander(s*.6+id,id*23.)*wild*shedOf.w*b;
    p.y=max(.03,p.y-.5*shedOf.z*s*s);
    return vec4(p,g*(1.-b)*smoothstep(0.,.04,b));
  }
  float b=fract(t*trait.w+seat.z),r=airOf.x*sqrt(trait.x)*size;
  if(k>3.5){b=(past(t,seat.z)/trait.w-.5*trait.y)*2.;if(b<0.||b>1.)return none;}
  vec3 p=spot(seat.x,t)+vec3(cos(seat.w)*r,airOf.y*(airOf.z<0.?1.-b:b)*(.5+.5*trait.y),sin(seat.w)*r);
  p+=wander(b*.8*way+id,id*37.)*wild*airOf.w*(.3+b)*size;
  return vec4(max(p,vec3(-99.,.03,-99.)),g*(k>3.5?smoothstep(0.,.08,b)*(1.-b):sin(3.1416*min(1.,b*1.02))));
}
`
const speck=`
uniform float style;
uniform vec3 deep,body,glow;
vec4 speck(vec2 f,float speed){
  float r=length(f);
  if(r>1.)discard;
  float core=pow(1.-r,1.7),cool=fract(vTrait.z*7.);
  if(style>.5&&style<1.5){
    // A flake catches the light: a small cross with a soft middle.
    float cross1=max(exp(-15.*abs(f.x))*(1.-abs(f.y)),exp(-15.*abs(f.y))*(1.-abs(f.x)));
    float light=cross1*.9+core*core;
    return vec4(mix(body,glow,.35+.65*light)*(.7+1.2*light),min(1.,light));
  }
  if(style>2.5)return vec4(mix(body,glow,core*(.4+.6*cool))*(.6+.9*core),core*.85);
  return vec4(mix(mix(deep,body,.35+.65*cool),glow,core*(style>1.?1.:.85))*(1.+2.1*core),min(1.,core*1.35));
}
`
// look: {grain:[small,large],stretch,throwOf:[speed,spread,fall,bounce],
// pullOf:[radius,turns,height,lift],shedOf:[speed,carried,fall,sway],airOf:[radius,height,up,sway]}
export function sparks({group,uniforms,detail,at,roll},list,{name='Sparks',grain=[.013,.04],stretch=5,
  throwOf=[7,1,3,.12],pullOf=[3,.4,.6,0],shedOf=[.6,.2,1.4,.2],airOf=[2,2.4,1,.3],blending,order}:{
  name?:string,grain?:number[],stretch?:number,throwOf?:number[],pullOf?:number[],
  shedOf?:number[],airOf?:number[],blending?:import('three').Blending,order?:number
}={}){
  const counts=list.map(g=>detail.copies(g.count,8)),total=counts.reduce((a,b)=>a+b,0)
  const own=[];list.forEach((g,i)=>{for(let k=0;k<counts[i];k++)own.push(g)})
  const four=v=>({value:new Vector4(...v)})
  return motes(group,{name,detail,stretch,...(blending?{blending}:{}),...(order?{order}:{}),
    uniforms:{...uniforms,throwOf:four(throwOf),pullOf:four(pullOf),shedOf:four(shedOf),airOf:four(airOf),grain:{value:grain}},
    copies:copiesOf(total,i=>{
      const {mode,spot=0,at:when=0,span=.8,spread=0}=own[i],m=modes[mode]
      const moment=Array.isArray(when)?roll.range(when[0],when[1]):m===3?roll.next():when+roll.range(-spread,spread)
      return [[Array.isArray(spot)?roll.pick(spot):spot,m,moment,roll.range(0,6.283)],
        [roll.next(),roll.next(),roll.next(),m===3?roll.int(1,Math.max(1,Math.round(span))):span*roll.range(.45,1)]]
    }),mote:at+mote,speck})
}
