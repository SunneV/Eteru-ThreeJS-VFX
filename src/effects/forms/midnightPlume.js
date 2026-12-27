import {pinionPlan,pinions,shine} from '../../core/formKit/index.js'

// A raven's wings, blacker than the night behind them. A cold gloss of blue
// and violet slides over the vanes, and shadow runs off them like smoke.
export const plan=seed=>pinionPlan(seed,{count:[11,15]})
const skin=`
vec4 skin(Hit h,Vane f){
  float turn1=dot(h.normal,h.view),tone=clamp(.72*f.lit+.2*f.soft,0.,1.)*f.shade,shaft=smoothstep(.05*(1.-f.v)+.018,0.,f.ax);
  // Thin films on the barbs: the hue goes with the angle to the eye.
  vec3 film=.5+.5*cos(6.2832*(vec3(.72,.58,.36)+.95*turn1+.28*f.v+.12*cellular(vec3(f.id,1.,1.))));
  film=mix(film*vec3(.30,.55,1.),mix(body,vec3(.16,.34,1.),.55),.35);
  float bend=f.x*.5,sheen=pow(max(0.,dot(normalize(h.normal+vec3(bend,.25*sin(f.id),0.)),normalize(KEY+h.view))),16.);
  vec3 col=vec3(.0008,.0011,.0030)+vec3(.006,.010,.024)*tone*(.6+.4*f.barb)+film*.85*sheen*(.35+.65*f.barb)*mix(.1,1.,f.shade);
  // Moonlight on the rims keeps a black wing apart from a black sky.
  col+=vec3(.16,.34,.95)*(.20*pow(1.-f.edge,6.)*(.15+f.v)*(.3+f.lit)+.14*fresnel(h.normal,h.view,4.)*f.shade)+mix(body,glow,.3)*(shaft*(.02+1.1*f.flush)*(1.-.5*f.v)+.60*f.flush*pow(1.-f.edge,5.));
  return vec4(col,1.);
}
`
const smoke=`
uniform vec3 deep,body,glow;uniform float second;
vec4 paint(Hit h){float x=1.-abs(h.uv.x*2.-1.),v=h.uv.y,n=strata(vec3(h.uv.x*2.4+h.trait.x*9.,v*3.2-second*.9,h.trait.x*20.)),a=smoothstep(.30,.85,x*.9+1.1*(n-.5)-.15*v)*smoothstep(0.,.12,v)*(1.-v);
  return vec4(mix(vec3(.012,.010,.022),mix(deep,body,.25)*.7,smoothstep(.55,.9,n)),a*.62);}
`
const kind=({layout,shape})=>({skin,vane:{point:.74,full:.5,notch:.48,bow:.46,curl:.12},look:{barbs:28,parts:.24,ragged:.05},limb:{bend:1.0,rise:.36,sweep:.5,lay:[-1.78,-.02]},
  pairs:()=>[[{lift:.66+.3*shape,size:1.14}],[{lift:.98+.15*shape,size:1.08},{lift:.0,size:.8}],[{lift:.36+.2*shape,size:1.2}]][layout],
  strands:[{count:34,from:.05,long:[.6,1.3],wide:[.5,1.0],lasts:[.28,.55],drift:'vec3(.22*sin(id),-.55,-.35)',paint:smoke,blending:1}],shed:{count:13,long:.55,wide:.15,air:2.6},dust:{count:130,size:[.010,.026],rise:-.3}})
export default function midnightPlume(group,recipe){
  const form=plan(recipe.seed),w=pinions(group,recipe,form,kind(form))
  shine(group,w,{light:.45})
  return w.tick
}
