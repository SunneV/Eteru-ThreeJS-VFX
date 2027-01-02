import {copiesOf,surface} from '../../../../core/formKit/parts.js'
import {light} from '../../cuticle.js'
import {transform} from '../anatomy.js'

const sheet=transform+`
vec3 surface(vec2 q){
  float s=clamp(q.x,0.,1.),v=q.y,a=seat.x,rear=seat.y;
  // The frenulum couples both wings. A shared section at one physical
  // radius keeps the orange fan under the forewing throughout the stroke.
  float radius=s*mix(1.,1.245/1.944,rear);
  float phase=uEffort.x-.648*radius+.121*a*uEffort.w-seat.z;
  float speed=cos(phase);
  float rise=.207+uEffort.y*(.911*sin(phase)+.133*a*uEffort.w);
  float sweep=.111+.162*smoothstep(.26,.99,radius)+.213*speed+.046*sin(2.*phase);
  float pitch=.612*cos(phase-.183)+radius*uEffort.z+.079*sin(2.*phase);
  float fore=(.039+.87*pow(max(.0,sin(s*2.61)),.771))*pow(max(.0,1.-s*s*s),.49);
  float fan=(.039+.843*pow(max(.0,sin(s*2.66)),.732))*sqrt(max(.0,1.-pow(s,5.)));
  float chord=mix(fore,fan,rear)*uChord;
  float leading=chord*mix(.321,.178,rear)-.077*s*s;
  float bow=sin(v*3.141593)*(.101-.061*sin(phase))+.0091*sin(v*26.-7.*s);
  float scallop=(.014*sin(s*36.7)+.004*sin(s*57.))*v*v;
  float fanBack=rear*(.172+.471*sin(s*1.916));
  vec3 p=vec3(leading-chord*(v+scallop)-fanBack,chord*bow-.099*rear,1.944*radius*uSpan);
  p.xy=spun(pitch)*p.xy;
  p.yz=spun(-rise)*p.yz;
  p.xz=spun(sweep)*p.xz;
  p+=vec3(.044,.145,.286);
  p.z*=a;
  return world(p);
}
`
const pigment=light+`
uniform vec4 uEffort;
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y,rear=h.seat.y;
  float shade=lattice(vec3(s*26.,v*9.,uPattern));
  float grit=lattice(vec3(s*134.,v*126.,uPattern));
  float vein=ink(sin((v*(5.17+2.848*s)+s*.439)*3.141593),.117);
  float rib=ink(v-.131-.065*sin(s*4.933),.009);
  float rim=smoothstep(.817,.988,v+.028*sin(41.*s));
  float wave=s+.117*v+.037*sin(v*7.59)+.029*shade+.008*sin(41.*v+3.*s);
  float marbling=lattice(vec3(s*44.-v*15.,v*29.,uPattern+.83));
  float ash=smoothstep(.56,.82,marbling+.096*grit);
  float bands=ink(wave-.418,.022)+.58*ink(wave-.473,.009)+.49*ink(wave-.693,.013);
  float border=ink(wave-.729,.021)+.316*ink(wave-.793,.011);
  float spot=bell(length(vec2((s-.567)*38.,(v-.372)*13.)));
  vec3 brown=mix(vec3(.057,.041,.046),vec3(.467,.387,.293),.212+.631*shade+.143*ash);
  brown=mix(brown,vec3(.049,.031,.023),clamp(.758*(bands+border)+spot,0.,1.));
  float pale=ink(wave-.449,.011)+.69*ink(wave-.757,.014);
  float fringeTip=sin(118.*s+2.*grit)*.5+.5;
  brown=mix(brown,vec3(.604,.521,.431),.48*pale+rim*(.34+.31*fringeTip));
  vec3 fan=mix(vec3(.968,.366,.029),vec3(.689,.081,.009),.21+.53*shade+.21*rim);
  fan+=.172*uBody*ash;
  float fringe=smoothstep(.664,.693,wave+.116*v-.071*s);
  fan=mix(fan,vec3(.046,.029,.021),.941*max(rim,fringe));
  float fibres=lattice(vec3(s*186.-v*43.,v*54.,uPattern));
  vec3 c=mix(brown,fan,rear)*(.657+.397*grit+.249*fibres-.248*vein-.276*rib);
  c+=vec3(.149,.107,.079)*vein;
  float sun=keyed(h.normal);
  float edge=fresnel(h.normal,h.view,4.);
  vec3 shine=uGlow*(.074*gloss(h.normal,h.view,13.)+.097*edge);
  c=c*(.559+.635*sun+.161*backlit(h.normal))+shine;
  float speed=abs(cos(uEffort.x-.648*s*mix(1.,1.245/1.944,rear)));
  return vec4(c,h.seat.z>0.?.034+.159*speed:1.);
}
`

export function wings({group,detail,uniforms}){
  const copies=(lag=0)=>copiesOf(4,i=>[[i%2?1:-1,i>>1,lag,0],[0,0,0,0]])
  surface(group,{name:'Sphinx wings · brindled forewings and ochre fans',detail,uniforms,
    columns:detail.pick(68,43,23),rows:detail.pick(37,23,11),shape:sheet,paint:pigment,copies:copies()})
  if(detail.level<2)surface(group,{name:'Fast wing stroke · trailing exposure',detail,uniforms,
    columns:detail.pick(35,21,12),rows:detail.pick(17,11,7),shape:sheet,paint:pigment,copies:copies(.266),
    transparent:true,order:4})
}
