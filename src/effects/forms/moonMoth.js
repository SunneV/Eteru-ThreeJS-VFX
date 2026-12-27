import {pinionPlan,pinions,shine} from '../../core/formKit/index.js'
import {surface} from '../../core/formKit/parts.js'

// A moth as wide as a house. Its wings are one sheet each, velvet with veins and
// a moon on every one of them; long tails swing behind the lower pair, and
// silver scales come off with every stroke.
export const plan=seed=>pinionPlan(seed,{count:[3,5]})
const skin=`
vec4 skin(Hit h,Vane f){return vec4(mix(deep*.6+vec3(.05,.05,.09),mix(body,glow,.5)*.7,(.2+.8*f.lit)*f.shade)*(.7+.3*f.barb),1.);}
`
// A sheet in polar form: seat (side, 0 upper 1 lower), u.x round the shoulder,
// u.y outward. The rim is a curve of its own for each of the two.
const sheet=`
uniform float tails,scallops;
float rimAt(float w,float a){
  float up=3.5*pow(max(0.,sin(3.1416*pow(a*.90+.09,.62))),.42)*(1.-.30*smoothstep(.30,1.,a)),low=1.72*pow(max(0.,sin(3.1416*(a*.86+.10))),.38)+tails*exp(-pow((a-.66)*8.5,2.));
  return mix(up,low,w)+.05*sin(a*6.2832*scallops)*smoothstep(.1,.3,a)*smoothstep(1.,.8,a);
}
vec3 surface(vec2 u){
  float side=seat.x,w=seat.y,a=u.x,v=u.y,g=bornAt(0.,.5*v,.3),r=v*rimAt(w,a)*seat.z*(.25+.75*g);
  float from=mix(1.16,.02,w),to=mix(-.14,-1.62,w),b=mix(from,to,a)-(1.-g)*(.7-.6*w);
  float t=second-.06*v-.05*w,air=airOn(0.,side,.25+.7*v,t);
  vec3 p=vec3(.1+cos(b)*r,2.72+.10*w+sin(b)*r,-.10-.14*w+.10*sin(a*9.)*v*v+(.10+.34*max(0.,air))*v*v*(1.+w)-.22*(1.-g)*v);
  p.x+=w*.25*tails*smoothstep(.75,1.,v)*exp(-pow((a-.66)*8.5,2.))*sin(6.2832*life*3.+v*2.);
  return borne(p,0.,side,v,w*.75+.2*a,t);
}
`
const velvet=`
uniform vec3 deep,body,glow;
uniform float second,leaves,fades,opens,unfolds,life,scallops,pattern,moons;
uniform vec4 strokes[5];
vec4 paint(Hit h){
  float a=h.uv.x,v=h.uv.y,w=h.seat.y,flush=0.;
  for(int i=0;i<5;i++){float u=(second-strokes[i].x)/max(.1,strokes[i].y)+.22-.6*v;flush+=strokes[i].z*smoothstep(-.1,.02,u)*exp(-3.4*max(0.,u));}
  float n=strata(vec3(a*5.,v*4.,w*9.+pattern)),nap=lattice(vec3(a*90.,v*60.,w*3.)),lit=keyed(h.normal)*.8+.2;
  float gone=clamp((second-leaves)/fades,0.,1.),left=1.1-1.5*gone-.35*v+.8*(n-.5),born=clamp((second-opens)/(1.2*unfolds),0.,1.)*1.7-v*1.1+.5*(n-.5);
  if(min(left,born)<=0.)discard;
  // Night blue at the root, violet in the field, a pale border in waves.
  float wave=v+.035*sin(a*6.2832*scallops)+.05*(n-.5);
  vec3 col=mix(vec3(.02,.03,.09),mix(deep*2.,body*.42,.7),smoothstep(.05,.75,wave));
  col=mix(col,mix(body,vec3(.35,.22,.75),.4)*.62,smoothstep(.10,.0,abs(wave-.62))*.8);
  col=mix(col,vec3(.03,.03,.10),smoothstep(.05,.0,abs(wave-.76))*.85);
  col=mix(col,mix(glow,vec3(.75,.80,1.),.5)*.55,smoothstep(.86,.95,wave));
  col*=(.55+.75*lit)*(.72+.5*nap);
  // Veins fan out from the shoulder and part once.
  float lane=a*mix(9.,7.,w),fork=lane+.42*smoothstep(.45,.8,v)*(step(.5,fract(lane))*2.-1.)*.5,vein=smoothstep(.055/max(.25,v),.0,abs(fract(fork)-.5)*1.);
  col+=mix(body,glow,.55)*vein*(.10+.9*flush)*(1.-.5*v);
  // The moon: a crescent in a dark round, with a halo of rings.
  vec2 at=vec2((a-mix(.50,.44,w))*mix(3.1,2.9,w),(v-mix(.58,.52,w))*mix(3.,2.1,w))*mix(1.,1.15,w)/moons;
  float r=length(at),disc=smoothstep(.36,.33,r),shadow=smoothstep(.30,.27,length(at-vec2(.10,.06))),ring=smoothstep(.035,.0,abs(r-.40))+.55*smoothstep(.03,.0,abs(r-.49));
  col=mix(col,vec3(.010,.012,.04),smoothstep(.40,.36,r));
  col+=mix(glow,vec3(.95,.97,1.),.6)*(disc*(1.-shadow)*(1.25+1.3*flush)*(.75+.4*n)+ring*(.35+.8*flush));
  float rim=smoothstep(.93,1.,v);
  col+=mix(body,glow,.7)*(.35*rim+.5*fresnel(h.normal,h.view,3.)*.5)+glow*1.6*(exp(-22.*max(0.,left))*step(.001,gone)+exp(-22.*max(0.,born))*step(second,opens+1.4*unfolds));
  return vec4(col,1.);
}
`
const scale=`
uniform vec3 deep,body,glow;
vec4 speck(vec2 f,float speed){float c=smoothstep(1.,.3,length(f*vec2(1.5,1.)));return vec4(mix(body,mix(glow,vec3(.9,.95,1.),.6),.5+.5*f.y)*1.5,c);}
`
const kind=({shape})=>({skin,take:[.06,.52,.78],limb:{bend:.4,rise:.1,sweep:.1,lay:[-1.4,-.6]},pairs:()=>[{lift:.62+.15*shape,size:1.06}],
  rows:[{from:.0,to:.11,long:.40,wide:.055,lift:.12,many:9},{from:.0,to:.08,long:.26,wide:.05,lift:.17,many:9}],
  dust:{count:620,size:[.010,.028],rise:-.35,air:2.3,spread:.9,stretch:.6,speck:scale}})

export default function moonMoth(group,recipe){
  const form=plan(recipe.seed),w=pinions(group,recipe,form,kind(form)),{detail}=w,size=form.size*(.84+.08*form.shape)
  const uniforms={...w.uniforms,tails:{value:[.75,1.05,.30][form.layout]},scallops:{value:form.count*2+1},moons:{value:[1,.82,1.22][form.layout]}}
  surface(group,{name:'Wings',columns:detail.pick(56,34,18),rows:detail.pick(26,16,9),uniforms,detail,shape:w.sheets+sheet,paint:velvet,
    copies:{count:4,seat:[new Float32Array([-1,1,size,0,1,1,size,0,-1,0,size,0,1,0,size,0]),4],trait:[new Float32Array(16),4]}})
  shine(group,w,{light:.6})
  return w.tick
}
