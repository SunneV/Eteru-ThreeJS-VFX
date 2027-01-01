import {surface,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {bodyFrame} from '../armature.js'
import {light} from '../cuticle.js'

const hinge=frame+bodyFrame+`
uniform float uSpan,uGirth;
float down(float phase,float side,float s){
  return uEffort.w*(.478*sin(phase)+.133*cos(phase)*s-.214*side*uEffort.z);
}
`
// Each leathery forewing rolls up from the flank before swinging away.
// Its trailing edge follows a heavier spring than the costal margin.
const cover=hinge+`
vec3 surface(vec2 q){
  float side=seat.x,s=q.x,v=q.y;
  float r=mix(uTools.x,uTools.y,s*s);
  float phase=uEffort.x+.73*uEffort.y*s*s+.26-.28*v+.19*side*uEffort.z;
  float lengthwise=2.337*uSpan*s;
  float width=(.316+.18*sin(s*3.3))*sqrt(max(0.,1.-pow(s,8.)));
  float chord=(.435-v)*width;
  float tilt=mix(1.02,-.31*uEffort.w*cos(phase),r);
  float lift=.047*sin(v*3.14159)+.077*sin(s*3.91)+r*.049*s;
  vec3 p=vec3(-lengthwise,lift+chord*sin(tilt),-chord*cos(tilt));
  p.xy=spun(-r*(.191+down(phase,side,s)))*p.xy;
  p.xz=spun(-r*(1.569+.091*cos(phase)*uEffort.w))*p.xz;
  p+=vec3(.162,.162+.16*r,.146*uGirth+.088*r);
  p.z*=side;
  return world(p);
}
`

// A radial pleat is packed into a strip along the abdomen. Expansion
// propagates out along the costa first, then into the scalloped lobes.
const fan=hinge+`
vec3 surface(vec2 q){
  float s=q.x,v=q.y,side=seat.x;
  float root=side>0.?uTools.z:uTools.w;
  float a=smoothstep(.183*v,1.,root);
  float phase=uEffort.x+uEffort.y*s*s-.431*v*s+.069*side*uEffort.z;
  float ridge=cos(v*turn*10.);
  float radius=(2.18+.341*sin(v*4.1)-.579*v*v+.024*ridge)*s*uSpan;
  float open=a*(1.416-1.189*v+.087*cos(phase)*uEffort.w);
  float fold=(.02+.039*(1.-a))*ridge;
  float curl=(fold+.081*sin(v*3.14)+.149*(.21-v)*uEffort.w*cos(phase))*s;
  vec3 p=vec3(-radius,curl+.036*sin(s*3.14),(.056-.12*v)*(1.-a));
  p.xy=spun(-a*(.195+down(phase,side,s)*(1.-.9*v)))*p.xy;
  p.xz=spun(-open)*p.xz;
  p+=vec3(-.059,.194+.082*a,.181*uGirth+.08*a);
  p.z*=side;
  return world(p);
}
`
const casePaint=light+`
uniform float uStripe;
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y;
  float noise=lattice(vec3(s*44.,v*9.,uPattern));
  float grain=lattice(vec3(s*144.,v*47.,uPattern));
  float row=s-.056*v+.082*(noise-.51)+uStripe;
  float bars=max(ink(row-.242,.083),max(ink(row-.529,.069),ink(row-.801,.042)));
  float lane=v+.112*s+.111*sin(7.*s+.37*v);
  float costa=ink(lane-.224,.019);
  float mesh=ink(fract(lane*9.)-.5,.064);
  float bridges=ink(fract(s*30.+.41*sin(v*13.)+.114*noise)-.5,.063);
  float rim=ink(min(v,1.-v),.034);
  float strake=smoothstep(.137,.34,s)*ink(v-.508-.096*sin(6.7*s),.024);
  vec3 moss=mix(vec3(.136,.218,.048),vec3(.69,.544,.157),noise);
  vec3 dye=mix(moss,vec3(.033,.023,.014),bars*(.84+.12*grain));
  dye*=.75+.426*grain-.432*mesh-.223*bridges;
  dye+=vec3(.294,.249,.066)*(.927*costa+.583*rim+.42*strake+.437*ink(v-.814,.013));
  return vec4(lacquer(h,dye,83.),1.);
}
`
const fanPaint=light+`
uniform float uStripe;
uniform vec4 uTools;
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y;
  float fan=h.seat.x>0.?uTools.z:uTools.w;
  float sector=10.*v,arc=fract(sector)-.5;
  float x=s+.051*sin(4.7*v+.104)+.032*sin(9.*v)+uStripe;
  float edge=ink(x-.808,.091+.027*sin(v*13.));
  float inner=ink(abs(arc),.048-.031*s);
  float divide=ink(abs(fract(2.*sector+.021*sin(14.*s))-.5),.034)*smoothstep(.42,.808,s);
  float wires=ink(abs(fract(s*16.+.61*abs(arc)+.127*sin(34.*v))-.5),.057)*smoothstep(.28,.92,s);
  float lip=ink(1.-s,.012);
  float glimmer=sky(h.normal,h.view),key=keyed(h.normal);
  float rim=fresnel(h.normal,h.view,2.1);
  vec3 iris=.5+.5*cos(turn*(dot(h.view,h.normal)+.237*s+.183*v)+vec3(3.2,1.81,.18));
  vec3 dye=mix(uBody*1.126,vec3(.043,.266,.951),smoothstep(.16,.76,s));
  dye+=.173*iris+.253*rim*vec3(.513,.821,1.);
  dye=mix(dye,vec3(.577,.631,.602),smoothstep(.818,.936,x));
  dye*=.671+.317*key+.076*cos(sector*turn);
  dye=mix(dye,vec3(.026,.021,.047)+.086*iris,edge);
  float vein=max(inner,max(lip,.74*divide));
  dye=mix(dye,vec3(.025,.073,.131),.811*vein+.176*wires);
  dye+=vec3(.47,.619,.712)*(.36*glimmer+.304*gloss(h.normal,h.view,77.));
  dye+=vec3(.235,.413,.493)*ink(abs(arc+.062),.024);
  float a=mix(.694,.197,smoothstep(.78,.956,x))+.39*edge+.37*vein+.174*wires;
  return vec4(dye,min(.97,a)*smoothstep(.031,.307,fan));
}
`

export function wings({group,detail,uniforms}){
  const copies=copiesOf(2,i=>[[i?1:-1,0,0,0],[0,0,0,0]])
  surface(group,{name:'Tegmina · paired forewings with three bands',
    detail,uniforms,copies,shape:cover,paint:casePaint,columns:detail.pick(68,39,23),rows:detail.pick(19,13,7)})
  surface(group,{name:'Hindwings · corrugated blue fans with charcoal margins',
    detail,uniforms,copies,shape:fan,paint:fanPaint,columns:detail.pick(57,37,18),rows:detail.pick(70,40,20),
    transparent:true,order:4})
}
