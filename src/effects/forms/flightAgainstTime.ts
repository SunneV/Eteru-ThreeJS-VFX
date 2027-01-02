import {pinionPlan,pinions,shine} from '../../core/formKit/index.js'

// Wings that beat in several moments at once: the ones from a breath ago still
// hang in the air behind them as thin light and catch up when they rest.
export const plan=seed=>pinionPlan(seed,{count:[9,12]})
const skin=`
vec4 skin(Hit h,Vane f){
  float shaft=smoothstep(.055*(1.-f.v)+.02,0.,f.ax),tone=clamp(.06+.66*f.lit+.3*f.soft,0.,1.)*f.shade;
  // Hours run through the vane as fine marks.
  float line=f.v*f.tall*9.-life*4.,tick=smoothstep(.12,.02,abs(fract(line)-.5))*step(.5,f.edge+.35*step(.75,cellular(vec3(floor(line),f.id,1.))));
  vec3 col=mix(mix(deep*.35,vec3(.02,.03,.10),.4),mix(body,vec3(.62,.74,1.),.35),tone*tone*.9)*(.84+.16*f.barb);
  float thin=pow(1.-f.edge,2.6);
  col+=mix(body,glow,.6)*(thin*(.35+.7*f.flush)+shaft*(.30+1.5*f.flush)*(1.-.5*f.v)+tick*(.10+.8*f.flush)*f.v);
  return vec4(col+glow*.5*f.flush*f.v*f.v,1.);
}
`
const echoSkin=`
vec4 skin(Hit h,Vane f){float line=pow(1.-f.edge,3.)+smoothstep(.06,0.,f.ax);return vec4(mix(body,glow,.35)*(.25+.9*line),.10+.55*line*f.v);}
`
const kind=({layout,shape})=>({skin,echoSkin,echo:[{late:.17,power:.75},{late:.34,power:.5},{late:.51,power:.3}],vane:{full:.5,notch:.35,bow:.3},look:{barbs:26,parts:.10,ragged:.03},limb:{bend:.8,rise:.26,lay:[-1.68,.02]},
  pairs:()=>[[{lift:.72+.3*shape,size:1.12}],[{lift:.98+.2*shape,size:1.04},{lift:.06,size:.78}],[{lift:.45+.2*shape,size:1.16}]][layout],
  dust:{count:300,size:[.010,.030],rise:.35,air:2.2}})
export default function flightAgainstTime(group,recipe){
  const form=plan(recipe.seed),w=pinions(group,recipe,form,kind(form))
  shine(group,w,{light:.6,tint:.5})
  return w.tick
}
