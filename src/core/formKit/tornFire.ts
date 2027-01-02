import {gritTile,grit} from '../matter/grit.js'
import {heat} from '../matter/fire.js'
import {copiesOf,surface} from './parts.js'

// Flames that are torn off something that moves. A tongue hangs with its foot
// (v 0) on what burns and is left behind with its end (v 1). It is white and
// whole at the foot, breaks into rags on its way, turns red and ends as soot
// that hides what stands behind it. The form gives GLSL
//   vec3 wayOf(float v)      the middle of a tongue
//   float girthOf(float v)   half its width in metres
// and in `power`, which declares `uniform float life,pattern;`
//   float powerOf(vec4 seat,vec4 trait,float v)   how much of it is there; it
//                            may set `warm`, what this one is hotter by
// Seat x to z and the whole trait are free, seat w is its number. A tongue that
// comes too close to the lens fades instead of filling the picture.
// long: how many times longer than wide, run: how fast the fire goes along it
// in the length of a loop, torn: how deep it breaks, soot: how black its end is.
const paint=grit+heat+`

uniform vec4 tearLook;
vec4 paint(Hit h){
  float x=h.uv.x*2.-1.,v=h.uv.y,there=powerOf(h.seat,h.trait,v)*smoothstep(1.2,4.2,distance(cameraPosition,h.pos));
  if(there<=.004)discard;
  vec3 p=vec3(x*1.25,v*tearLook.x-life*tearLook.y,h.seat.w*5.37+pattern);
  vec4 a=grit(p),b=grit(p*vec3(2.1,1.7,1.)+(a.yzw-.5)*1.5+7.),c=grit(p*vec3(5.2,3.4,1.)+(b.yzw-.5)*1.7+13.);
  // The air bends the whole tongue first, further out more, then frays it.
  float lean=x+(a.x-.5)*tearLook.z*(.35+1.5*v),torn=1.05*(b.x-.5)+.6*(c.x-.5)+.6*(a.y-.5);
  float left=(1.-abs(lean))*(1.15-.35*v)-.16+torn*tearLook.z*(.75+.85*v)-1.0*pow(v,1.35)-.75*(1.-there)-.8*smoothstep(.16,0.,v+.25*(b.z-.5))-1.1*max(smoothstep(.7,1.,abs(x)),smoothstep(.8,1.,v));
  if(left<=0.)discard;
  float vein=1.-abs(2.*b.y-1.),fold=smoothstep(.36,.62,.6*a.z+.4*b.z+.22*v);
  float h1=.17+.66*left+.30*(1.-v)*(1.-v)+.62*(vein-.5)+.34*(c.y-.5)-.52*fold*tearLook.w-.24*v+warm;
  vec3 col=heated(h1);
  float black=smoothstep(.42,.12,h1)*tearLook.w,cover=smoothstep(0.,.16+.1*v+(.3+.7*tearLook.w*tearLook.w)*black,left)*smoothstep(0.,.05,v)*smoothstep(0.,.25,there);
  // Fire only adds its light, soot stands in front of what is behind it.
  return vec4(col*cover,cover*mix(.42,.86,black));
}
`
export function tornFire(group,{name='Torn flames',way,power,rows,uniforms,detail,long=2.4,run=40,torn=1,soot=.8,order=5,columns=[4,3,2],steps=[30,18,10]}){
  return surface(group,{name,detail,order,transparent:true,premultiplied:true,columns:detail.pick(...columns),rows:detail.pick(...steps),copies:copiesOf(rows.length,i=>rows[i]),
    uniforms:{...uniforms,uGrit:{value:gritTile()},tearLook:{value:[long,run,torn,soot]}},flat:true,
    shape:way+`
vec3 surface(vec2 u){
  vec3 p=wayOf(u.y),go=wayOf(min(1.,u.y+.02))-wayOf(max(0.,u.y-.02)),toEye=normalize(eyePoint()-p);
  vec3 side=cross(normalize(go+1e-5),toEye);
  // One that points at the eye still shows its width.
  float flat1=length(side);
  side=normalize(side+cross(vec3(0.,1.,0.),toEye)*max(0.,.3-flat1)+1e-5);
  return p+side*(u.x-.5)*2.*girthOf(u.y);
}
`,paint:'float warm=0.;\n'+power+paint})
}
