import {surface,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {bodyFrame} from '../armature.js'
import {light} from '../cuticle.js'

const hinge=frame+bodyFrame+`
uniform float uSpan,uGirth;
float stroke(float phase,float side,float s){
  return uEffort.w*(.513*sin(phase-.113*cos(phase))+.077*cos(phase)*s-.19*side*uEffort.z);
}
`
// Each leathery forewing rolls up from the flank before swinging away.
// Its trailing edge follows a heavier spring than the costal margin.
const cover=hinge+`
vec3 surface(vec2 q){
  float side=seat.x,s=q.x,v=q.y;
  float r=mix(uTools.x,uTools.y,.64*s*s);
  float phase=uEffort.x+.79*uEffort.y*s*s-.357+.136*(v-.5)+.19*side*uEffort.z;
  float lengthwise=2.368*uSpan*s;
  float cuff=smoothstep(.0,.137,s),end=sqrt(max(.002,1.-pow(s,8.)));
  float curve=1.536*v;
  float roof=.089-.169*s-(.253+.017*s)*(1.-cos(curve))*end;
  float notch=.024*bell((s-.198)*7.71);
  float flank=mix(.031,.006+(.353-.107*s-notch)*sin(curve),end)-.184;
  float width=(.344+.162*sin(s*3.31))*end;
  float chord=(v-.489)*width;
  float pitch=(.395-.229*s)*uEffort.w*cos(phase);
  float bow=.079+.034*uEffort.w*cos(phase-.61);
  float camber=bow*width*sin(v*3.14159)+.073*sin(s*3.91);
  vec3 p=vec3(-lengthwise,mix(roof,camber+chord*sin(pitch),r)*cuff,
    mix(flank*uGirth,chord*cos(pitch),r)*cuff);
  float rise=.224+.92*stroke(phase,side,s);
  p.xy=spun(-r*rise-.147*sin(r*3.14159))*p.xy;
  p.xz=spun(-r*(1.615+.045*cos(phase)*uEffort.w))*p.xz;
  p+=vec3(-.081,.316,.184*uGirth);
  p.z*=side;
  return world(p);
}
`

// The remigium leads the fan. A taut trailing edge cups the radial
// veins on the downstroke. On recovery they concertina together again
// (Walker et al., J. R. Soc. Interface 2009, doi:10.1098/rsif.2008.0435).
const fan=hinge+`
vec3 surface(vec2 q){
  float s=q.x,v=q.y,side=seat.x;
  float root=side>0.?uTools.z:uTools.w;
  float a=smoothstep(.114*v,1.,root);
  float phase=uEffort.x+1.18*uEffort.y*s*s-.307*v*s+.126*side*uEffort.z;
  float ridge=cos(v*turn*10.),thrust=cos(phase)*uEffort.w;
  float recover=smoothstep(-.35,.956,thrust);
  float radius=(2.058+.259*sin(v*3.984)-.462*v*v+.016*ridge)*s*uSpan;
  float fan=1.232*(1.-.268*recover);
  float open=a*(1.439-fan*v+.034*thrust);
  float fold=mix(.018,.012+.019*recover,a)*ridge;
  float wash=.046*uEffort.w*s*sin(phase-.871)*v;
  float curl=(fold+a*(.156-.247*recover)*sin(v*3.141593)+a*wash)*s;
  float along=radius/(2.2*uSpan);
  float folded=.071*(.5-v)*(1.-.49*along)-.126*along;
  float slope=stroke(phase,side,s)*(1.-.805*v);
  float attack=(.191-.124*s)*thrust*(.29-v);
  vec3 p=vec3(-radius,curl-(1.-a)*.081*along,(1.-a)*folded*smoothstep(.0,.17,s)*uGirth);
  p.xy=spun(-a*(.203+slope+attack)-.041*sin(a*3.14159))*p.xy;
  p.xz=spun(-open)*p.xz;
  p+=vec3(-.238,.263,.173*uGirth);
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
  float lane=v+.116*sin(v*3.141593)*sin(7.*s+.37*v);
  float costa=ink(lane-.862,.016);
  float mesh=ink(fract(lane*9.)-.5,.064);
  float bridges=ink(fract(s*30.+.41*sin(v*13.)+.114*noise)-.5,.063);
  float rim=ink(min(v,1.-v),.034);
  float strake=smoothstep(.137,.34,s)*ink(v-.508-.096*sin(6.7*s),.017);
  float fork=ink(lane-.862+.561*smoothstep(.32,.998,s),.009)*smoothstep(.26,.39,s);
  vec3 moss=mix(vec3(.087,.174,.026),vec3(.69,.544,.157),noise);
  vec3 dye=mix(moss,vec3(.033,.023,.014),bars*(.84+.12*grain));
  dye*=.75+.426*grain-.432*mesh-.223*bridges;
  dye*=1.-.49*ink(abs(v-.223)-.024,.016);
  dye+=vec3(.294,.249,.066)*(.824*costa+.517*rim+.392*strake+.377*fork+.267*ink(v-.224,.013));
  return vec4(lacquer(h,dye,83.),1.);
}
`
const fanPaint=light+`
uniform float uStripe;
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y;
  float grain=lattice(vec3(67.*s,48.*v,uPattern));
  float sector=10.*v+.057*sin(v*26.)*sin(s*4.6),arc=fract(sector)-.5;
  float x=s+.048*sin(4.7*v+.104)+.026*sin(9.*v)+.013*grain+uStripe;
  float edge=ink(x-.784,.094+.024*sin(v*13.)+.025*arc);
  float stem=ink(min(v,1.-v),.007);
  float inner=max(stem,ink(.5-abs(arc),.043-.024*s));
  float divide=ink(abs(arc-.041*sin(14.*s)),.031)*smoothstep(.38,.724,s);
  float fork=ink(abs(arc)-.349*smoothstep(.574,.932,s),.022)*smoothstep(.519,.74,s);
  float wires=ink(fract(s*18.+.48*abs(arc)+.116*sin(32.*v)+.087*grain)-.5,.061)*smoothstep(.236,.91,s);
  float lip=ink(1.-s,.012);
  float glimmer=sky(h.normal,h.view),key=keyed(h.normal);
  float rim=fresnel(h.normal,h.view,2.1);
  vec3 iris=.5+.5*cos(turn*(dot(h.view,h.normal)+.237*s+.183*v)+vec3(3.2,1.81,.18));
  vec3 dye=mix(uBody*1.217,vec3(.023,.321,1.08),smoothstep(.126,.76,s));
  dye+=.097*iris+.263*rim*vec3(.363,.821,1.);
  dye=mix(dye,vec3(.577,.631,.602),smoothstep(.818,.936,x));
  dye*=.637+.379*key+.103*cos(sector*turn);
  dye=mix(dye,vec3(.012,.017,.024)+.021*iris,edge);
  float vein=max(inner,max(lip,max(.76*divide,.57*fork)));
  dye=mix(dye,vec3(.018,.061,.118),.818*vein+.187*wires);
  dye+=vec3(.47,.619,.712)*(.36*glimmer+.304*gloss(h.normal,h.view,77.));
  dye+=vec3(.201,.337,.441)*ink(arc+.441,.026)*(.57+.36*key);
  float a=mix(.742,.231,smoothstep(.78,.956,x))+.39*edge+.37*vein+.174*wires;
  return vec4(dye,min(.97,a));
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
