import {surface,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {bodyFrame} from '../armature.js'
import {light} from '../cuticle.js'

// Three strips keep their lengths through the transverse Z-fold. A second
// fold along the chord opens the anal fan after the leading vein locks.
const shape=frame+bodyFrame+`
uniform float uSpan,uWidth;
uniform vec4 uHinges;
vec3 surface(vec2 q){
  float side=seat.x,s=q.x,v=q.y,work=uTools.w;
  float sweep=uTools.z,hinge=uHinges.x,tip=uHinges.y;
  float turn=uEffort.x+uEffort.y*s*s-.15*v*s+.149*uEffort.z*side;
  float axisA=.459-.042*v,axisB=.753+.047*v;
  float first=min(s,axisA),second=clamp(s-axisA,0.,axisB-axisA),third=max(0.,s-axisB);
  float a=3.029*(1.-hinge),b=a-3.075*(1.-tip);
  vec2 folded=vec2(first,0.)+unitAt(a)*second+unitAt(b)*third;
  folded*=2.195*uSpan;
  float margin=sqrt(max(0.,1.-pow(s,6.)));
  float chord=(.214+.806*pow(max(0.,sin(2.83*s)),.823))*margin;
  float scallop=.041*sin(11.*s)*v*v;
  float pleat=.064*sin(v*15.3+s*3.1)*s*(1.-tip);
  float fan=clamp(.19+.38*hinge+.438*tip,.135,1.04);
  float width=(.276-v+.122*s)*chord*fan+scallop*hinge;
  float strain=sin(turn)*work;
  float pitch=(.53*cos(turn)+.097*sin(2.*turn))*work;
  float arch=.142*s*sin(3.14*s)*(1.-sweep)+.037*chord*sin(3.14*v)+pleat;
  vec3 p=vec3(-folded.x,folded.y+width*sin(pitch)+arch,width*cos(pitch));
  float rise=.11*sweep+.21*tip+(.5*strain+.178*cos(turn)*s)*work;
  // Cup only the distal fan while the leaf can still rebound into it.
  // Leave the shoulder under the lip of the open elytron.
  float launch=smoothstep(uHit-1.56,uHit-1.03,uT)*outAt(uHit+.33,uHit+.71,uT);
  launch+=smoothstep(.59,1.15,uT)*outAt(2.42,2.77,uT);
  rise+=.349*launch*(1.-.5*max(0.,sin(turn)))*smoothstep(.323,.73368,s);
  p.xy=spun(-rise)*p.xy;
  p.xz=spun(-1.043*sweep-.135*work*cos(turn))*p.xz;
  p+=vec3(.243-.46*sweep,.15+.044*sweep,.351*uWidth+.082*sweep);
  p.z*=side;
  return world(p);
}
`
const paint=light+`
float vein(vec2 p,vec2 a,vec2 b){
  vec2 d=b-a,x=p-a;
  vec2 at=x-d*clamp(dot(x,d)/dot(d,d),0.,1.);
  return dot(at,at);
}
float web(vec2 p){
  vec2 a=vec2(.01,.34),b=vec2(.425,.229),c=vec2(.949,.18);
  vec2 d=vec2(1.17,.264),e=vec2(1.68,.125),f=vec2(2.17,.25);
  vec2 g=vec2(.561,.55),j=vec2(.854,.519),k=vec2(1.35,.49),l=vec2(1.765,.549);
  float r=min(vein(p,a,b),vein(p,b,c));
  r=min(r,min(vein(p,c,d),vein(p,d,e)));
  r=min(r,min(vein(p,e,f),vein(p,a,g)));
  r=min(r,min(vein(p,g,j),vein(p,j,k)));
  r=min(r,min(vein(p,k,l),vein(p,l,vec2(2.17,.675))));
  r=min(r,min(vein(p,c,j),vein(p,d,k)));
  r=min(r,min(vein(p,e,l),vein(p,g,vec2(.711,.957))));
  r=min(r,min(vein(p,j,vec2(1.063,.99)),vein(p,j,vec2(1.425,.92))));
  r=min(r,min(vein(p,l,vec2(1.84,.93)),vein(p,b,g)));
  return sqrt(r);
}
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y;
  vec3 n=h.normal,eye=h.view;
  float veinRadius=mix(.016,.0042,s);
  float distanceToVein=web(h.uv*vec2(2.186,1.));
  float mesh=ink(distanceToVein,veinRadius);
  float relief=ink(abs(distanceToVein-veinRadius*1.17),.61*veinRadius);
  float ridges=sin(104.*v+13.7*s+2.42*sin(s*8.+v*11.));
  float filmGrain=lattice(vec3(s*69.,v*54.,uPattern));
  float margin=smoothstep(.55,.87,v);
  float filaments=ink(abs(fract(27.*s-2.1*v+.55*sin(v*4.+s*12.))-.5),.05)*margin;
  float edge=min(min(v,1.-v),min(s,1.-s)*2.1);
  float lip=ink(edge,.012+.022*(1.-v));
  float fold=min(abs(s-.459+.042*v),abs(s-.753-.047*v));
  float crease=ink(fold,.0051);
  float key=keyed(n),rim=fresnel(n,eye,2.4);
  float band=dot(n,eye)*.691+.294*s+.103*v+.031*sin(v*8.+s*36.)+.061*distanceToVein+.012*ridges+.014*filmGrain;
  vec3 prism=.5+.5*cos(turn*2.7*band+vec3(.09,2.06,4.1));
  vec3 c=vec3(.201,.192,.153)+.265*prism+.126*rim;
  c*=.514+.626*key;
  c+=vec3(.82,.952,1.)*(.54*sky(n,eye)+.66*gloss(n,eye,24.));
  float wires=max(lip,mesh);
  float keyhole=smoothstep(.42,.88,s)*ink(abs(v-.165-.103*cos(9.*s)),.064);
  c*=1.-.33*keyhole+.096*(filmGrain-.48)+.043*ridges;
  c+=vec3(.192,.156,.118)*filaments;
  c+=vec3(.176,.149,.181)*relief*(.56+.44*key);
  c=mix(c,vec3(.125,.051,.039)+uGlow*(.082+.41*key+.4*rim),wires);
  c+=crease*vec3(.139,.177,.194)+vec3(.13,.185,.213)*rim;
  return vec4(c,clamp(.331+.17*rim+.58*wires+.161*crease+.099*relief+.096*filaments,.23,.978));
}
`

export function fans({group,detail,uniforms}){
  surface(group,{name:'Hindwings · spring veins and two transverse creases',detail,uniforms,
    columns:detail.pick(84,58,32),rows:detail.pick(34,24,12),shape,paint,
    copies:copiesOf(2,i=>[[i?1:-1,0,0,0],[0,0,0,0]]),transparent:true,order:4})
}
