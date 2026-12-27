import {pinionPlan,pinions,shine} from '../../core/formKit/index.js'

// A thunderbird: slate feathers with the charge of a storm in their shafts.
// Lightning climbs along the arms and jumps off the points with every stroke.
export const plan=seed=>pinionPlan(seed,{count:[10,13]})
const skin=`
vec4 skin(Hit h,Vane f){
  float tone=clamp(.04+.72*f.lit+.24*f.soft,0.,1.)*f.shade,shaft=smoothstep(.05*(1.-f.v)+.02,0.,f.ax);
  float flash=pow(cellular(vec3(floor(second*11.),f.id,3.)),9.)*2.2+f.flush*1.3;
  // Fine branches leave the shaft and end at the edge.
  float way=f.v*f.tall*7.-f.ax*2.2+.8*(lattice(vec3(f.x*7.,f.v*f.tall*9.,f.id+floor(second*9.)))-.5),branch=smoothstep(.09,.0,abs(fract(way)-.5))*smoothstep(1.,.2,f.ax)*step(.35,cellular(vec3(floor(way),f.id,sign(f.x))));
  vec3 col=mix(vec3(.010,.014,.035),mix(vec3(.20,.27,.46),body,.18),tone)*(.8+.2*f.barb);
  col+=mix(body,glow,.4)*(shaft*(.75+2.2*flash)*(1.-.4*f.v)+branch*(.06+1.3*flash)+.5*pow(1.-f.edge,3.)*(.35+flash));
  return vec4(col+glow*.5*flash*f.v*f.v*branch,1.);
}
`
const kind=({layout,shape})=>({skin,take:[.05,.58,.80],vane:{point:.7,full:.55,notch:.42,bow:.42},look:{barbs:22,parts:.2,ragged:.05},limb:{bend:.9,rise:.32,lay:[-1.75,.05]},
  pairs:()=>[[{lift:.72+.3*shape,size:1.12}],[{lift:1.0+.15*shape,size:1.08},{lift:.02,size:.78}],[{lift:.42+.2*shape,size:1.18}]][layout],
  arcs:{count:52,wide:.14,out:1.5},shed:{count:7,long:.55},dust:{count:320,size:[.012,.032],rise:-.5,air:.8,spread:2.2,stretch:4}})
export default function stormFan(group,recipe){
  const form=plan(recipe.seed),w=pinions(group,recipe,form,kind(form))
  shine(group,w,{light:.8,air:1.3})
  return w.tick
}
