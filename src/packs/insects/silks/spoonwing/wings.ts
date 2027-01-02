import {surface,copiesOf} from '../../../../core/formKit/parts.js'
import {transform} from '../anatomy.js'
import {light} from '../../cuticle.js'

// The gold crossbars run through the same warped coordinates as the cells.
// This keeps their broken edges attached to the raised radial veins.
const wing=transform+`
uniform vec4 uBed;
vec3 vane(vec2 q,vec2 lip){
  float s=clamp(q.x,0.,1.),v=q.y;
  float a=seat.x,power=uEffort.y,phase=uEffort.x-.721*s+.207*a*uEffort.w;
  float set=bell((uT-uHit+.206+.034*a)*8.72);
  float balance=sin(3.43*uT+.618*a+uPattern);
  float rest=uTools.x*(.082*balance+.067*sin(5.42*uT+1.714*a)+.414*set);
  float flap=.341+rest+.036*sin(4.83*uT+a)+power*(.137+.91*sin(phase)+.169*a*uEffort.w);
  float room=uBed.w+a*uEffort.w-flap;
  flap+=.5*(room+sqrt(room*room+.0064));
  float pitch=power*.489*cos(phase-.317)+uEffort.z*s+.148*rest;
  float sweep=-.191+.213*s-.149*uTools.x+.18*cos(phase)*power;
  float roundTop=sqrt(max(.0,1.-pow(s,5.3)));
  float chord=(.058+.768*pow(max(0.,sin(s*2.293)),.761)+.09*s)*roundTop*uChord;
  float edge=chord*(.547-.126*s)-.071*s*s;
  float fold=(.09-.046*power*sin(phase))*sin(3.14159*v)+.009*sin(v*35.-s*11.74)+.004*sin(v*71.);
  fold+=s*s*v*(.051*rest+.076*power*cos(phase-.783));
  vec3 p=vec3(edge-v*chord,fold*chord,2.067*uSpan*s);
  p.xy=spun(pitch)*(p.xy+lip);
  p.yz=spun(-flap)*p.yz;
  p.xz=spun(sweep)*p.xz;
  p+=vec3(.059,.09,.121);
  p.z*=a;
  return world(p);
}
`
const lace=light+`
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y;
  float bend=v*.081*sin(7.*s)-.035*sin(v*13.+s*11.);
  float grain=lattice(vec3(s*65.,v*29.,uPattern));
  float stem=.19+.032*sin(3.*s);
  float fork=v*(8.1+3.4*s)+.21*sin(s*9.41+v*1.35);
  float row=floor(fork);
  float section=s*24.-v*(2.18+v*1.74)+.341*sin(row*2.73)+.25*grain;
  float rails=ink(sin(fork*3.141593),.125);
  float steps=ink(sin(section*3.141593),.104);
  float rim=max(ink(v,.021),ink(v-1.,.017));
  float edge=ink(v-stem,.0098);
  float roots=ink(v-mix(.31,.679,s),.009)+ink(v-.489-.328*s*s,.009);
  float net=max(max(rails,steps),max(edge,min(1.,roots)));
  float band=s+.046*grain+.191*(v-.5)*cos(8.44*s)+bend*.496;
  float blotch=ink(band-.333,.061)+ink(band-.691,.078)+ink(band-.862,.031);
  float spots=ink(sin((s*9.31-v*.3)*3.14159),.726)*smoothstep(.633,.933,v);
  float tip=ink(v-.021,.157)*ink(s-.881,.088);
  float black=clamp(blotch+spots+tip+.64*rim+.29*net,0.,1.);
  float clear=ink(v-.463,.276)*smoothstep(.081,.266,s)*(1.-blotch);
  float skyward=keyed(h.normal);
  vec3 gold=mix(uBody,uGlow,.36+.17*grain);
  vec3 c=mix(gold,vec3(.019,.007,.013),black);
  c=mix(c,vec3(.013,.005,.009),.74*net);
  float gleam=gloss(h.normal,h.view,42.)+.199*sky(h.normal,h.view);
  c*=.417+.763*skyward+.153*grain;
  float enamel=smoothstep(.43,.88,grain)*fresnel(h.normal,h.view,2.4);
  c+=vec3(.271,.287,.32)*gleam+.108*net*gold*grain+.151*uGlow*rim;
  c+=vec3(.231,.151,.057)*roots*(.43+.547*skyward);
  c+=mix(vec3(.084,.129,.217),gold*.231,grain)*enamel;
  return vec4(c,clamp(.809-.496*clear+.43*black+.42*net,.29,.994));
}
`

export function wings({detail,group,uniforms}){
  const copy=i=>[[i%2?1:-1,i>>1,0,0],[0,0,0,0]]
  surface(group,{name:'Forewings · fenestrated gold and ink',detail,uniforms,
    columns:detail.pick(74,49,26),rows:detail.pick(41,24,12),copies:copiesOf(2,copy),
    transparent:true,shape:wing+'vec3 surface(vec2 q){return vane(q,vec2(0.));}',paint:lace})
  surface(group,{name:'Forewing spars · costa, radius and cubitus',detail,uniforms,
    columns:detail.pick(7,5,4),rows:detail.pick(74,49,26),copies:copiesOf(6,copy),closed:true,
    shape:wing+`
vec3 surface(vec2 q){
  float s=q.y,v=seat.y<.5?.012:seat.y<1.5?.19+.032*sin(3.*s):mix(.31,.679,s);
  float r=(.011-.006*s)*(1.-.181*seat.y)*outAt(.91,1.,s);
  return vane(vec2(s,v),unitAt(turn*q.x)*r);
}
`,paint:light+`
vec4 paint(Hit h){
  vec3 c=mix(umber(),honey(),.133+.419*ink(sin(h.uv.y*44.),.61));
  return vec4(lacquer(h,c,51.),1.);
}
`})
}
