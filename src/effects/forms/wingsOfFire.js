import {streamed} from '../../core/formKit/glsl.js'
import {pinionPlan,pinions,shine} from '../../core/formKit/index.js'

// The great wings: living fire on an arm of embers. Tongues climb off every
// feather and lean into the stroke, sparks fly in its wind.
export const plan=seed=>pinionPlan(seed,{count:[10,14]})
const flame=`
vec3 fireOf(float heat){
  vec3 c=mix(deep*.10,deep*1.1,smoothstep(.05,.32,heat));
  c=mix(c,body*1.15,smoothstep(.30,.60,heat));
  return mix(c,glow*1.7,smoothstep(.62,1.02,heat));
}
`
const skin=streamed+flame+`
vec4 skin(Hit h,Vane f){
  float n=streamed(vec3(f.x*1.5+f.id,f.v*f.tall*2.1,f.id*.3),vec3(0.,2.4,0.),life*5.+h.trait.x),fine=lattice(vec3(f.x*6.+n*5.,f.v*f.tall*7.-n*6.,f.id));
  float left=1.15*f.edge+1.25*(1.-f.v)+1.5*(n-.5)+.5*(fine-.5)-.52;
  if(left<0.)discard;
  float quill=smoothstep(.16*(1.-f.v)+.03,0.,f.ax),rim=smoothstep(.34,.04,left);
  float heat=.16+.26*(f.v-.35)+.22*(cellular(vec3(f.id,3.,8.))-.5)+.34*quill*(1.-.6*f.v)+.62*(n-.5)+.30*rim+.42*f.flush+.10*(f.barb-.5);
  heat*=mix(.45,1.,f.shade);
  return vec4(fireOf(heat),smoothstep(0.,.14,left));
}
`
const trail=streamed+flame.replace('vec3 fireOf','uniform vec3 deep,body,glow;uniform float life;\nvec3 fireOf')+`
vec4 paint(Hit h){float x=1.-abs(h.uv.x*2.-1.),v=h.uv.y,n=streamed(vec3(h.uv.x*2.,v*4.,h.trait.x*30.),vec3(0.,2.6,0.),life*6.+h.trait.x),a=smoothstep(.30,1.,x*(1.05-.7*v)+1.1*(n-.5))*smoothstep(0.,.3,v)*(1.-v);return vec4(fireOf(.22+.55*a+.25*(n-.5))*.8,a);}
`
const kind=({layout,shape})=>({skin,glass:'light',vane:{full:.58,notch:.3,bow:.42,flutter:2},look:{parts:0,ragged:0},limb:{bend:.98,rise:.36,lay:[-1.75,-.02]},
  pairs:()=>[[{lift:.62+.3*shape,size:1.16}],[{lift:.98+.2*shape,size:1.12},{lift:.04,size:.84}],[{lift:1.14+.15*shape,size:1.04,spread:.92},{lift:.46,size:1.02},{lift:-.30,size:.78,spread:.86}]][layout],
  shed:{count:10,long:.6,wide:.2,air:1.6,fall:-.5,drift:1.6},dust:{count:520,size:[.012,.038],air:1.5,rise:1.35,spread:1.3,stretch:2},
  strands:[{count:18,from:0.45,long:[1.3,1.95],wide:[.06,.12],lasts:[.24,.46],off:.2,drift:'vec3(.6*side,.4,-.3)'},{count:130,from:.03,long:[.1,1.6],wide:[.16,.40],lasts:[.22,.48],drift:'vec3(.45*sin(id+life*12.5664),2.3,-.15)',paint:trail}]})
export default function wingsOfFire(group,recipe){
  const form=plan(recipe.seed),w=pinions(group,recipe,form,kind(form))
  shine(group,w,{light:1.3,air:1.2})
  return w.tick
}
