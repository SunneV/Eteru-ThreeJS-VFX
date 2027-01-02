import {surface} from '../../../../core/formKit/parts.js'
import {light} from '../../cuticle.js'
import {transform} from '../anatomy.js'
import {imaging,reflections,underWater} from './mirror.js'

// A tall, straight costal margin and a deeply rounded anal lobe give
// the forewing its upright triangular outline. During descent the large
// sails lift less and hold a shallow dihedral over the small hind pair.
export const span=`
vec3 vane(vec2 q,float a,float hind,float phase,float force,float bank,float span,float depth,vec2 rim){
  float s=clamp(q.x,0.,1.),v=q.y;
  phase-=.54*s+.249*hind-.188*a*bank;
  float lift=.42+force*(.263+.727*sin(phase)+.093*a*bank);
  float feather=.027+force*(.419+.137*s)*cos(phase-.349)+.074*hind;
  float sweep=-.119+.82*hind+.103*force*cos(phase);
  float tip=sqrt(max(.0,1.-pow(s,6.42)));
  float fore=.051+.764*pow(max(0.,sin(3.021*s)),.786)+.239*bell((s-.378)*5.191);
  float lower=.048+.463*pow(max(.0,sin(2.786*s)),.667);
  float chord=mix(fore,lower,hind)*tip*depth;
  float costa=mix(.071,.117,hind)*chord-.099*s*s;
  float fold=(.093-.052*force*sin(phase))*sin(v*3.141593)+.014*sin(v*27.-s*11.74)+.0041*sin(v*67.);
  fold+=s*s*v*.098*force*cos(phase-.81);
  vec3 p=vec3(costa-v*chord,fold*chord,mix(1.748,.674,hind)*span*s);
  p.xy=spun(feather)*(p.xy+rim);
  p.yz=spun(-lift)*p.yz;
  p.xz=spun(sweep)*p.xz;
  p+=mix(vec3(.073,.159,.144),vec3(-.175,.101,.136),hind);
  p.z*=a;
  return p;
}
`
const sail=transform+imaging+span+`
vec3 pane(vec2 q,vec2 rim){
  vec3 p=vane(q,seat.x,seat.y,uEffort.x,uEffort.y,uEffort.w,uSpan,uChord,rim);
  return mirror(world(p));
}
`

const glass=light+underWater+`
float strut(float d,float w){
  float px=max(fwidth(d),.0001);
  return ink(d,w)*min(1.,1.7*w/px+.079);
}
float rung(float u,float w){
  float width=max(fwidth(u),.0001);
  float v=abs(fract(u+.5)-.5);
  float bar=1.-smoothstep(max(.0,w-.61*width),w+.61*width,v);
  return mix(bar*min(1.,1.7*w/width),2.*w,smoothstep(.344,.816,width));
}
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y,r=h.seat.y;
  float sc=.143-.069*s;
  float ra=.224-.101*s+.103*s*s;
  float ma=.359-.148*s+.681*s*s;
  float cu=.538+.903*pow(s,1.58);
  float root=max(strut(v,.019),strut(v-sc,.0067));
  root=max(root,strut(v-ra,.0087));
  float radial=max(strut(v-.308-.132*s*s,.0071),strut(v-ma,.0067));
  float pair=strut(v-ma-.213*smoothstep(.288,.751,s),.0053);
  float fan=strut(v-cu,.0093)+strut(v-cu-.233*s,.0067);
  float sub=rung((s-.116*v)*32.,.061)*(1.-smoothstep(sc-.01,sc+.01,v));
  float fine=rung((s+.136*v+.022*sin(14.*v))*16.41,.039)*smoothstep(sc,.21,v);
  float rim=max(strut(v-1.,.017),strut(s-.99,.014));
  float veins=clamp(max(root,radial)+pair+fan+sub+fine+.817*rim,0.,1.);
  float flecks=bell(length((h.uv-vec2(.497,.318))*vec2(23.,17.)))+
    bell(length((h.uv-vec2(.329,.562))*vec2(29.,14.)))+
    bell(length((h.uv-vec2(.763,.211))*vec2(18.,23.)));
  float grain=lattice(vec3(s*71.,v*32.,uPattern));
  float spots=smoothstep(.18,.48,flecks+.23*grain)*(.913-.67*r);
  float light=keyed(h.normal),edge=fresnel(h.normal,h.view,2.1);
  float flash=gloss(h.normal,h.view,93.)+.374*sky(h.normal,h.view);
  vec3 spectrum=.5+.5*cos(turn*(vec3(.113,.473,.771)+s*.238+v*.317+.79*edge+.08*grain));
  vec3 c=vec3(.211,.418,.543)+spectrum*.294+uGlow*(.149*light+.21*edge);
  c=mix(c,vec3(.026,.019,.013),max(veins,spots));
  c+=vec3(.231,.418,.562)*(.483*rim+.587*veins*light);
  c+=uGlow*(.169*edge+.104*light)*root;
  float opacity=min(.961,.204+.156*edge+.606*veins+.712*spots+.28*flash);
  return reflection(h,vec4(c+flash*vec3(.62,.68,.77),opacity));
}
`
export function wings({group,detail,uniforms}){
  const copy=i=>[i%2?1:-1,(i>>1)%2,i>>2,0]
  surface(group,{name:'Mayfly · spotted sails and hind lobes',detail,uniforms,
    columns:detail.pick(58,36,19),rows:detail.pick(29,17,8),copies:reflections(4,copy),transparent:true,
    shape:sail+'vec3 surface(vec2 q){return pane(q,vec2(0.));}',paint:glass})
  surface(group,{name:'Mayfly · amber costa and subcosta',detail,uniforms,
    columns:detail.pick(7,5,4),rows:detail.pick(58,36,19),copies:reflections(8,copy),closed:true,
    shape:sail+`
vec3 surface(vec2 q){
  float s=q.y,v=seat.z*(.143-.069*s);
  float r=(.0094-.0057*s)*(1.-.387*seat.z)*(1.-.37*seat.y)*outAt(.91,1.,s);
  return pane(vec2(s,v),unitAt(turn*q.x)*r);
}
`,paint:light+underWater+`
vec4 paint(Hit h){
  vec3 c=mix(umber(),honey(),.536-.383*h.seat.z);
  return reflection(h,vec4(lacquer(h,c,56.)+.14*uGlow,1.));
}
`})
}
