import {pinionPlan,pinions,shine} from '../../core/formKit/index.js'

// Feathers of flame on a broad eagle's arm. The heaviest stroke tears burning
// feathers off and throws them; what stays burns down from the tips.
export const plan=seed=>pinionPlan(seed,{count:[10,14]})
export const flame=`
vec3 fireOf(float heat){
  vec3 c=mix(deep*.10,deep*1.1,smoothstep(.05,.32,heat));
  c=mix(c,body*1.15,smoothstep(.30,.60,heat));
  return mix(c,glow*1.7,smoothstep(.62,1.02,heat));
}
`
const skin=flame+`
vec4 skin(Hit h,Vane f){
  float run=second*2.3,n=strata(vec3(f.x*1.5+f.id,f.v*f.tall*2.1-run,f.id*.3)),fine=lattice(vec3(f.x*6.+n*3.,f.v*f.tall*7.-run*2.2,f.id));
  float left=1.15*f.edge+1.25*(1.-f.v)+1.5*(n-.5)+.5*(fine-.5)-.52;
  if(left<0.)discard;
  float quill=smoothstep(.16*(1.-f.v)+.03,0.,f.ax),rim=smoothstep(.34,.04,left);
  float heat=.20+.24*(f.v-.35)+.20*(cellular(vec3(f.id,3.,8.))-.5)+.34*quill*(1.-.6*f.v)+.62*(n-.5)+.30*rim+.42*f.flush+.10*(f.barb-.5);
  heat*=mix(.45,1.,f.shade);
  return vec4(fireOf(heat),smoothstep(0.,.14,left));
}
`
const trail=flame.replace('vec3 fireOf','uniform vec3 deep,body,glow;uniform float second;\nvec3 fireOf')+`
vec4 paint(Hit h){float x=1.-abs(h.uv.x*2.-1.),v=h.uv.y,n=strata(vec3(h.uv.x*2.,v*4.-second*3.,h.trait.x*30.)),a=smoothstep(.30,1.,x*(1.05-.7*v)+1.1*(n-.5))*smoothstep(0.,.3,v)*(1.-v);return vec4(fireOf(.22+.55*a+.25*(n-.5))*.8,a);}
`
const kind=({layout,shape})=>({skin,glass:'light',vane:{full:.6,notch:.4,bow:.5,flutter:2.4},look:{parts:0,ragged:0},limb:{bend:1.05,rise:.34,lay:[-1.75,.0]},
  pairs:()=>[[{lift:.55+.3*shape,size:1.06}],[{lift:.86+.2*shape,size:1.04},{lift:-.05,size:.74,spread:.86}],[{lift:1.08+.2*shape,size:1.08,spread:.92}]][layout],
  shed:{count:18,long:.75,wide:.2,air:1.5,fall:1.4,drift:2.4,sway:.4},dust:{count:420,size:[.012,.036],air:1.3,rise:1.1,spread:1.2,stretch:2.4},
  strands:[{count:14,from:0.5,long:[1.3,1.95],wide:[.06,.12],lasts:[.24,.46],off:.2,drift:'vec3(.5*side,.5,-.3)'},{count:90,from:.05,long:[.3,1.5],wide:[.14,.34],lasts:[.16,.34],drift:'vec3(.5*sin(id),2.4,-.2)',paint:trail}]})
export default function searingPinions(group,recipe){
  const form=plan(recipe.seed),w=pinions(group,recipe,form,kind(form))
  shine(group,w,{light:1,air:1.2})
  return w.tick
}
