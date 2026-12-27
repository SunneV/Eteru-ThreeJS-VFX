import {pinionPlan,pinions,shine} from '../../core/formKit/index.js'

// Burnt wings. Coal black feathers glow where they still burn, and every stroke
// fans the edges red and shakes ash and embers out of them.
export const plan=seed=>pinionPlan(seed,{count:[10,14]})
const skin=`
vec4 skin(Hit h,Vane f){
  float n=strata(vec3(f.x*1.1,f.v*f.tall*1.9,f.id)),fine=lattice(vec3(f.x*4.,f.v*f.tall*8.,f.id));
  // The fire has eaten into the vane from the edge.
  float bite=f.edge+.75*(1.-f.v)+1.1*(n-.5)+.35*(fine-.5)-.30;
  if(bite<0.)discard;
  float glowing=smoothstep(.03,.17,bite)*smoothstep(.50,.17,bite),vein=smoothstep(.035,0.,abs(n-.5+.12*(fine-.5)))*smoothstep(.1,.5,f.v),pulse=.5+.5*sin(6.2832*(life*3.+f.id*.21)+n*9.);
  float heat=glowing*(.58+.35*pulse+.42*f.flush)+vein*(.20+.30*pulse+.55*f.flush)+smoothstep(.08*(1.-f.v)+.01,0.,f.ax)*(.10+.42*f.flush);
  vec3 coal=mix(vec3(.004,.0035,.004),vec3(.050,.040,.036),f.lit*f.lit*(.4+.8*fine))*f.shade*(.75+.25*f.barb);
  vec3 ember=mix(deep*1.2,mix(body*1.3,glow*1.4,smoothstep(.80,1.5,heat)),smoothstep(.12,.7,heat));
  return vec4(coal+ember*min(1.3,heat)+vec3(.07,.06,.06)*pow(max(0.,1.-f.edge),5.)*(1.-glowing)*f.lit,1.);
}
`
const kind=({layout,shape})=>({skin,take:[.05,.5,.70],vane:{full:.58,notch:.3,bow:.4,curl:.13},look:{barbs:20,parts:.3,ragged:.10},limb:{bend:1.05,rise:.36,lay:[-1.78,-.15]},
  pairs:()=>[[{lift:.70+.25*shape,size:1.04}],[{lift:.96+.2*shape,size:1.06},{lift:-.02,size:.8}],[{lift:.34+.2*shape,size:1.18,slim:1.08}]][layout],
  shed:{count:14,long:.5,wide:.16,air:2.2,drift:1.6},dust:{count:520,size:[.009,.030],rise:.55,air:2.1,spread:1.3,stretch:.8}})
export default function ashenStair(group,recipe){
  const form=plan(recipe.seed),w=pinions(group,recipe,form,kind(form))
  shine(group,w,{light:.7})
  return w.tick
}
