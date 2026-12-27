import {pinionPlan,pinions,shine} from '../../core/formKit/index.js'

// Night rain that took the shape of wings. The feathers are sheets of water,
// they run off along their shafts and let go of a drop at every point.
export const plan=seed=>pinionPlan(seed,{count:[9,12]})
const skin=`
vec4 skin(Hit h,Vane f){
  float down=life*4.,line=f.x*7.+.7*lattice(vec3(f.v*f.tall*5.,f.id,2.));
  float id=floor(line),rill=fract(f.v*f.tall*.8-down+cellular(vec3(id,f.id,5.))),drop=smoothstep(.0,.05,rill)*exp(-9.*rill)*smoothstep(.5,.15,abs(fract(line)-.5));
  vec3 n=normalize(h.normal+.55*vec3(lattice(vec3(line,f.v*f.tall*6.-down*4.,f.id))-.5,lattice(vec3(line+9.,f.v*f.tall*5.-down*4.,f.id))-.5,0.));
  float rim=fresnel(n,h.view,2.2),lit=keyed(n),spark=gloss(n,h.view,46.);
  vec3 col=mix(deep*.35,mix(deep,body,.55)*.65,lit)*mix(.5,1.,f.shade)+mix(body,vec3(.55,.75,1.),.45)*(.65*rim+1.1*drop+.35*pow(1.-f.edge,3.));
  col+=vec3(.85,.93,1.)*(.55*spark+.9*drop*spark)+mix(body,glow,.5)*(.55*f.flush*(.3+f.v)+.7*smoothstep(.05,0.,f.ax)*f.flush);
  return vec4(col,clamp(.52+.5*rim+.5*drop+.4*spark+.25*f.flush,0.,1.)*smoothstep(1.,.86,f.v+.10*lattice(vec3(f.x*5.,f.id,1.))));
}
`
const tear=`
uniform vec3 deep,body,glow;
vec4 speck(vec2 f,float speed){float r=length(vec2(f.x*(1.6+.9*f.y),f.y)),c=smoothstep(1.,.2,r),rim=smoothstep(.35,.9,r)*c;return vec4(mix(body,vec3(.7,.85,1.),.6)*(.45+1.5*rim)+vec3(1.)*pow(max(0.,1.-length(f-vec2(-.2,.3))*2.4),2.),.9*c);}
`
const kind=({layout,shape})=>({skin,glass:'light',vane:{point:.9,full:.6,notch:.1,bow:.2,curl:.06},look:{parts:0,ragged:0,streaks:.25,fringe:0},limb:{bend:1.15,rise:.3,sweep:.5,lay:[-1.7,-.55]},
  pairs:()=>[[{lift:.8+.25*shape,size:1.08}],[{lift:1.02+.15*shape,size:1.02},{lift:.12,size:.78}],[{lift:.44+.2*shape,size:1.16,slim:1.15}]][layout],
  dust:{count:340,size:[.024,.058],rise:-2.3,air:1.4,spread:.12,stretch:3.4,speck:tear}})
export default function exilesTears(group,recipe){
  const form=plan(recipe.seed),w=pinions(group,recipe,form,kind(form))
  shine(group,w,{light:.55,air:.7})
  return w.tick
}
