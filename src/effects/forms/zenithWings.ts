import {pinionPlan,pinions,shine} from '../../core/formKit/index.js'

// The wings of a seraph at noon: up to three pairs one over the other, honey at
// the root and white hot at the points, with the light of the shoulders in them.
export const plan=seed=>pinionPlan(seed,{count:[9,12]})
const skin=`
vec4 skin(Hit h,Vane f){
  float shaft=smoothstep(.06*(1.-f.v)+.02,0.,f.ax),tone=clamp(.10+.66*f.lit+.3*f.soft,0.,1.)*f.shade,near=exp(-1.6*f.s);
  vec3 honey=mix(deep*.22,body*vec3(1.05,.72,.42),tone*tone),white=mix(deep*1.1,mix(glow,body,.30)*vec3(1.12,.98,.78),tone);
  vec3 col=mix(honey,white,smoothstep(.30,.95,f.v+.12*(1.-f.row*.3)))*(.86+.14*f.barb);
  // Sunlight goes through the thin side of a feather and glows at its edge.
  float thin=pow(1.-f.edge,1.8);
  col+=mix(body,glow,.35)*(thin*(.26+.55*near)+shaft*(.22+1.5*f.flush)*(1.-.4*f.v)+.7*f.flush*f.v*f.v);
  col+=glow*.6*exp(-9.*f.s)*(1.-.5*f.v);
  return vec4(col,1.);
}
`
const kind=({layout,shape})=>({skin,take:[.05,.52,.78],vane:{point:.78,full:.5,notch:.3,bow:.28},look:{barbs:26,parts:.12,ragged:.03},limb:{bend:.7,rise:.22,sweep:.35,lay:[-1.65,.1],follow:.4},
  pairs:()=>[[{lift:1.12+.15*shape,size:1.0,spread:.94},{lift:.46,size:1.02},{lift:-.30,size:.80,spread:.86}],[{lift:1.0+.2*shape,size:1.1},{lift:-.02+.2*shape,size:.92}],[{lift:1.22,size:.84},{lift:.62,size:1.12},{lift:.0,size:.74}]][layout],
  shed:{count:14,long:.5,wide:.15,air:2.6},dust:{count:380,size:[.012,.036],rise:.8,air:1.9}})
export default function zenithWings(group,recipe){
  const form=plan(recipe.seed),w=pinions(group,recipe,form,kind(form))
  shine(group,w,{light:1.2})
  return w.tick
}
