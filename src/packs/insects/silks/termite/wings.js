import {copiesOf,surface} from '../../../../core/formKit/parts.js'
import {bones} from './hinges.js'
import {level} from './soil.js'
import {light} from '../../cuticle.js'
import {soil} from './score.js'

// Costal vein and radial sector share these coordinates with their relief.
// They never cross. The finer forks open behind the radial sector.
const veins=`
float costa(float s){return .064+.032*s;}
float radial(float s){return .191-.071*s*s;}
`
const sheet=level+bones+veins+`
vec3 vane(vec2 q,vec2 rim){
  int i=int(seat.x);
  float s=clamp(q.x,0.,1.),v=q.y;
  vec4 a=uBase[i],d=uSpar[i],b=uChordAxis[i];
  vec3 arc=uFilmArc[i];
  float lobe=sin(3.141593*s),edge=sin(3.141593*v);
  float width=(.036+.425*pow(max(.0,sin(s*2.452)),.644)+.071*s)*sqrt(max(.0,1.-pow(s,9.)));
  float chord=width*(.371-.057*cos(5.41*s)-v);
  float fold=.022*sin(v*19.7-6.1*s+arc.z)*edge;
  float cup=width*(.124*edge+fold+.023*sin(11.*s+arc.z)*v);
  // A stiff leading spar drives a flexible trailing edge. The wave turns
  // with the wing, persisting for a fraction of a stroke after reversal.
  float twist=arc.x*s*(1.32-.32*s);
  float flex=b.w*s*s*(.42+.87*v)+arc.y*lobe*(.83+.31*v);
  flex+=a.w*lobe*(.031*sin(4.7*s+float(i))+.026*v);
  vec3 p=a.xyz+d.xyz*(s*d.w)+b.xyz*(chord*cos(twist)+rim.x);
  p+=uFilmNormal[i]*(cup+flex-chord*sin(twist)+rim.y);
  if(p.y<${soil}+.136){
    p.y=max(terrain(p.xz)+.006,p.y);
  }
  p.x*=uDirection;
  return p;
}
`
// Suppress subpixel branch contrast as the wing turns edge-on.
const smoke=light+bones+veins+`
float thread(float d,float radius){
  return ink(d,radius)*min(1.,1.35*radius/max(fwidth(d),.001));
}
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y;
  float grain=lattice(vec3(s*126.,v*54.,uPattern+.67*h.seat.x));
  float r=radial(s);
  float trunk=.308+.104*s+.218*s*s;
  float arch=.464+.212*s+.457*s*s;
  float bars=max(thread(v-costa(s),.013),thread(v-r,.015));
  float outline=max(thread(v,.024),thread(1.-v,.016));
  float media=max(thread(v-trunk,.016),thread(v-arch,.016));
  float split=thread(v-trunk+.338*(s-.476),.008)*smoothstep(.467,.494,s);
  float lower=v-arch;
  float position=s-.342*lower-.047*lower*lower;
  float ray=position*6.66+.017*sin(17.*s+grain);
  float branches=thread(fract(ray+.5)-.5,.072)*smoothstep(.0,.034,lower);
  float vein=max(max(media,.92*split),.97*branches);
  float seam=thread(s-.051-.011*v,.006)*.86;
  float border=max(max(outline,bars),seam);
  float glint=gloss(h.normal,h.view,92.),key=keyed(h.normal);
  float rim=fresnel(h.normal,h.view,2.4);
  float angle=abs(dot(h.view,h.normal));
  float tint=.5+.5*cos(9.1*angle+3.6*s-2.7*v+uPattern);
  vec3 frost=mix(vec3(.201,.452,.579),vec3(.454,.334,.574),tint);
  vec3 amber=mix(vec3(.118,.067,.039),vec3(.41,.211,.085),s*.33+.37*grain);
  vec3 film=mix(amber,frost,.31+.34*rim+.18*tint)*(.48+.82*key);
  film+=frost*(.26*sky(h.normal,h.view)+.52*rim);
  vec3 line=mix(umber(),honey(),.16+.19*key);
  film=mix(film,line,clamp(.65*vein+.8*border,0.,1.));
  film+=uGlow*(.72*glint+.302*border*(.49+.51*key)+(.28+.26*rim)*vein);
  film+=vec3(.56,.73,.92)*(.41+.48*rim)*thread(v-r-.024,.016);
  float opacity=.191+.095*grain+.174*rim+.424*vein+.414*border+.41*glint;
  return vec4(film,min(.926,opacity));
}
`

export function wings({group,detail,uniforms}){
  const copy=i=>[[i%4,i>>2,0,0],[0,0,0,0]]
  surface(group,{name:'Four equal wings · smoke and amber',detail,uniforms,transparent:true,
    columns:detail.pick(74,49,26),rows:detail.pick(34,21,10),copies:copiesOf(4,copy),
    shape:sheet+'vec3 surface(vec2 q){return vane(q,vec2(0.));}',paint:smoke})
  surface(group,{name:'Leading margins · dark subcosta and radial sector',detail,uniforms,
    columns:detail.pick(7,5,4),rows:detail.pick(74,49,26),copies:copiesOf(8,copy),closed:true,
    shape:sheet+`
vec3 surface(vec2 q){
  float s=q.y,v=seat.y<.5?costa(s):radial(s);
  float r=(.0119-.0083*s)*outAt(.93,1.,s);
  return vane(vec2(s,v),unitAt(turn*q.x)*r);
}
`,paint:light+`
vec4 paint(Hit h){
  vec3 c=mix(umber(),honey(),.194+.079*ink(sin(h.uv.y*41.),.286));
  return vec4(lacquer(h,c,67.)+uGlow*.16*gloss(h.normal,h.view,43.),1.);
}
`})
}
