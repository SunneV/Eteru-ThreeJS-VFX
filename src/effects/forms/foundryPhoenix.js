import {pinionPlan,pinions,shine} from '../../core/formKit/index.js'

// Wings straight from the furnace: at the root the metal is still white and
// soft, toward the points it is blue steel. Strokes knock sparks and drops of
// melt off the blades and heat runs out through them.
export const plan=seed=>pinionPlan(seed,{count:[8,11]})
const skin=`
vec4 skin(Hit h,Vane f){
  float n=strata(vec3(f.x*1.6,f.v*f.tall*2.6,f.id)),fine=lattice(vec3(f.x*6.,f.v*f.tall*26.,f.id)),cool=smoothstep(opens,leaves,second);
  float heat=1.32-1.15*f.v-.45*f.s-.35*cool-.10*f.row+.55*(n-.5)+.85*f.flush;
  float ridge=smoothstep(.05,0.,f.ax),bevel=smoothstep(.20,.12,f.edge);
  vec3 r=reflect(-h.view,normalize(h.normal+vec3(.35*sign(f.x),0.,0.)*(1.-bevel)));
  float sky=.5+.5*r.y,band=smoothstep(.40,.62,sky)*(1.-.5*smoothstep(.66,.9,sky));
  // Tempering colours where it has just gone dark.
  vec3 temper=mix(vec3(.30,.36,.46),mix(vec3(.22,.20,.62),vec3(.62,.36,.16),smoothstep(.0,.35,heat)),smoothstep(-.35,.15,heat));
  vec3 steel=temper*(.02+.40*band+.10*f.lit)*(.74+.26*fine)*mix(.35,1.,f.shade)+vec3(.9,.95,1.)*gloss(h.normal,h.view,40.)*.8+temper*.5*bevel*f.lit;
  float hot=smoothstep(.22,.78,heat);
  vec3 melt=mix(deep*1.3,mix(body*1.35,mix(glow,vec3(1.,.97,.86),.5)*1.9,smoothstep(.72,1.15,heat)),smoothstep(.25,.72,heat));
  vec3 col=mix(steel,melt*(.72+.4*n),hot)+melt*.35*smoothstep(.0,.3,heat)*(1.-hot);
  return vec4(col+mix(body,glow,.5)*ridge*(.12+1.1*f.flush),1.);
}
`
const kind=({layout,shape})=>({skin,take:[.05,.5,.80],vane:{point:.95,full:.72,notch:.18,bow:.20,curl:.04,taper:.2,flick:.1,camber:1.1,flutter:.2},look:{barbs:0,parts:0,ragged:0,streaks:.25,fringe:0},limb:{bend:.92,rise:.3,lay:[-1.7,.04]},
  rows:[{from:.46,to:1,long:1.6,wide:.25,lift:0,many:1.1},{from:.04,to:.6,long:1.2,wide:.28,lift:.045,many:1.1},{from:.03,to:.98,long:.76,wide:.23,lift:.09,many:1.5},{from:.02,to:.95,long:.44,wide:.18,lift:.135,many:1.8}],
  pairs:()=>[[{lift:.72+.3*shape,size:1.14}],[{lift:1.0+.2*shape,size:1.06},{lift:.05,size:.8}],[{lift:.4+.2*shape,size:1.2}]][layout],
  dust:{count:620,size:[.014,.040],rise:-1.7,air:1.1,spread:1.8,stretch:5}})
export default function foundryPhoenix(group,recipe){
  const form=plan(recipe.seed),w=pinions(group,recipe,form,kind(form))
  shine(group,w,{light:1,air:1.2})
  return w.tick
}
