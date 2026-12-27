import {pinionPlan,pinions,shine} from '../../core/formKit/index.js'

// Feathers cut from clear crystal. They catch the light facet by facet, and a
// stroke runs through the whole wing like a hand over glass strings.
export const plan=seed=>pinionPlan(seed,{count:[8,11]})
const skin=`
vec4 skin(Hit h,Vane f){
  // Every blade is ground on both sides of its spine, in steps toward the point.
  float side=f.x>0.?1.:-1.,step1=floor(f.v*(3.+2.*fract(f.id))-f.ax*.9),tilt=cellular(vec3(step1,f.id,side));
  vec3 n=normalize(h.normal+vec3(side*.62,.42*(tilt-.5),.0)+.35*(cellular3(vec3(step1,side,f.id))-.5));
  float lit=keyed(n),rim=fresnel(n,h.view,2.),spark=gloss(n,h.view,34.),sky=.5+.5*reflect(-h.view,n).y;
  float seam=smoothstep(.05,0.,f.ax)+smoothstep(.06,.0,abs(fract(f.v*(3.+2.*fract(f.id))-f.ax*.9)-.02))*.8;
  float inner=strata(h.pos*2.4+n*.8+f.id*.1);
  float facet=smoothstep(.30,.95,.55*lit+.30*sky+.55*(tilt-.35));
  vec3 col=mix(deep*.07,mix(deep,body,.55)*.85,facet)*mix(.35,1.,f.shade)+mix(body,glow,.4)*(.34*rim*(.4+facet)+.16*smoothstep(.60,.85,inner));
  col+=mix(glow,vec3(1.),.6)*.85*smoothstep(.80,.97,facet)*step(.62,tilt);
  // A breath of colour where the light breaks.
  col+=(.5+.5*cos(6.2832*(vec3(0.,.33,.67)+tilt+.6*rim)))*.16*rim*f.shade;
  col+=vec3(.92,1.,1.)*(1.9*spark+.30*seam)+mix(body,glow,.6)*(f.flush*(.06+.9*seam+.30*facet));
  col+=mix(glow,vec3(1.),.4)*.75*pow(1.-f.edge,8.);
  return vec4(col,1.);
}
`
const flake=`
uniform vec3 deep,body,glow;
vec4 speck(vec2 f,float speed){float d=abs(f.x)*1.7+abs(f.y),c=smoothstep(1.,.75,d),ray=max(0.,1.-abs(f.x)*12.)*max(0.,1.-abs(f.y));return vec4(mix(body,vec3(.92,1.,1.),.7)*(.5+1.2*step(0.,f.x)*c+ray),.8*c+.5*ray);}
`
const kind=({layout,shape})=>({skin,vane:{point:1.12,full:.86,notch:0,bow:.06,curl:.03,taper:0,flick:0,camber:1.6,halves:[1,1],flutter:.15},look:{barbs:0,parts:0,ragged:0,streaks:0,fringe:0},limb:{bend:.82,rise:.24,lay:[-1.62,.06]},
  rows:[{from:.44,to:1,long:1.66,wide:.27,lift:0,many:1},{from:.04,to:.6,long:1.26,wide:.29,lift:.05,many:1},{from:.03,to:.98,long:.76,wide:.23,lift:.10,many:1.35},{from:.02,to:.95,long:.42,wide:.18,lift:.15,many:1.6}],
  pairs:()=>[[{lift:.74+.3*shape,size:1.1}],[{lift:1.0+.2*shape,size:1.04},{lift:.1,size:.78}],[{lift:.46+.2*shape,size:1.16}]][layout],
  dust:{count:260,size:[.012,.040],rise:-.25,air:2.4,stretch:0,speck:flake}})
export default function crystalLullaby(group,recipe){
  const form=plan(recipe.seed),w=pinions(group,recipe,form,kind(form))
  shine(group,w,{light:.6,air:.6})
  return w.tick
}
