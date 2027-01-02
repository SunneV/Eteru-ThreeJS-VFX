import {AdditiveBlending} from 'three'
import {streamed} from './glsl.js'
import {surface} from './parts.js'

// Lightning is a chain of straight kinks. A form gives the smooth way
// `vec3 wayOf(float v)` for v from 0 to 1, the kit breaks it into kinks that
// get finer, turns the ribbon to the eye and paints a thin core in a sheath.
export const kinks=`
float kink(float x,float id){
  float i=floor(x),f=x-i;
  return mix(cellular(vec3(i,id,1.7)),cellular(vec3(i+1.,id,1.7)),f)-.5;
}
vec3 kinked(float v,float id,float size){
  vec3 o=vec3(kink(v*5.,id),kink(v*5.,id+3.1),kink(v*5.,id+5.3));
  o+=.46*vec3(kink(v*13.,id+7.),kink(v*13.,id+9.2),kink(v*13.,id+11.4));
  o+=.2*vec3(kink(v*37.,id+13.),kink(v*37.,id+15.2),kink(v*37.,id+17.4));
  return o*size*min(1.,14.*v)*min(1.,.25+9.*(1.-v));
}
`
// `way` declares its uniforms, wayOf(v) and float girthOf(float v);
// `power` is GLSL for `float powerOf(vec4 seat,vec4 trait,float v)`.
export function bolts(group,{name,copies,uniforms,detail,way,power,jag=.5,kinkOf='seat.w',order=6,rows=[64,40,22]}){
  const shape=kinks+way+`
vec3 boltAt(float v){return wayOf(v)+kinked(v,trait.x*31.,${jag.toFixed(2)}*${kinkOf});}
vec3 surface(vec2 u){
  vec3 p=boltAt(u.y),go=boltAt(min(1.,u.y+.012))-boltAt(max(0.,u.y-.012));
  vec3 side=normalize(cross(go,eyePoint()-p)+vec3(1e-5));
  return p+side*(u.x-.5)*girthOf(u.y);
}
`
  const paint=power+`
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  float p=powerOf(h.seat,h.trait,h.uv.y);
  if(p<=.004)discard;
  // At a thin triangle edge interpolation can overshoot by a few ulps.
  // Keep the bases of both fractional powers nonnegative before bloom.
  float x=min(1.,abs(h.uv.x*2.-1.)),beads=.55+.9*lattice(vec3(h.uv.y*46.,h.trait.x*31.,p*3.));
  float core=smoothstep(.13,.02,x)*beads,sheath=pow(1.-x,3.4)*(.45+.55*beads),halo=pow(1.-x,1.6);
  vec3 col=mix(body,glow,.75)*core*1.5+body*sheath*.62+deep*halo*.24;
  return vec4(col*p,min(1.,(core+sheath+halo*.3)*p));
}
`
  return surface(group,{name,copies,uniforms,detail,columns:4,rows:detail.pick(...rows),shape,paint,transparent:true,blending:AdditiveBlending,order})
}

// The skin of ball lightning: threads of light on a clear ball. `d` is the
// direction from its middle, `id` its own number, `seed` that of the effect
// and `t` the phase of the loop.
export const knotSkin=streamed+`
uniform vec3 deep,body,glow;
vec4 knotSkin(Hit h,vec3 d,float id,float seed,float t){
  // Threads: ridges of two warped fields, one fine, one coarse.
  vec3 w=vec3(lattice(d*2.6+id),lattice(d*2.6+id+7.),lattice(d*2.6+id+13.))-.5;
  float n=streamed(d*2.4+1.5*w+seed,vec3(1.1,0.,.6),t*3.),f=streamed(d*6.+2.*w+id,vec3(0.,2.,0.),t*4.);
  float thread=smoothstep(.055,.0,abs(n-.5)),fine=smoothstep(.05,.0,abs(f-.5))*.6,rim=pow(1.-abs(dot(h.normal,h.view)),2.2);
  float beat=.75+.25*sin(6.2832*(t*5.+n));
  vec3 col=mix(deep,body,.35)*(.1+.55*rim)+mix(body,glow,.7)*(thread*1.05+fine*.4)*beat;
  return vec4(col,clamp(.14+.75*rim+thread+fine*.8,0.,1.)*(h.side>0.?1.:.35));
}
`
