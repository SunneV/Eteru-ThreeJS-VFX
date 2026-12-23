import {Vector3} from 'three'
import {volume} from './parts.js'

// Noise whose y repeats after `per` cells. Matter that climbs whole periods
// in a loop closes it with one look-up, where `streamed` needs two.
export const looped=`
float ringed(vec3 p,float per){
  vec3 i=floor(p),f=p-i;
  f=f*f*(3.-2.*f);
  float a=mod(i.y,per),b=mod(i.y+1.,per);
  return mix(
    mix(mix(cellular(vec3(i.x,a,i.z)),cellular(vec3(i.x+1.,a,i.z)),f.x),mix(cellular(vec3(i.x,b,i.z)),cellular(vec3(i.x+1.,b,i.z)),f.x),f.y),
    mix(mix(cellular(vec3(i.x,a,i.z+1.)),cellular(vec3(i.x+1.,a,i.z+1.)),f.x),mix(cellular(vec3(i.x,b,i.z+1.)),cellular(vec3(i.x+1.,b,i.z+1.)),f.x),f.y),f.z);
}
float rising(vec3 p,float per){
  float n=.58*ringed(p,per)+.28*ringed(p*2.+vec3(5.2,0.,1.3),per*2.);
#if OCTAVES>1
  n+=.14*ringed(p*4.+vec3(2.7,0.,8.1),per*4.);
#else
  n+=.07;
#endif
  return n;
}
`
// How the fire of a matter looks: d is how dense it is here, h how high in the
// flame, 0 at its foot. Common fire is pale inside, a dark one is black there
// and burns only along its rim.
const tints={
  bright:`
vec3 fireTint(float d,float h,float veil){
  float heat=clamp(.95*d*d+.12-.42*h,0.,1.15);
  vec3 col=mix(deep*.45,mix(deep,body,.72),smoothstep(.02,.34,heat));
  col=mix(col,mix(body,glow,.14)*1.25,smoothstep(.26,.68,heat));
  return mix(col,glow*1.55,smoothstep(.8,1.1,heat));
}
`,
  dark:`
vec3 fireTint(float d,float h,float veil){
  float rim=smoothstep(.55,.04,d);
  return mix(vec3(.002,.0015,.005),mix(body,glow,.45)*1.7*(1.-.3*h),rim*rim);
}
`
}
// Fire in an ellipsoid around `centre`. The form gives
//   vec2 fire(vec3 m): m in metres. x: how far inside the flame, 1 in its
//   heart and below 0 outside. y: 0 at the foot, 1 where it ends.
// `grain` is the size of its tongues, `climb` how many periods it rises in a
// loop, `torn` how much the air tears it. `drawn` is the body of `vec3
// drawn(vec3 m)`: where its noise is looked up, for fire that turns.
export function blaze(group,{name='Fire',centre=[0,1.6,0],radii=[1.6,1.9,1.6],uniforms,detail,fire,drawn='return m;',tint='bright',grain=1.5,climb=3,torn=1,strength=3.4,steps=[30,18,10],order=4}){
  return volume(group,{name,centre,radii,detail,strength,steps,order,sunk:true,
    uniforms:{...uniforms,blazeAt:{value:new Vector3(...centre)},blazeOf:{value:new Vector3(...radii)},blazeLook:{value:new Vector3(grain,climb,torn)}},
    density:looped+`
uniform float life,pattern;
uniform vec3 blazeAt,blazeOf,blazeLook;
`+fire+`
vec3 drawn(vec3 m){`+drawn+`}
float flameHigh;
float density(vec3 p){
  vec3 m=p*blazeOf+blazeAt;
  if(m.y<0.)return 0.;
  vec2 f=fire(m);
  flameHigh=f.y;
  if(f.x<-1.1*blazeLook.z)return 0.;
  m=drawn(m);
  vec3 q=vec3(m.x*blazeLook.x+pattern,m.y*blazeLook.x*.42-life*4.*blazeLook.y,m.z*blazeLook.x);
  // The air bends a flame before it tears it.
  q.xz+=1.1*(ringed(vec3(m.x*.7,m.y*.8-life*4.,m.z*.7+pattern),4.)-.5)*f.y;
  float n=rising(q,4.);
  float d=f.x+blazeLook.z*(n-.5)*(2.3+1.7*min(1.3,f.y))-.4*f.y*f.y;
  return smoothstep(.06,.95,d)*smoothstep(0.,.08,1.-dot(p,p));
}
`,
    tint:`uniform vec3 deep,body,glow;`+tints[tint]+`
vec3 tint(vec3 p,float d,float veil){return fireTint(d,flameHigh,veil);}
`})
}
