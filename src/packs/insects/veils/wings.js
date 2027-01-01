import {surface,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {bodyFrame} from '../armature.js'
import {light} from '../cuticle.js'

// Span and chord live in the hinge frame. The trailing edge twists before
// the spar reverses. A damselfly closes her fans upright, while a lacewing
// rolls the leading edges together to form the ridge of the tent.
const planform={
  emperor:`
  float span=2.661*(1.-.048*hind);
  float basal=hind*.243*bell((s-.226)*4.03);
  float width=(.082+.453*pow(bow,.59)+basal)*tip;
  float chord=.339-v;
  float feather=.488*cos(phase)*drive;
  float raise=.082-.119*hind+drive*(.192+.536*stroke);
  float sweep=-.207+.557*hind+.063*drive*cos(phase);
  vec3 root=vec3(.132-.269*hind,.263,.165);
  `,
  demoiselle:`
  float span=2.453*(1.-.073*hind);
  float width=(.057+.651*pow(bow,1.016)*smoothstep(.0,.44,s))*tip;
  float chord=.409-v;
  float feather=mix(.489*cos(phase)*drive,1.544+.046*hind,fold);
  float raise=mix(.302+.574*stroke*drive-.091*uWing.w-.078*hind,.374-.091*hind,fold);
  float sweep=mix(-.154+.624*hind+.083*drive*cos(phase),1.524+.027*hind,fold);
  vec3 root=vec3(.121-.257*hind,.193,.132-fold*(.023+.058*hind));
  `,
  lacewing:`
  float span=2.479*(1.-.143*hind);
  float width=(.052+.658*pow(bow,.731))*tip*(.4+.6*smoothstep(.0,.398,s))*(1.-.079*hind);
  float chord=mix(.319-.067*hind,.027,fold)-v;
  float feather=mix(.368*cos(phase)*drive,2.284-.106*hind,fold);
  float clearance=.277*uBrace*(1.-.764*max(0.,stroke));
  float raise=mix(.37+.509*stroke*drive-.087*hind+clearance,.044-.018*hind+.08*uJoints.w,fold);
  float separation=.661+.151*uBrace;
  float sweep=mix(-.11+separation*hind+.065*drive*cos(phase),1.498+.039*hind,fold);
  float ridge=fold*(.122-.037*hind)*smoothstep(.0,.135,s);
  float bowOut=.058*sin(3.141593*fold)*smoothstep(0.,.222,s);
  vec3 root=vec3(.141-.254*hind,.213+ridge,.153-.046*fold-.01*hind*fold+bowOut);
  `
}
function shape(form){
  return frame+bodyFrame+`
uniform float uSpan,uBrace;
uniform vec4 uWing;
vec3 surface(vec2 q){
  float side=seat.x,hind=seat.y,fold=mix(uWing.x,uWing.y,hind);
  float drive=uEffort.w,s=clamp(q.x,0.,1.),v=q.y;
  float phase=uEffort.x+hind*uWing.z+uEffort.y*s*(s+.41*v)+side*.21*uEffort.z;
  float stroke=sin(phase-.158*cos(phase));
  float bow=max(.0,sin(s*2.39)),tip=sqrt(max(.0,1.-pow(s,6.)));
  ${planform[form]}
  float sail=width*(.083*sin(v*3.141593)+.0027*sin(v*38.+s*4.6));
  float lag=.064*sin(3.14159*s)*cos(phase)*drive;
  vec3 p=vec3(width*chord,sail+lag,s*span*uSpan);
  p.xy=spun(feather*(1.-.62*(1.-s)*(1.-fold)))*p.xy;
  p.yz=spun(-raise-side*uEffort.z*.31*drive)*p.yz;
  p.xz=spun(sweep)*p.xz;
  p+=root;
  p.z*=side;
  return world(p);
}
`
}

// Longitudinal veins fan into staggered cells. Use finite widths in the
// local UV frame and integrate out the finest cross-veins in the distance.
const web=light+`
float threads(float lane,float radius){
  float a=max(.003,.5*fwidth(lane));
  float d=abs(fract(lane)-.5);
  float coverage=1.-smoothstep(max(.0,radius-a),radius+a,d);
  return mix(coverage*min(1.,radius/a),radius*2.,smoothstep(.17,.61,a));
}
vec2 veins(vec2 uv,float hind){
  float s=uv.x,v=uv.y;
  float leading=ink(min(v,1.-v),.018+.016*(1.-s)*(1.-v));
  float rib=ink(v-.124-.061*sin(3.58*s),.012);
  float arc=v+sin(v*3.14159)*(.133*s+.046*sin(8.43*s+hind));
  float lanes=arc*(4.73+1.27*hind)+.763*sin(5.43*s+v);
  float row=floor(lanes);
  float warp=lattice(vec3(s*27.,v*9.,uPattern));
  float branch=s*28.3-2.37*v-1.42*v*v+.41*row+.44*warp;
  float fine=threads(branch,.053);
  float longVein=threads(lanes,.041)*smoothstep(.12,.22,v);
  float fork=threads(lanes*1.94-.97*s+.19*warp,.041)*smoothstep(.19,.57,s+v*.45);
  float cell=max(max(longVein,.53*fork),.7*fine);
  float spar=ink(v-.37-.2*sin(3.21*s+.7*hind),.012);
  return vec2(max(leading,max(rib,.81*spar)),cell);
}
`
const pigment={
  emperor:`
  float stigma=(1.-smoothstep(.033,.06,abs(s-.852)))*(1.-smoothstep(.087,.133,v));
  float root=bell(s*4.44);
  vec3 c=mix(vec3(.159,.321,.379)+spectrum*.246,vec3(.956,.511,.127),.67*root);
  c=mix(c,vec3(.012,.038,.071),.864*net);
  c=mix(c,vec3(.246,.102,.01),stigma);
  float alpha=.202+.11*edge+.09*root+.52*net+.031*grain+.72*stigma;
  `,
  demoiselle:`
  float shift=.5+.5*cos(2.17+9.1*slope+2.7*s+.55*v+.169*grain);
  vec3 c=mix(vec3(.029,.006,.122),uBody*.703,shift);
  c+=mix(vec3(.044,.018,.191),uGlow*.376,shift)*(.093+.267*sun+.062*grain);
  c+=spectrum*vec3(.017,.041,.096)*(.39+sun);
  float alpha=.838+.14*net+.06*edge;
  `,
  lacewing:`
  float fleck=bell((s-.808)*16.)*(1.-smoothstep(.092,.216,v));
  vec3 c=vec3(.174,.392,.313)+spectrum*.332;
  c=mix(c,mix(vec3(.043,.203,.016),uBody,.588*sun),net);
  c+=vec3(.469,.62,.176)*fleck;
  float alpha=.096+.061*edge+.041*grain+.383*net+.41*fleck;
  `
}
// In the opaque indigo fans, branches interrupt the reflection. The costa
// and the radial fork catch a narrower, greener highlight than the film.
const indigo=`
  float costa=ink(v,.027+.016*(1.-s));
  float radius=v-.124-.061*sin(3.58*s);
  float split=ink(radius-.568*smoothstep(.376,.94,s),.009)*smoothstep(.34,.48,s);
  float glint=pow(shift,3.)*gloss(n,eye,13.);
  float struts=max(split,max(net,costa));
  c+=uGlow*.311*glint;
  c=mix(c,vec3(.003,.01,.046),.794*struts);
  vec3 gleam=mix(vec3(.054,.178,.493),uGlow*.54,shift);
  c+=gleam*(.78*costa+.39*max(ribs.x,split)+.101*ribs.y)*(.63+.5*sun+.64*glint);
`
function paint(form){
  return web+`
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y;
  vec3 n=h.normal,eye=h.view;
  float slope=abs(dot(n,eye)),edge=1.-slope,sun=keyed(n);
  float grain=lattice(vec3(68.*s,18.*v,uPattern));
  vec2 ribs=veins(h.uv,h.seat.y);
  float net=max(ribs.x,ribs.y);
  float hue=s*.37+v*.164+slope*.58+.061*grain+.031*sin(47.*s-13.*v);
  vec3 spectrum=.5+.5*cos(turn*(vec3(.02,.293,.647)+hue));
  ${pigment[form]}
  float beam=.391*gloss(n,eye,127.)+.221*sky(n,eye);
  c*=.77+.331*sun+.086*grain;
  ${form==='demoiselle'?'c+=vec3(.79,.943,1.)*beam;'+indigo:
    'c+=vec3(.79,.943,1.)*(beam+.151*ribs.x*sun+.039*ribs.y*sun);'}
  return vec4(c,min(.972,alpha+.49*beam));
}
`
}
export function wings({record:{form},detail,uniforms,group}){
  surface(group,{name:form+' · four independently hinged membranes',uniforms,detail,
    shape:shape(form),paint:paint(form),copies:copiesOf(4,i=>[[i%2?1:-1,i>>1,0,0],[0,0,0,0]]),
    columns:detail.pick(64,39,20),rows:detail.pick(28,16,8),transparent:true,order:3})
}
