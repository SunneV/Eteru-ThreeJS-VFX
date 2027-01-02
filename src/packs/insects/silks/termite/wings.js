import {copiesOf,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {light} from '../../cuticle.js'

export const bones=`
uniform vec4 uBase[4],uSpar[4],uChordAxis[4];
uniform vec3 uFilmNormal[4];
`
const sheet=frame+bones+`
vec3 vane(vec2 q,vec2 rim){
  int i=int(seat.x);
  float s=clamp(q.x,0.,1.),v=q.y;
  vec4 a=uBase[i],d=uSpar[i],b=uChordAxis[i];
  float width=(.033+.441*pow(max(.0,sin(s*2.452)),.644)+.067*s)*sqrt(max(.0,1.-pow(s,9.)));
  float chord=width*(.417-.034*cos(6.76*s)-v);
  float cup=.047*sin(v*3.141593)+.011*sin(v*23.+6.713*s);
  float flex=b.w*s*s*(.67+.27*v);
  vec3 p=a.xyz+d.xyz*(s*d.w)+b.xyz*(chord+rim.x);
  p+=uFilmNormal[i]*(width*cup+flex+rim.y);
  p.x*=uDirection;
  return p;
}
`
const smoke=light+bones+`
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y;
  float grain=lattice(vec3(s*104.,v*48.,uPattern));
  float branches=sin((v-.218*s-.267*s*s)*25.131+grain*.19);
  float narrow=ink(branches,.114)*smoothstep(.231,.413,v);
  float edge=max(ink(v,.022),ink(1.-v,.018));
  float sc=ink(v-.083,.012),rs=ink(v-.189+.129*s*s,.015);
  float media=ink(v-.321-.314*s*s,.008)+ink(v-.459-.741*s,.007);
  float crease=smoothstep(.03,.095,s);
  float inked=clamp(.689*edge+sc+rs+.431*narrow+.418*media,0.,1.);
  float light=keyed(h.normal);
  float satin=sky(h.normal,h.view);
  float rim=fresnel(h.normal,h.view,2.);
  float lift=1.-uBase[int(h.seat.x)].w;
  vec3 c=mix(vec3(.094,.046,.026),vec3(.436,.214,.083),.477+.214*grain);
  vec3 mist=vec3(.139,.176,.222)*(.49+.38*light);
  c=mix(c+mist,umber(),.869*inked);
  c*=.481+.683*light+.117*grain;
  c+=mix(vec3(.227,.398,.524),uGlow,.287)*(.381*rim+.263*satin+.093*edge);
  c+=uGlow*(.227*gloss(h.normal,h.view,128.)+.281*(1.-crease));
  float opacity=.713-.196*lift+.327*inked+.087*rim+.089*grain;
  return vec4(c,min(.974,opacity));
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
  float s=q.y,v=seat.y<.5?.083:.189-.129*s*s;
  float r=(.0123-.0076*s)*outAt(.93,1.,s);
  return vane(vec2(s,v),unitAt(turn*q.x)*r);
}
`,paint:light+`
vec4 paint(Hit h){
  vec3 c=mix(umber(),honey(),.186+.078*ink(sin(h.uv.y*41.),.286));
  return vec4(lacquer(h,c,42.),1.);
}
`})
}
