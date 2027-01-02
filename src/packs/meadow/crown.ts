import {Vector4} from 'three'
import {surface} from '../../core/formKit/parts.js'
import {bed} from '../../shared/meadow/level.js'
import {blade} from '../../shared/meadow/blade/leaf.js'
import {water} from '../../shared/meadow/blade/dew.js'

export const teeth=11,centre=.605

// The lip carries the incoming impulse independently of the spring under
// it. Both the continuous rim and each bead of spray use this world path.
// Expansion follows the impact plane. The lamella flares out before the
// upper edge tears, so the blade's recoil does not stretch a vertical tube.
export const strike=blade+`
uniform vec4 uImpact;
vec3 rim(float a,float t){
  float lobe=.5+.5*cos(${teeth}.*a-uImpact.z);
  float tooth=lobe*lobe*lobe;
  float flute=sin(a*3.+uPattern);
  float side=cos(a*5.+uPattern*.57);
  float span=t/(1.+3.28*t);
  float speed=4.51+.64*flute+.284*side+tooth*(.69+.34*side);
  float retreat=smoothstep(.096,.239,t+.014*side);
  float rad=.143+span*speed*uImpact.w*(1.-.27*retreat);
  float velocity=.51+.327*flute+.19*side+tooth*(.823+.391*side)*(1.-retreat);
  vec3 p=vec3(${5.17*centre-2.59},uImpact.x+.022,0.);
  p.xz+=rad*unitAt(a)+vec2(.393,.124)*uPath*t;
  p.x*=uDirection;
  p.y+=t*(velocity*uImpact.w+.281*uImpact.y-6.72*t);
  return p;
}
`
const crown=strike+`
vec3 surface(vec2 q){
  float t=clamp(uT-uHit,0.,.433),f=q.y;
  vec3 lip=rim(q.x*turn,t);
  vec2 base=vec2(${5.17*centre-2.59}*uDirection,0.);
  float spread=smoothstep(.001,.116,t);
  float skirt=.31+.23*(1.-spread);
  float flare=f*(1.+(1.-f)*(.52-1.56*f));
  vec2 xz=mix(base,lip.xz,mix(skirt,1.,flare));
  float foot=supportAt(xz)+.018;
  float height=max(.0,lip.y-foot)*(1.-smoothstep(.097,.234,t));
  float y=foot+height*f*f*(1.54-.54*f);
  return vec3(xz.x,y,xz.y);
}
`
const film=water+`
uniform vec4 uImpact;
vec4 paint(Hit h){
  float t=uT-uHit;
  if(t<=0.||t>=.371)discard;
  float top=h.uv.y;
  float lifetime=.217+.046*(uImpact.w-1.);
  float fade=smoothstep(.0,.034,t)*(1.-smoothstep(.086,lifetime,t));
  float angle=h.uv.x*turn;
  float flute=cos(${teeth}.*angle-uImpact.z);
  float lobe=smoothstep(-.77,.932,flute);
  float split=smoothstep(.083,.218,t+.031*sin(angle*5.+uPattern*.57));
  float edge=smoothstep(.852,.986,top);
  float hole=split*smoothstep(.29,.98,top)*(1.-lobe)*.76;
  float scatter=pow(.5+.5*cos(angle*8.+top*5.-19.*t),3.);
  vec4 c=water(h);
  c.rgb*=vec3(.517,.743,.761);
  c.rgb+=vec3(.46,.717,.938)*edge*(.33+.53*lobe+.43*scatter);
  c.rgb+=vec3(.09,.226,.083)*pow(1.-top,3.);
  float opacity=mix(.39,.661,lobe)*smoothstep(.0,.296,top);
  return vec4(c.rgb,min(.95,c.a*opacity+.39*edge)*fade*(1.-hole));
}
`

export function impactTrack({own,hit,power},sample){
  const x=5.17*centre-2.59
  const height=t=>bed-.074*x+.019*x*x+sample(t,{}).stem*(1+.274*x)
  const y=height(hit-.006),velocity=(y-height(hit-.01))/.004
  return new Vector4(y+.006*velocity,velocity,own.pattern,Math.sqrt(power))
}

export function sheet({group,detail,uniforms}){
  return surface(group,{name:'Rain · fluted crown at the midrib',detail,uniforms,
    columns:detail.pick(176,88,44),rows:detail.pick(18,12,8),shape:crown,
    paint:film,closed:true,transparent:true,order:4})
}
