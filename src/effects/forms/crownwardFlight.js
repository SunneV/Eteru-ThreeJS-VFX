import {pinionPlan,pinions,shine} from '../../core/formKit/index.js'

// A gilded eagle that throws both wings high over itself: at the top their
// long feathers stand side by side like the points of a crown.
export const plan=seed=>pinionPlan(seed,{count:[11,15]})
const skin=`
vec4 skin(Hit h,Vane f){
  float shaft=smoothstep(.07*(1.-f.v)+.02,0.,f.ax),tone=clamp(.08+.72*f.lit+.25*f.soft,0.,1.)*f.shade;
  float worn=strata(h.rest*3.+f.id),sheen=pow(max(0.,dot(h.normal,normalize(KEY+h.view))),9.);
  vec3 red=mix(vec3(.05,.008,.006),mix(deep,vec3(.62,.07,.03),.6),tone),gold=mix(deep*.35,mix(body,vec3(.95,.62,.20),.6)*.8,tone*tone);
  // Crimson at the root, gilded from the middle to the point.
  vec3 col=mix(red,gold,smoothstep(.25,.85,f.v+.25*(worn-.5)))*(.82+.18*f.barb);
  col+=mix(body,glow,.7)*(.9*sheen*(.4+.6*f.v)+shaft*(.25+1.4*f.flush)+.55*pow(1.-f.edge,3.)*(.3+f.v));
  return vec4(col+glow*.6*f.flush*f.v*f.v+body*.35*fresnel(h.normal,h.view,3.),1.);
}
`
const kind=({layout,shape})=>({skin,take:[.06,.56,.82],vane:{point:.85,full:.62,notch:.35,bow:-.12,curl:.05},look:{barbs:22,parts:.12,ragged:.02},limb:{bend:.35,rise:.1,sweep:.25,lay:[-1.2,.55],follow:.42},
  flight:{high:1.5},pairs:()=>[[{lift:1.02+.14*shape,size:1.0,slim:1.1}],[{lift:1.1+.12*shape,size:.98},{lift:.48,size:.8}],[{lift:1.14+.1*shape,size:.98},{lift:.66,size:.9},{lift:.1,size:.66}]][layout],
  strands:[{count:9,from:0.45,long:[1.3,1.95],wide:[.06,.12],lasts:[.24,.46],off:.2,drift:'vec3(.3*side,-.5,-.3)'}],shed:{count:8,long:.5},dust:{count:300,size:[.010,.030],rise:.7,air:1.8}})
export default function crownwardFlight(group,recipe){
  const form=plan(recipe.seed),w=pinions(group,recipe,form,kind(form))
  shine(group,w,{light:1})
  return w.tick
}
