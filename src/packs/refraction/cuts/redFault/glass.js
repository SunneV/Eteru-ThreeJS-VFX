import {sectionHeart} from '../../../../core/formKit/index.js'
import {paintKit} from '../cutKit.js'
import {fault} from './fissures.js'

// Each fault lifts a single row of glass. The top section breaks free first.
export const glass=paintKit+fault+sectionHeart+`
void pose(inout vec3 p,inout vec3 n){
  float r=seat.y,t=opened(r,seat.x)-seat.z;
  float fly=pickUp(t,26.),fall=max(.0,t-.86-.34*trait.y+.093*part);
  if(t<=0.||fall>1.17){p=vec3(0.);return;}
  float height=seat.w*(1.-.49*r/5.);
  vec3 size=vec3(.81+.91*trait.w,height,.76+.64*trait.y);
  p*=size;n/=size;
  float heart=sectionHeart(part)*height;
  float leanAngle=-.07-.38*trait.x-.14*fly,bankAngle=(trait.y-.5)*.65;
  float ground=max(.0,heart*cos(leanAngle)*cos(bankAngle)-height*.073-.087);
  float land=sqrt(ground/5.51),bounce=max(.0,fall-land);
  float travel=min(fall,land)+.49*pickUp(bounce,4.7)*.213;
  mat2 tip=spun(travel*(.41+3.46*trait.x)*trait.z),flip=spun(travel*(1.+part*1.3));
  p.y-=heart;
  p.xy=tip*p.xy;n.xy=tip*n.xy;
  p.yz=flip*p.yz;n.yz=flip*n.yz;
  p.y+=heart;
  mat2 lean=spun(leanAngle),bank=spun(bankAngle),rot=spun(skew()+seat.x*turn*.25);
  p.xy=lean*p.xy;n.xy=lean*n.xy;
  p.yz=bank*p.yz;n.yz=bank*n.yz;
  p.y+=height*(-1.+fly-.073)+.078*fly*sin(19.*t)*exp(-t*4.);
  float lift=11.02*land*.34*bounce-5.51*bounce*bounce;
  p+=vec3(travel*(.43+.64*part),-5.51*pow(min(fall,land),2.)+max(0.,lift),travel*.63*trait.z*part);
  p.y-=2.49*pow(max(0.,bounce-.24),2.);
  p.xz=rot*(p.xz+vec2(r,crack(r,seat.x)+.38*trait.z));n.xz=rot*n.xz;
}
`
export const ruby=paintKit+fault+`
vec4 paint(Hit h){
  if(h.pos.y<.021)discard;
  float age=max(0.,opened(h.seat.y,h.seat.x)-h.seat.z);
  float flash=exp(-age*3.62),hot=outAt(.13,1.83,age+.35*h.trait.w);
  float grit=strata(h.rest*vec3(8.,4.,8.)+h.trait.y);
  float wave=ink(h.rest.y-.14-grit*.27-age*2.87,.06);
  float glint=gloss(h.normal,h.view,43.)+.35*fresnel(h.normal,h.view,2.);
  float edge=h.edge*(.17+.39*grit+.18*flash);
  vec3 stone=uDeep*(.11+.53*keyed(h.normal))*(.62+grit);
  vec3 ray=reflect(-h.view,h.normal);
  float lights=bell(10.4*(ray.y-.37-.21*ray.z));
  float streak=lattice(vec3(16.*h.rest.x,h.rest.y*3.3,16.*h.rest.z)+h.trait.w*3.86);
  float inner=bell((h.rest.y+.17*streak+.09*grit-.67)*9.);
  float shatter=age-.86-.34*h.trait.y+.093*h.part;
  float edgeHeat=bell((shatter+.026)*17.)*h.edge;
  float rim=bell(10.61*(ray.y+.51*ray.x+.41));
  float facet=.47*hot*pow(keyed(h.normal),2.)+.19*inner+.083*streak;
  float crack=ink(grit+.31*streak-.71,.026)*pickUp(shatter+.17,17.);
  float cooled=smoothstep(.16,.59,shatter+.14*grit);
  if(smoothstep(.91,1.15,shatter)>.41*grit+.59*unit(h.rest.y))discard;
  float shadow=smoothstep(.21,.57,h.normal.y+streak*.24);
  vec3 lit=uBody*(glint+.58*edge+facet+hot*(.22+.58*flash)*bell(h.rest.y*1.92));
  lit*=.31+.69*shadow;
  vec3 light=uGlow*(glint*.51+edge*.11+lights*.39+wave*.72)*hot;
  light+=vec3(.38,.47,.77)*rim*(.09+.18*hot)*grit;
  light+=(uBody*crack*.49+uGlow*edgeHeat*.88)*hot;
  float ground=bell((h.pos.y-.13)*5.8)*pickUp(shatter,9.);
  vec3 dark=vec3(.029,.013,.024)*(.31+grit+lights+shadow*.68);
  vec3 coal=mix(stone+lit*uPower,dark,cooled*.89);
  light+=ground*(.56*crack+.22*h.edge)*uBody;
  return vec4(coal+light*uPower,1.);
}
`
