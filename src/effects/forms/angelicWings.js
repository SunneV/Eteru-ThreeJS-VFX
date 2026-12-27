import {pinionPlan,pinions,shine} from '../../core/formKit/index.js'

// White wings with the sun behind them. Down lies on the shoulders, long
// feathers stand in rows under it, and light comes through where they are thin.
// A slow heavy beat drives that light out to the tips.
export const plan=seed=>pinionPlan(seed,{count:[10,13]})
const stands=[
  ({shape})=>[{lift:.62+.25*shape}],
  ({shape})=>[{lift:1.08+.2*shape,spread:.94,size:1.04},{lift:.12+.15*shape,spread:.8,size:.78,beat:.8}],
  ({shape})=>[{lift:1.16+.2*shape,spread:.86,size:.95},{lift:.42,spread:1,size:.92,beat:.9},{lift:-.36+.15*shape,spread:.78,size:.7,beat:.7}]
]
const skin=`
vec4 skin(Hit h,Vane f){
  float shaft=smoothstep(.06*(1.-f.v)+.02,.0,f.ax),down=smoothstep(.5,.0,f.v)*step(.5,f.row);
  vec3 dim=mix(vec3(.09,.08,.12),deep*.42,.7),full=mix(vec3(.86,.79,.68),glow*.9,.35);
  float tone=clamp(.02+.70*f.lit+.32*f.soft,0.,1.)*f.shade;
  vec3 col=mix(dim,full,tone)*(.88+.12*f.barb*(1.-down))*(.82+.28*cellular(vec3(f.id,2.,3.)));
  col*=mix(1.,.76+.44*strata(h.rest*7.+f.id),down);
  // The sun behind them: gold where a feather is thin, most of it near the back.
  float thin=pow(1.-f.edge,2.),near=exp(-1.9*f.s);
  col+=mix(deep,body,.5)*(.07+.85*thin)*(.35+1.1*near)*(.3+.7*f.v)*(.45+.55*f.shade);
  col+=mix(body,glow,.35)*(shaft*(.16+1.4*f.flush)*(1.-.45*f.v)+f.flush*(.12+.65*thin)*(.4+.6*f.barb));
  col+=mix(body,glow,.5)*.75*exp(-7.*f.s)*(1.-.6*f.v);
  return vec4(col+mix(deep,body,.5)*.4*fresnel(h.normal,h.view,3.),1.);
}
`
export default function angelicWings(group,recipe){
  const w=pinions(group,recipe,plan(recipe.seed),{pairs:stands[plan(recipe.seed).layout],skin,shed:{count:10,long:.5,wide:.15},dust:{count:260,size:[.012,.034]},vane:{full:.5,curl:.12},look:{barbs:24}})
  shine(group,w,{light:.8})
  return w.tick
}
