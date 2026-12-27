import {pinionPlan,pinions,shine} from '../../core/formKit/index.js'

// Every feather is a sheet of a letter, written full by hand. They were folded
// into wings; with the great stroke the first pages leave for the sky.
export const plan=seed=>pinionPlan(seed,{count:[8,11]})
const skin=`
vec4 skin(Hit h,Vane f){
  float fold=smoothstep(.05,0.,abs(f.x)),sheet=cellular(vec3(f.id,4.,1.)),fibre=strata(vec3(f.x*5.,f.v*f.tall*9.,f.id));
  vec3 paper=mix(vec3(.94,.76,.48),vec3(.62,.66,.78),.35*sheet);
  float tone=clamp(.16+.62*f.lit+.26*f.soft+(f.x>0.?.14:-.14)-.10,0.,1.)*mix(.16,1.,f.shade);
  vec3 col=mix(deep*.22+vec3(.03,.03,.05),paper,tone)*(.86+.24*fibre)*(1.-.28*fold);
  // Lines of writing: words with gaps, loops that rise and fall.
  float line=f.v*f.tall*13.,row=floor(line),y=fract(line)-.5,x=f.x*9.+row*3.7,word=step(.22,cellular(vec3(floor(x*.55),row,f.id))),pen=.24*sin(x*5.+3.*sin(x*1.7+row))*(.5+.5*cellular(vec3(floor(x*2.),row,f.id)));
  float letter=smoothstep(.13,.05,abs(y-pen))*word*smoothstep(.10,.24,f.edge)*smoothstep(.10,.2,f.v)*smoothstep(.97,.88,f.v);
  col=mix(col,mix(deep*.35,vec3(.05,.05,.16),.5),letter*.85);
  // The words light up when the stroke goes through them.
  col+=mix(body,glow,.4)*(letter*(.05+2.2*f.flush)+.5*pow(1.-f.edge,4.)*(.4+f.flush));
  return vec4(col,1.);
}
`
const kind=({layout,shape})=>({skin,take:[.05,.5,.72],vane:{point:1.,full:.13,notch:0,bow:.18,curl:.16,taper:0,flick:0,camber:-.35,halves:[1,1],flutter:1.8},look:{parts:0,ragged:.012,streaks:.1,fringe:0},limb:{bend:.85,rise:.28,sweep:.4,lay:[-1.7,-.05]},
  rows:[{from:.46,to:1,long:1.42,wide:.42,lift:0,many:1},{from:.04,to:.6,long:1.12,wide:.44,lift:.035,many:1},{from:.03,to:.98,long:.74,wide:.36,lift:.075,many:1.4},{from:.02,to:.95,long:.42,wide:.28,lift:.115,many:1.7}],
  pairs:()=>[[{lift:.68+.3*shape,size:1.1}],[{lift:1.0+.2*shape,size:1.04},{lift:.08,size:.8}],[{lift:.4+.2*shape,size:1.18}]][layout],
  shed:{count:34,long:.62,wide:.42,full:.02,air:2.3,fall:-.9,drift:2.2,sway:1.4},dust:{count:160,size:[.010,.026],rise:.6}})
export default function letterToTheSky(group,recipe){
  const form=plan(recipe.seed),w=pinions(group,recipe,form,kind(form))
  shine(group,w,{light:.6})
  return w.tick
}
