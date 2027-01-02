import {pinionPlan,pinions,shine} from '../../core/formKit/index.js'

// The long narrow wings of a swift that never lands. Bands of northern light
// stream from the points and write the way of every stroke into the night.
export const plan=seed=>pinionPlan(seed,{count:[11,15]})
const skin=`
vec4 skin(Hit h,Vane f){
  float shaft=smoothstep(.05*(1.-f.v)+.02,0.,f.ax),tone=clamp(.05+.7*f.lit+.28*f.soft,0.,1.)*f.shade;
  vec3 night=mix(vec3(.018,.012,.045),mix(deep*.7,vec3(.07,.05,.26),.6),tone),dawn=mix(deep*.6,mix(body,vec3(.95,.42,.60),.45)*.8,tone);
  // Dusk runs along the wing: night at the shoulder, dawn at the points.
  vec3 col=mix(night,dawn,smoothstep(.38,1.25,f.s*.85+f.v*.5))*(.86+.14*f.barb);
  float thin=pow(1.-f.edge,2.4);
  col+=mix(body,glow,.55*f.s)*(thin*(.40+.7*f.flush)+shaft*(.22+1.3*f.flush)*(1.-.4*f.v));
  return vec4(col+mix(body,glow,.7)*.7*f.flush*f.v*f.v*f.s,1.);
}
`
const aurora=`
uniform vec3 deep,body,glow;uniform float second;
vec4 paint(Hit h){float x=h.uv.x*2.-1.,v=h.uv.y,ray=.45+.55*lattice(vec3(v*26.+h.trait.x*30.,second*1.3,h.trait.x*9.)),a=smoothstep(0.,.35,v)*exp(-2.4*(x+.55)*(x+.55))*smoothstep(1.,.7,abs(x))*ray*pow(1.-v,1.3);
  return vec4(mix(mix(glow,body,smoothstep(.0,.45,v)),mix(deep,vec3(.25,.55,.95),.5),smoothstep(.35,1.,v))*1.25,a*.6);}
`
const kind=({layout,shape})=>({skin,vane:{point:.86,full:.62,notch:.12,bow:.16,curl:.05},look:{barbs:28,parts:.10,ragged:.02},limb:{bend:.98,rise:.42,sweep:.75,lay:[-1.45,-.35],follow:.35,ease:.62,long:3.9},
  rows:[{from:.34,to:1,long:1.45,wide:.23,lift:0,many:1.2},{from:.04,to:.5,long:.86,wide:.27,lift:.03,many:1},{from:.03,to:.99,long:.62,wide:.21,lift:.06,many:1.8},{from:.02,to:.97,long:.36,wide:.16,lift:.09,many:2.2}],
  pairs:()=>[[{lift:.72+.25*shape,size:1.06}],[{lift:.98+.15*shape,size:1.0},{lift:.18,size:.76}],[{lift:.42+.2*shape,size:1.12}]][layout],
  strands:[{count:18,from:.72,long:[1.1,1.5],wide:[.24,.52],lasts:[.55,.95],off:.2,drift:'vec3(1.1*side+.2*sin(id+life*6.2832),-.25+.2*cos(id),-.6)',paint:aurora}],dust:{count:240,size:[.010,.028],rise:.2,air:2.3}})
export default function endlessFlight(group,recipe){
  const form=plan(recipe.seed),w=pinions(group,recipe,form,kind(form))
  shine(group,w,{light:.7})
  return w.tick
}
