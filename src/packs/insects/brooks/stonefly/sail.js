import {copiesOf,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {bodyFrame} from '../../armature.js'
import {light} from '../../cuticle.js'
import {mirror,reflectLight} from '../current.js'

// The leading spar and the folded anal fan occupy the same curved sheet.
// Lift rotates about a stationary socket. The camber towards the head
// follows pressure, while twist near the tip follows hinge velocity.
const ribs=`
float radiusAt(float s){return .124+.041*sin(s*3.114)+.073*s*s;}
float medianAt(float s){return .337+.121*s-.051*sin(4.09*s);}
`
const sail=frame+bodyFrame+mirror+ribs+`
uniform vec4 uSail;
vec3 wing(float u,float v,vec2 rim){
  float s=clamp(u,0.,1.);
  float side=seat.x,hind=seat.y;
  float lift=mix(uSail.x,uSail.y,hind);
  float tip=sqrt(max(.0,1.-s*s*s*s*s*s));
  float width=(.034+.368*(1.-exp(-5.3*s))+.071*sin(2.42*s))*tip;
  float fan=hind*.238*bell((s-.378)*3.19)*(1.-exp(-11.*s));
  width=(width+fan)*mix(.546-.199*hind,1.,lift);
  float pleats=.009*sin(18.64*v+1.47*s);
  pleats+=hind*.018*(1.-.53*lift)*sin(36.42*v)*smoothstep(.431,.911,v);
  float gust=sin(9.71*uTools.w-3.63*s-1.42*v+.52*side+uPattern);
  float load=uSail.w*(.83+.146*gust);
  float belly=(.089+.221*load)*sin(v*3.141593);
  float bow=width*(pleats+belly)+uSail.z*s*s*(.21+.46*v);
  bow+=s*load*(.069*gust*v*v+.059*sin(s*3.141593));
  float chord=(.424-v)*width;
  vec3 p=vec3(-s*seat.z,bow+rim.x,chord+rim.y);
  p.yz=spun(-.26+.174*lift+.146*lift*s+load*.139*s*gust)*p.yz;
  p.xy=spun(-(-.079+lift*(1.407-.157*hind)+uSail.z*.39*s))*p.xy;
  p.yz=spun(lift*(.357+.173*hind)+.065*side*uTools.y)*p.yz;
  p.z+=.127+(.054*lift-.076)*s;
  p.z*=side;
  p.x+=.093-.219*hind;
  p.y+=.171-.026*hind;
  p=world(p);
  vec3 unused=vec3(.0);
  reflectBody(p,unused);
  return p;
}
`
const spar=sail+`
vec3 surface(vec2 q){
  float s=q.y,vein=trait.y;
  float v=vein<.5?.012:vein<1.5?radiusAt(s):medianAt(s);
  float width=(.0094-.0022*vein)*(1.12-.63*s)*(1.-smoothstep(.946,1.,s));
  return wing(s,v,width*unitAt(q.x*turn));
}
`

// A capniid's broad open cells have few crossveins. A separate set of
// narrow, radiating folds appears only on the trailing hindwing.
const branches=ribs+`
float struts(float s,float v,float hind){
  float r=radiusAt(s),m=medianAt(s);
  float cut=1.-smoothstep(.743,.947,s);
  float vein=max(ink(v-r,.019),ink(v-m,.014));
  vein=max(vein,ink(v-r*smoothstep(.29,.727,s)*.4,.011)*cut);
  float fork=r+(1.-r)*smoothstep(.542,1.14,s)*.313;
  vein=max(vein,ink(v-fork,.013)*smoothstep(.537,.561,s));
  float cubitus=.535+.29*s*s+.052*sin(4.521*s);
  vein=max(vein,ink(v-cubitus,.013));
  vein=max(vein,ink(v-m-.309*smoothstep(.467,1.163,s),.012)*smoothstep(.428,.465,s));
  float radial=ink(v-.349-.814*s,.011)*cut;
  float arc=ink(v-.418-1.42*s,.012)*cut;
  vein=max(vein,max(radial,arc));
  float crossBars=ink(s-.473+.113*v,.005)+ink(s-.712+.119*v,.005);
  crossBars+=ink(s-.824-.04*v,.006)*(1.-smoothstep(.25,.275,v));
  vein=max(vein,crossBars*smoothstep(.034,.063,v)*(1.-smoothstep(cubitus,cubitus+.036,v)));
  float rays=abs(fract(4.913*v-1.92*s+.239)-.5);
  vein=max(vein,hind*ink(rays,.045)*smoothstep(.621,.732,v)*cut);
  return min(1.,max(vein,ink(v-1.,.017)));
}
`

const film=light+reflectLight+branches+`
uniform vec4 uSail;
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y;
  vec3 n=h.normal,eye=h.view;
  float net=struts(s,v,h.seat.y);
  float grain=lattice(vec3(h.uv*vec2(136.,49.),uPattern));
  float edge=fresnel(n,eye,2.4);
  float shine=gloss(n,eye,85.)+.24*gloss(n,eye,24.);
  float slope=abs(dot(n,eye));
  float hue=s*.269+v*.193+slope*.721+.037*grain+.024*sin(26.*s-12.*v);
  vec3 spectrum=.5+.5*cos(turn*(vec3(.02,.288,.627)+hue));
  float sun=mix(uSail.x,uSail.y,h.seat.y)*(.526+.474*keyed(n));
  vec3 bronze=mix(vec3(.149,.079,.04),vec3(.372,.415,.452),s);
  vec3 c=bronze*.634+.249*spectrum*(.527+keyed(n));
  c+=mix(vec3(.639,.348,.113),uGlow,.384)*sun*(.184+.123*s);
  float fold=ink(v-medianAt(s)+.039,.014);
  c+=vec3(.114,.351,.464)*fold*(.58+edge);
  c+=mix(vec3(.168,.336,.601),uGlow,.341)*(.336*edge+.173*grain);
  c=mix(c,vec3(.046,.029,.026)+.106*uGlow*keyed(n),net);
  c+=vec3(.713,.894,1.)*shine*(.578-.388*net);
  float alpha=.279+.254*edge+.468*net+.139*grain+.335*shine+.064*sun;
  return finishBody(h,vec4(c,min(.98,alpha)));
}
`
const tint=light+reflectLight+`
vec4 paint(Hit h){
  vec3 bronze=mix(vec3(.207,.091,.029),vec3(.053,.035,.038),h.uv.y);
  vec3 c=lacquer(h,bronze,93.)+vec3(.034,.081,.11)*sky(h.normal,h.view);
  c+=uGlow*.279*(1.-step(.5,h.trait.y))*backlit(h.normal);
  return finishBody(h,vec4(c,1.));
}
`

export function wings({group,detail,own,uniforms}){
  const copy=i=>{
    const side=i%2?1:-1,hind=(i>>1)%2
    const length=(1.007-.214*hind)*own.span
    return [[side,hind,length,0],[(i>>2)%2,i>>3,0,0]]
  }
  surface(group,{name:'Sail · raised leading edges, radius and media',detail,uniforms,
    columns:detail.pick(6,5,4),rows:detail.pick(33,22,12),shape:spar,paint:tint,
    copies:copiesOf(24,copy),closed:true})
  surface(group,{name:'Sail · four pleated membranes catching the wind',detail,uniforms,
    columns:detail.pick(55,34,18),rows:detail.pick(27,16,8),copies:copiesOf(8,copy),
    shape:sail+'vec3 surface(vec2 q){return wing(q.x,q.y,vec2(0.));}',paint:film,transparent:true,order:3})
}
