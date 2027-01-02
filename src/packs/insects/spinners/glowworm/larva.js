import {DoubleSide} from 'three'
import {bodies,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {model} from '../../model.js'
import {light} from '../../materials/satin.js'

export const life=`
uniform vec4 uMouth,uPulse,uClamp,uMuscles;
uniform vec3 uLamp;
`

export const spine=life+`
float compression(float u){
  vec4 d=vec4(u)-vec4(.163,.386,.614,.837);
  vec4 w=max(vec4(0.),1.-d*d*11.83);
  return dot(w*w,uMuscles);
}
vec3 axis(float u){
  vec2 root=spun(-uMouth.w)*vec2(-.263,.121);
  vec3 from=uLamp,to=uMouth.xyz+vec3(root.x*uDirection,root.y,.0);
  float branch=sin(3.141593*u);
  vec3 p=mix(from,to,u);
  float drive=compression(u);
  p.x+=uDirection*branch*.087*(compression(u+.135)-compression(u-.135));
  p.y+=branch*(.081+.064*cos(8.43*u-uPulse.z*3.47)+.062*uClamp.w+.201*drive);
  p.z+=branch*(.102*sin(u*7.61+uPulse.z*2.35)+.124*uClamp.w+.081*drive);
  return p;
}
`
const skin=frame+spine+`
vec3 surface(vec2 uv){
  float t=uv.x,u=uv.y,a=t*turn;
  vec3 p=axis(u);
  vec3 x=normalize(axis(u+.002)-axis(u-.002));
  vec3 z=normalize(cross(x,vec3(0.,1.,0.))),y=cross(z,x);
  float ripple=sin(17.31*u-4.91*uPulse.z);
  float seg=fract(12.*u+.113*ripple+.049*cos(a));
  float furrow=bell((seg-.092)*13.);
  float r=.118+.044*sin(u*3.14159)+.013*ripple;
  r*=.977-.247*furrow+.049*cos(3.*a+2.6*u)+.185*compression(u);
  r+=.051*bell((u-.047)*14.)+.021*bell((u-.86)*16.);
  r*=sqrt(smoothstep(.0,.034,u))*(1.-.313*smoothstep(.923,1.,u));
  return p+(z*cos(a)+y*sin(a))*r*uSize;
}
`

// A dark internal gut, branching tracheae and translucent segment folds.
// The posterior organ alone emits light. A cool reflection runs towards
// the head along each wet ridge.
const skinColor=light+life+`
uniform float uHue;
vec4 paint(Hit h){
  curtain(h);
  float t=h.uv.x,u=h.uv.y,a=t*turn;
  float seg=fract(12.*u+.113*sin(17.31*u-4.91*uPulse.z)+.049*cos(a));
  float line=ink(seg-.172,.052);
  float wax=lattice(vec3(16.87*u,unitAt(a)*3.91)+uPattern);
  float tissue=lattice(vec3(161.71*u,unitAt(a)*4.91));
  float edge=fresnel(h.normal,h.view,2.77);
  float atrium=abs(sin(a+.26*sin(11.*u+.13*uPulse.z)));
  float gut=1.-smoothstep(.067,.321,atrium);
  float hairline=ink(atrium-.493+.071*sin(62.*u),.023);
  vec3 body=mix(vec3(.092,.216,.231),vec3(.739,.716,.406),.123+.429*wax+.11*tissue+uHue*u);
  body*=.693+.361*keyed(h.normal);
  body=mix(body,vec3(.077,.061,.041),.742*gut);
  float branch=ink(abs(seg-.52)-.44*atrium,.039)*smoothstep(.234,.463,atrium);
  body+=vec3(.214,.246,.151)*(hairline+.38*branch);
  body*=1.-.453*ink(seg-.092,.054);
  body+=vec3(.111,.181,.144)*line;
  body*=.726+.261*keyed(h.normal);
  float behind=bell((u-.077)*7.16);
  float bud=bell((u-.056)*27.);
  float organ=(.579+1.063*uPulse.x)*behind;
  vec3 cold=mix(uBody,vec3(.026,.617,.91),.36);
  vec3 c=mix(body,cold*(1.14+2.189*bud),min(.918,organ));
  c+=mix(vec3(.013,.083,.167),uGlow,.27)*edge;
  c+=uGlow*(.31*gloss(h.normal,h.view,79.)+.51*gloss(h.normal,h.view,249.));
  c+=cold*(.16+.21*uPulse.x)*exp(-1.43*u);
  return vec4(c,1.);
}
`

function mandibles(d){
  const m=model(d)
  m.hull(0,[[-.419,.148,.083,.077,.082],[-.294,.126,.121,.101,.101],
    [-.213,.116,.14,.118,.129],[-.159,.111,.144,.139,.129],
    [-.091,.091,.119,.086,.099],[-.046,.086,.086,.071,.064]])
  m.oval(.14,[-.093,.082,0],[.091,.066,.094],-.416)
  for(const s of [-1,1]){
    m.line(.21,[[-.326,.181,s*.068],[-.197,.209,s*.076],[-.112,.173,s*.079],
      [-.075,.121,s*.064]],t=>.013-.009*t)
    m.line(.41,[[-.153,.073,s*.092],[-.117,.027,s*.103],[-.091,.019,s*.082]],
      t=>.031-.016*t)
    m.line(1,[[-.111,.069,s*.083],[-.047,.048,s*.059],[.001,.011,s*.031],[.007,-.009,s*.007]],
      t=>.037-.031*t,d.pick(19,11,6),d.pick(11,7,5))
    m.line(1.2,[[-.151,.048,s*.09],[-.092,-.002,s*.124],[-.033,-.027,s*.089]],
      t=>.016+.004*Math.cos(21.*t))
  }
  return m.finish()
}

const take=frame+life+`
void pose(inout vec3 p,inout vec3 n){
  float grip=uClamp.x;
  if(part>.931){
    float tip=smoothstep(-.097,.0,p.x);
    p.z+=sign(p.z)*tip*.043*(1.-grip);
    p.y+=tip*.012*(1.-grip);
  }
  p.xy=spun(-uMouth.w)*p.xy;
  n.xy=spun(-uMouth.w)*n.xy;
  p.x*=uDirection;
  n.x*=uDirection;
  p+=uMouth.xyz;
}
`
const headColor=light+life+`
vec4 paint(Hit h){
  curtain(h);
  vec3 r=reflect(-h.view,h.normal);
  vec3 c=mix(vec3(.029,.011,.003),vec3(.379,.146,.039),keyed(h.normal));
  c*=.81+.24*lattice(h.rest*46.);
  if(h.part>.191)c*=vec3(1.861,1.917,1.07);
  if(h.part>.911)c=mix(c,vec3(.019,.003,.001),smoothstep(-.067,.002,h.rest.x));
  c+=vec3(.051,.33,.417)*(gloss(h.normal,h.view,141.)+.51*fresnel(h.normal,h.view,2.8));
  c+=vec3(.137,.481,.574)*smoothstep(.851,.981,dot(r,normalize(vec3(-uDirection,.35,.55))));
  return vec4(c,1.);
}
`

export function larva(s){
  const {group,detail,uniforms}=s
  surface(group,{name:'Glowworm · travelling folds',columns:detail.pick(51,31,16),
    rows:detail.pick(248,142,69),closed:true,shape:skin,paint:skinColor,detail,uniforms})
  bodies(group,{name:'Glowworm · mouthparts',geometry:mandibles(detail),
    pose:take,paint:headColor,uniforms,detail,side:DoubleSide})
}
