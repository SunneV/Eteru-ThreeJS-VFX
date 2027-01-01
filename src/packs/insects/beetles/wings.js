import {copiesOf,surface} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {bodyFrame} from '../armature.js'
import {light} from '../cuticle.js'
import {venation} from '../venation.js'

const shape=frame+bodyFrame+`
uniform float uSpan,uWidth,uBreed,uSweep;
uniform vec4 uShell,uHinges;
vec3 surface(vec2 q){
  float side=seat.x,s=q.x,v=q.y,work=uTools.w;
  float sweep=uTools.z,hinge=uHinges.x,tip=uHinges.y;
  float phase=uEffort.x+uEffort.y*s*s-.29*v*s+.093*uEffort.z*side;
  float elbow=.411+.041*(1.-v),wrist=.733+.051*v;
  float fold=3.102*(1.-hinge),foldTip=fold-3.117*(1.-tip);
  vec2 spar=vec2(min(elbow,s),0.);
  spar+=unitAt(fold)*clamp(s-elbow,0.,wrist-elbow);
  spar+=unitAt(foldTip)*max(0.,s-wrist);
  spar*=uSpan;
  float fan=clamp(.17+.37*hinge+.46*tip,.125,1.04);
  float trailing=1.-.083*sin(s*24.72)*v*v*smoothstep(.5,.91,s);
  float breadth=uBreed<.5?.803:uBreed<1.5?.945:uBreed<2.5?1.046:.673;
  float chord=breadth*(.173+.839*sin(2.637*s))*sqrt(max(0.,1.-pow(s,5.)))*trailing;
  float tilt=work*(.617*cos(phase)+.107*sin(2.*phase));
  float ridge=.025*sin(v*19.7+4.*s)*(1.-tip)*s;
  float offset=(.262-v+.096*s)*chord*fan;
  float arch=.092*chord*sin(3.14*v)+.21*work*s*s*sin(phase-.76);
  vec3 p=vec3(-spar.x,spar.y+offset*sin(tilt)+ridge+arch,offset*cos(tilt));
  float power=work*(.517*sin(phase)+.071*cos(2.*phase));
  float margin=uHinges.z*smoothstep(.32,.793,s)*(.401-.163*max(0.,sin(phase)));
  // Protect the low-side tip as the body rolls and the perch springs up.
  // Feather the correction out before the positive half of the stroke.
  float low=1.-smoothstep(2.26,3.54,uChest.y);
  float cup=.237*low+.211*smoothstep(.22,.62,s)*uHinges.z;
  float roll=max(0.,side*uEffort.z)*.84*work;
  float clearance=(1.-smoothstep(-.184,.419,power))*(sweep*cup+roll);
  float bias=sweep*(uBreed<.5?.141:.282)+margin+clearance;
  p.xy=spun(-bias-power)*p.xy;
  float compass=(uBreed<.5?1.212:1.072)*uSweep;
  p.xz=spun(-compass*sweep-.162*work*cos(phase))*p.xz;
  float slot=uBreed<.5?1.:0.;
  float y=mix(.136,.072,slot)-.046*(1.-sweep);
  float z=uShell.y*uWidth*(.443+(.264+.237*slot)*sweep);
  p+=vec3(.19-sweep*(.38-.12*slot),y,z);
  p.z*=side;
  return world(p);
}
`
const paint=light+venation+`
uniform float uBreed;
uniform vec4 uEffort;
uniform vec3 uLamp;
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y;
  vec3 n=h.normal,eye=h.view;
  float radius=mix(.015,.0046,s),vein=cells(h.uv,0.);
  float edge=min(min(v,1.-v),min(s,1.-s)*2.1);
  float spine=max(ink(vein,radius),ink(edge,.012+.019*(1.-v)));
  float rim=ink(abs(vein-radius*1.31),radius*.49);
  float fold=min(abs(s-.452+.041*v),abs(s-.733-.051*v));
  float crease=ink(fold,.0059);
  float fibres=ink(abs(fract(27.*s-2.37*v+.341*sin(v*7.+s*11.))-.5),.05)*smoothstep(.59,.87,v);
  float key=keyed(n),edgeLight=fresnel(n,eye,2.1);
  float oil=dot(n,eye)*10.13+5.73*s+1.473*v+.45*sin(v*11.+s*24.)+.41*vein;
  vec3 prism=.5+.5*cos(oil+vec3(.31,2.36,4.27));
  vec3 c=(vec3(.181,.153,.127)+.271*prism+.181*edgeLight)*(.66+.56*key);
  c+=vec3(.742,.871,.947)*(.681*sky(n,eye)+.462*gloss(n,eye,35.));
  c+=vec3(.166,.139,.174)*(.65*fibres+.79*rim+.957*crease);
  vec3 resin=mix(vec3(.108,.047,.034),uGlow,.161+.312*key+.246*edgeLight);
  c=mix(c,resin,spine);
  vec3 delta=h.pos-uLamp;
  c+=uGlow*uEffort.w*.101/(.136+dot(delta,delta));
  return vec4(c,clamp(.289+.166*edgeLight+.597*spine+.173*crease+.113*rim+.137*fibres,.249,.962));
}
`

export function wings({group,detail,uniforms}){
  surface(group,{name:'Beetle · folded fans, radial veins and yielding tips',detail,uniforms,shape,paint,
    columns:detail.pick(86,55,31),rows:detail.pick(35,21,12),transparent:true,order:4,
    copies:copiesOf(2,i=>[[i?1:-1,0,0,0],[0,0,0,0]])})
}
