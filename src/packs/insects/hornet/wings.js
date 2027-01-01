import {surface} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {light} from '../cuticle.js'
import {venation} from '../venation.js'
import {images,reflection,reflected} from './mirror.js'

// The radial spar arrives first. A shared chord carries the smaller
// hindwing. At rest the forewing creases lengthwise over the flank.
const shape=frame+reflection+`
uniform float uSpan;
uniform vec4 uPerch;
vec3 surface(vec2 q){
  float side=seat.x,hind=seat.y,fold=uPerch.w;
  float root=clamp(q.x,0.,1.),s=root*mix(1.,.684,hind);
  float tip=sqrt(max(.0,1.-s*s*s*s*s*s));
  float web=sqrt(max(0.,1.-root*root*root*root));
  float chord=mix(q.y*min(1.,web*5.),1.+.334*q.y*web,hind);
  float width=(.132+.517*pow(max(0.,sin(2.346*s)),.77))*tip;
  float span=s*2.159*uSpan;
  float work=uEffort.w;
  float beat=uEffort.x+uEffort.y*(s*s+.321*s*chord)+.116*uEffort.z*side;
  float stroke=sin(beat-.209*cos(beat));
  float press=.528*cos(beat)+.133*sin(beat*2.);
  float crease=max(0.,chord-.351)*width,angle=1.99*fold;
  float rib=.162+.091*s-.134*s*s-.271*(1.-tip);
  float x=rib-width*chord+crease*(1.-cos(angle));
  float y=.052*width*sin(chord*3.141593)+.115*sin(3.141593*s)*work*cos(beat);
  y+=-.36*crease*sin(angle)-.011*hind;
  vec3 p=vec3(x,y,span);
  p.xy=spun(press*(.231+.711*s)*work)*p.xy;
  float raise=mix(.5+.546*stroke*min(1.09,work)+side*uEffort.z*.324,-.063,fold);
  float sweep=mix(.287+.319*cos(beat)*work,1.399,fold);
  p.yz=spun(-raise)*p.yz;
  p.xz=spun(sweep)*p.xz;
  p+=vec3(.09,.258+.048*fold,.233+.097*fold+.104*chord*s*work);
  p.z*=side;
  return mirrorPoint(world(p));
}
`

const amber=light+venation+reflected+`
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y,hind=h.seat.y;
  vec3 n=h.normal,eye=h.view;
  float slope=abs(dot(n,eye));
  float grain=lattice(vec3(h.uv*vec2(69.,18.),uPattern));
  float stripe=sin(53.*s-12.*v+7.*slope);
  float membrane=sin(159.*v+25.7*s+3.46*grain+1.23*sin(s*36.));
  float shift=.19*s+.26*v+.82*slope+.034*grain+.029*stripe+.012*membrane;
  vec3 spectrum=.5+.5*cos(turn*(vec3(.23,.621,.811)+shift));
  float beam=gloss(n,eye,117.)+.461*sky(n,eye);
  float sun=keyed(n),edge=1.-slope;
  vec3 honeycomb=mix(vec3(.33,.041,.002),vec3(.981,.546,.121),.47+.51*sun);
  vec3 bronze=mix(honeycomb,vec3(.66,.728,.84)*spectrum,.096+.33*s+.092*grain);
  float rib=ink(min(v,1.-v),.013+.023*(1.-v)*(1.-s));
  vec2 veinUV=vec2(s*(.966+.034*s),v+.108*s*sin(3.14*v));
  float vein=cells(veinUV,hind);
  float line=ink(vein,.0155-.0083*s);
  float relief=ink(vein-(.024-.01*s),.0064);
  float crease=ink(abs(v-.351)-.006,.012);
  float panel=ink(vein-.051-.012*sin(s*18.),.015);
  float node=1.-smoothstep(.72,1.04,length((h.uv-vec2(.65,.044))*vec2(19.,14.)));
  float skeleton=max(node,max(line,rib));
  vec3 gold=mix(umber(),uBody,.055+.067*sun);
  vec3 c=mix(bronze,gold,skeleton);
  c*=.93+.057*membrane+.109*grain-.079*panel;
  c+=mix(vec3(.63,.874,1.),uGlow,.659)*(.411*relief+.416*rib+.107*crease)*sun;
  c+=vec3(.986,.94,.879)*beam*(.62+.37*edge)+.036*stripe*uGlow;
  float alpha=.265+.112*sun+.14*edge+.083*grain+.556*skeleton+.256*beam+.119*relief;
  return finishImage(h,vec4(c,min(.961,alpha)));
}
`

export function wings({group,detail,uniforms}){
  return surface(group,{name:'Hornet · amber membranes, radial spar and longitudinal fold',uniforms,detail,
    shape,paint:amber,copies:images(4,i=>[i%2?1:-1,i>>1,0,0]),
    columns:detail.pick(51,34,19),rows:detail.pick(21,14,9),transparent:true,order:3})
}
