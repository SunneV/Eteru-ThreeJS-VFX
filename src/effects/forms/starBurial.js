import {pinionPlan,pinions,shine} from '../../core/formKit/index.js'

// The night sky in the shape of wings: every feather is a window on the same
// field of stars. Stars come loose at the tips and fall.
export const plan=seed=>pinionPlan(seed,{count:[9,13]})
const skin=`
vec4 skin(Hit h,Vane f){
  // The sky stands still behind the feathers, they only open it.
  vec3 q=vec3(h.pos.xy*.55,pattern)+h.view*.25;
  float cloud=strata(q*1.6),lane=strata(q*vec3(2.4,5.,1.)+7.),band=exp(-6.*pow(abs(h.pos.y-2.4-.22*h.pos.x*sin(pattern)+1.1*(lane-.5)),2.));
  vec3 col=mix(vec3(.006,.008,.030),mix(deep*1.6,vec3(.05,.09,.34),.6),smoothstep(.35,.8,cloud));
  col+=mix(deep,body,.75)*band*(.25+1.1*smoothstep(.45,.75,lane))+vec3(.75,.32,.62)*.35*smoothstep(.6,.85,strata(q*2.7+20.))*band;
  for(int i=0;i<2;i++){
    vec2 g=h.pos.xy*(i<1?9.:21.)+pattern,c=floor(g),d=fract(g)-.5;vec3 r=cellular3(vec3(c,float(i)+3.));
    float star=smoothstep(i<1?.16:.12,0.,length(d-(r.xy-.5)*.6))*step(i<1?.72:.60,r.z),blink=.55+.45*sin(6.2832*(life*(3.+floor(r.x*5.))+r.y));
    col+=mix(vec3(.7,.82,1.),glow,r.x)*star*blink*(i<1?2.6:1.1);
  }
  col*=mix(.45,1.,f.shade);
  float rim=pow(1.-f.edge,4.);
  col+=mix(body,vec3(.45,.6,1.),.45)*(rim*.75*(.3+f.v)+.8*smoothstep(.05,0.,f.ax)*(.12+f.flush)*(1.-f.v)+.35*f.flush*rim);
  return vec4(col,1.);
}
`
const star=`
uniform vec3 deep,body,glow;
vec4 speck(vec2 f,float speed){float r=length(f*vec2(1.,.8)),c=pow(max(0.,1.-r),3.),ray=max(0.,1.-abs(f.x)*9.)*max(0.,1.-abs(f.y));return vec4(mix(body,vec3(.85,.92,1.),.75)*(1.8*c+.9*ray),c+ray);}
`
const kind=({layout,shape})=>({skin,vane:{full:.5,notch:.2,bow:.45},look:{barbs:18,parts:.10,ragged:.03},limb:{bend:.95,rise:.38,sweep:.6,lay:[-1.8,-.2]},
  pairs:()=>[[{lift:.72+.3*shape,size:1.14}],[{lift:.98+.2*shape,size:1.06},{lift:.02,size:.8,spread:.9}],[{lift:.5,size:1.2,slim:1.1}]][layout],
  dust:{count:210,size:[.022,.075],rise:-1.15,air:2.2,spread:.6,stretch:2.8,speck:star},strands:[{count:16,from:0.4,long:[1.3,1.95],wide:[.06,.12],lasts:[.24,.46],off:.2,drift:'vec3(.3*side,-.4,-.3)'}],shed:{count:6,long:.55}})
export default function starBurial(group,recipe){
  const form=plan(recipe.seed),w=pinions(group,recipe,form,kind(form))
  shine(group,w,{light:.6,air:.8})
  return w.tick
}
