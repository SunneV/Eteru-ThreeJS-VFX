import {surface} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {light} from '../cuticle.js'
import {veins} from '../hymenoptera/veins.js'
import {images,reflection,reflected} from './mirror.js'
import {foil} from '../hymenoptera/foil.js'
import {dimensions} from '../hymenoptera/planform.js'

const membrane=frame+reflection+foil(true)
const hover=frame+reflection+foil(true,true)

function film(custom){
  return light+veins+reflected+`${custom?'uniform float uMark;uniform vec4 uWatch;':''}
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
  ${custom?`vec3 smoke=mix(vec3(.053,.072,.113),vec3(.409,.284,.221),sun);
  vec3 ice=mix(vec3(.102,.242,.287),vec3(.624,.811,.907),sun);
  float grey=uMark<.5?.661:uMark<1.5?.37:.469;
  bronze=mix(bronze,uMark<.5?smoke:ice,grey);
  bronze+=spectrum*vec3(.089,.122,.138)*s;
  if(uMark<.5)bronze*=vec3(.896,.859,.932);
  `:''}float rib=ink(min(v,1.-v),.013+.023*(1.-v)*(1.-s));
  vec2 bars=network(h.uv,hind);
  float vein=min(.843*bars.x,1.226*bars.y);
  float line=ink(vein,.0155-.0083*s);
  float relief=ink(vein-(.024-.01*s),.0064);
  float crease=(1.-hind)*ink(abs(v-(.498+.093*(1.-s)))-.006,.012);
  float panel=ink(vein-.051-.012*sin(s*18.),.015);
  float node=stigma(h.uv,hind);
  float skeleton=max(node,max(line,rib));
  vec3 gold=mix(umber(),uBody,.055+.067*sun);
  // The tinted glass peaks just aft of the spar. Keep the dark
  // pterostigma and the vein network visible through the highlight.
  float band=bell((s-.274-.423*slope+.156*v-.034*grain)*6.73);
  bronze+=mix(vec3(.303,.121,.023),vec3(.113,.276,.387),edge)*band;
  vec3 c=mix(bronze,gold,skeleton);
  c*=.93+.057*membrane+.109*grain-.079*panel;
  c+=mix(vec3(.63,.874,1.),uGlow,.659)*(.485*relief+.551*rib+.138*crease)*(.162+.838*sun);
  c+=vec3(.986,.94,.879)*beam*(.56+.31*edge)*(1.-.53*line)+.036*stripe*uGlow;
  float alpha=.265+.112*sun+.14*edge+.083*grain+.556*skeleton+.256*beam+.119*relief;
  float closed=uPair.x*${custom?'(uMark<.5?.743:uMark<1.5?1.:.866)':'.679'};
  vec3 folded=mix(.457*bronze,.371*gold,skeleton)+.073*sun*relief+.04*beam;
  folded+=mix(vec3(.157,.081,.013),vec3(.151,.236,.297),edge)*(.87*rib+.62*crease);
  c=mix(c,folded,closed);
  alpha=mix(alpha,.174+.218*skeleton+.111*edge+.086*crease,closed);
  c+=microtrichia(h.uv,hind,uGlow)*(.893-.542*closed);
  ${custom?`// In head-on station keeping the sun crosses both foils together.
  // Ground bounce softens the transition onto the unlit underside.
  float hover=uWatch.w;
  c+=vec3(.069,.084,.104)*hover*(1.-sun);
  c*=1.-.271*hover*sun;
  alpha*=1.-.116*hover*sun;
  `:''}return finishImage(h,vec4(c,min(.961,alpha)));
}
`
}
const amber=film(false),smoked=film(true)

export function wings(s,study){
  const {group,detail}=s,shape=study?hover:membrane,uniforms=dimensions(s)
  return surface(group,{name:study?'Coupled wings with longitudinal fold':'Hornet · amber membranes, radial spar and longitudinal fold',uniforms,detail,
    shape,paint:study?smoked:amber,copies:images(4,i=>[i%2?1:-1,i>>1,0,0]),
    columns:detail.pick(51,33,18),rows:detail.pick(21,14,9),transparent:true,order:3})
}
