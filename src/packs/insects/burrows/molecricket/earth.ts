import {surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {light} from '../../cuticle.js'
import {shade} from '../../contact.js'
import {bed,bowl} from './score.js'

export const earth=frame+`
uniform vec4 uCut,uArch;
float grade(float x,float z){
  return ${bed}+.051*cos(1.371*x)-.068*x+${bowl}*z*z;
}
float extent(float x){
  return smoothstep(-1.013,-.092,x)*outAt(2.396,3.174,x);
}
float soil(float x,float z){
  float clod=lattice(vec3(6.11*x,8.48*z,uPattern));
  float rise=extent(x);
  float heel=smoothstep(.64,1.24,abs(z));
  float shoulder=smoothstep(.644,1.114,-z);
  float face=smoothstep(uCut.x-.11,uCut.x+.253,x+.071*z*z+.061*clod);
  float shelf=rise*max(shoulder,face*outAt(.426,.891,z));
  float height=.921+.263*clod+.103*sin(8.76*z+3.68*x);
  float slump=uCut.z*bell((x-.908)*3.18)*smoothstep(.616,1.013,z);
  float displaced=rise*outAt(uCut.x-.496,uCut.x-.031,x);
  float bermEdge=bell((abs(z)-1.127-.082*clod)*6.8);
  float berm=heel*(.193*clod+.107*rise+.072*sin(5.81*x)+.117)*outAt(.079,1.502,z);
  return grade(x,z)+shelf*height+berm+.044*slump+displaced*bermEdge*(.083+.132*clod);
}
`

const bedShape=earth+`
vec3 surface(vec2 q){
  float x=-4.592+9.112*q.x,v=1.-abs(q.y*4.-2.);
  float width=(1.68+.086*sin(4.79*x+uPattern))*sqrt(max(.001,1.-pow(abs((x+.036)/4.556),6.)));
  float z=v*width-.145;
  float under=smoothstep(.485,.515,q.y);
  float y=mix(soil(x,z),grade(x,z)-.439-.127*sin(8.591*z),under*outAt(.957,1.,abs(v)));
  return vec3(x*uDirection,y,z);
}
`
// A longitudinal section preserves the far half of the vault. The near
// half is cut back for a clear view of the hands below the roots.
const roof=earth+`
vec3 surface(vec2 q){
  float x=-.23+2.982*q.x,s=sin(3.14159265*q.x);
  float z=-1.476+(1.-abs(q.y*2.-1.))*(1.412+.367*s+.113*sin(x*8.116));
  float rough=lattice(vec3(x*6.,z*7.33,uPattern));
  float rise=pow(max(0.,s),.351)*(.721+.317*rough);
  float under=smoothstep(.476,.517,q.y);
  float v=1.-abs(q.y*2.-1.);
  float bottom=1.125-.336*pow(abs(z*.91),3.)+.139*rough;
  float depth=rise*(.453+.093*sin(9.263*z)+.116*rough);
  float arch=bottom+(1.-under*outAt(.942,1.,v))*depth;
  float flex=uArch.x*bell((x-.746)*1.71);
  return vec3(x*uDirection,grade(x,z)+arch+flex,z);
}
`
export const loam=light+shade+`
vec3 earthColor(Hit h){
  vec3 p=h.pos;
  float fleck=lattice(p*117.+uPattern);
  float clay=strata(p*27.+uPattern);
  float silt=lattice(p*6.48+uPattern);
  vec2 crust=plates(9.361*p+.316*silt);
  float crack=ink(crust.y-crust.x,.037+.062*clay);
  float deposit=sin(14.382*p.y+.589*p.x+3.871*silt);
  vec3 c=mix(vec3(.014,.009,.018),vec3(.122,.061,.039),.792*clay+.138*silt+.117*deposit);
  c=mix(c,vec3(.297,.171,.094),smoothstep(.761,.976,fleck)*.499);
  c*=.481+.507*clay+.374*fleck-.311*crack;
  c*=.246+.756*keyed(h.normal);
  c+=vec3(.16,.12,.083)*gloss(h.normal,h.view,46.)*smoothstep(.493,.871,silt);
  return c;
}
`
const pigment=loam+`
vec4 paint(Hit h){
  vec3 p=h.pos;
  float recess=smoothstep(-.864,.129,p.x*uDirection)*outAt(2.37,3.04,p.x*uDirection);
  vec3 c=earthColor(h);
  float ambient=.973-.427*recess*outAt(-.967,.957,p.z);
  vec3 d=p-uChest.xyz;
  float shade=exp(-.614*d.x*d.x-3.1*d.z*d.z-.964*d.y*d.y);
  c*=ambient*shadowAt(p)*(1.-.581*shade);
  float moss=.794*strata(12.13*p+uPattern)+.206*lattice(74.38*p+uPattern);
  c+=vec3(.039,.091,.005)*smoothstep(2.3,2.917,p.y)*smoothstep(.417,.768,moss);
  return vec4(c,1.);
}
`
export function tunnel({group,detail,uniforms}){
  surface(group,{name:'Earth · swept passage and compressed sidewalls',uniforms,detail,shape:bedShape,
    paint:pigment,columns:detail.pick(196,128,62),rows:detail.pick(104,68,34)})
  surface(group,{name:'Earth · root-bound cutaway vault',uniforms,detail,shape:roof,paint:pigment,
    columns:detail.pick(79,48,21),rows:detail.pick(64,36,16)})
}
