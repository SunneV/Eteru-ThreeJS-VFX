import {copiesOf,surface} from '../../../../core/formKit/parts.js'
import {light} from '../../cuticle.js'
import {transform} from '../anatomy.js'

const sheet=transform+`
vec3 surface(vec2 q){
  float s=clamp(q.x,0.,1.),v=q.y,a=seat.x,rear=seat.y;
  float phase=uEffort.x-.47*s-.216*rear+.121*a*uEffort.w-seat.z;
  float rise=.192+uEffort.y*(.926*sin(phase)+.129*a*uEffort.w);
  float sweep=.111+.511*rear+.149*smoothstep(.26,.99,s)+.161*cos(phase);
  float pitch=.573*cos(phase-.217)+s*uEffort.z;
  float fore=(.039+.87*pow(max(.0,sin(s*2.61)),.771))*pow(max(.0,1.-s*s*s),.49);
  float fan=(.039+.843*pow(max(.0,sin(s*2.66)),.732))*sqrt(max(.0,1.-pow(s,5.)));
  float chord=mix(fore,fan,rear)*uChord;
  float leading=chord*mix(.321,.178,rear)-.077*s*s;
  float bow=sin(v*3.141593)*(.081-.042*sin(phase))+.0081*sin(v*26.-7.*s);
  float scallop=(.014*sin(s*36.7)+.004*sin(s*57.))*v*v;
  vec3 p=vec3(leading-chord*(v+scallop),chord*bow,mix(1.944,1.245,rear)*s*uSpan);
  p.xy=spun(pitch)*p.xy;
  p.yz=spun(-rise)*p.yz;
  p.xz=spun(sweep)*p.xz;
  p+=mix(vec3(.044,.145,.286),vec3(-.14,.082,.268),rear);
  p.z*=a;
  return world(p);
}
`
const pigment=light+`
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y,rear=h.seat.y;
  float shade=lattice(vec3(s*26.,v*9.,uPattern));
  float grit=lattice(vec3(s*134.,v*126.,uPattern));
  float vein=ink(sin((v*(5.17+2.848*s)+s*.439)*3.141593),.117);
  float rib=ink(v-.131-.065*sin(s*4.933),.009);
  float rim=smoothstep(.817,.988,v+.028*sin(41.*s));
  float wave=s+.117*v+.037*sin(v*7.59)+.021*shade;
  float bands=ink(wave-.418,.022)+.58*ink(wave-.473,.009)+.49*ink(wave-.693,.013);
  float border=ink(wave-.729,.021)+.316*ink(wave-.793,.011);
  float spot=bell(length(vec2((s-.567)*38.,(v-.372)*13.)));
  vec3 brown=mix(vec3(.089,.057,.046),vec3(.424,.359,.283),.412+.496*shade);
  brown=mix(brown,vec3(.049,.031,.023),clamp(.758*(bands+border)+spot,0.,1.));
  brown=mix(brown,vec3(.502,.41,.327),.764*rim);
  vec3 fan=mix(uBody,vec3(.937,.174,.017),.332+.345*shade);
  float fringe=smoothstep(.664,.693,wave+.116*v-.071*s);
  fan=mix(fan,vec3(.046,.029,.021),.941*max(rim,fringe));
  float fibres=lattice(vec3(s*186.-v*43.,v*54.,uPattern));
  vec3 c=mix(brown,fan,rear)*(.657+.397*grit+.249*fibres-.248*vein-.276*rib);
  c+=vec3(.149,.107,.079)*vein;
  float sun=keyed(h.normal);
  float edge=fresnel(h.normal,h.view,4.);
  vec3 shine=uGlow*(.074*gloss(h.normal,h.view,13.)+.097*edge);
  c=c*(.559+.635*sun+.161*backlit(h.normal))+shine;
  return vec4(c,h.seat.z>.0?.149:1.);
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
