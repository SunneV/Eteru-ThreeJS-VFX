import {DoubleSide} from 'three'
import {bodies,copiesOf} from '../../../core/formKit/parts.js'
import {buildGeometry} from '../../../core/geometry/attributes.js'
import {frame} from '../../../core/choreography/variation.js'
import {model} from '../model.js'
import {bodyFrame} from '../armature.js'
import {light} from '../cuticle.js'
import {doubles,mirror,reflectLight} from './current.js'

function setae(detail,radius,arch){
  const count=detail.pick(74,29,8),position=[],normal=[]
  for(let i=0;i<count;i++){
    const a=2.4*i,u=Math.cos(a),v=Math.sin(a),q=(i+.5)/count
    const l=radius(q)*(.98+.71*Math.sin(74*a)),w=detail.pick(.0019,.0025,.0031)
    const b=radius(q)*.91,h=arch*Math.sin(q*Math.PI),x=h+u*b,z=v*b
    position.push(x-w*v,q,z+w*u,x+w*v,q,z-w*u,x+l*u,q+.034+.082*b,z+l*v)
    for(let k=0;k<3;k++)normal.push(u,.14,v)
  }
  return buildGeometry({position:[position,3],normal:[normal,3]})
}

function segments(detail){
  const m=model(detail)
  for(let i=0;i<4;i++){
    const r=[.033,.022,.016,.012][i],arch=[-.019,.015,.008,.003][i]
    const profile=q=>r*(.8-.39*q+.34*Math.sin(3.12*q)+.332*q**10)
    m.line(i,[[0,0,0],[arch,.48,0],[0,1,0]],profile,detail.pick(16,10,5),detail.pick(11,7,5))
    m.oval(i,[0,.012,0],[r*1.082,.054,r*1.082],0,0,detail.pick(11,7,4))
    if(i<3)m.add(i+.5,setae(detail,profile,arch))
    if(i===2)for(let k=1;k<4;k++){
      const q=.25*k,x=arch*Math.sin(q*Math.PI),d=r*(1.16-q*.28)
      m.oval(2,[x,q,0],[d,.054,d],0,0,detail.pick(8,6,4))
    }
  }
  for(const z of [-1,1])m.line(3,[[0,.61,0],[.008,.89,.013*z],[.017,.98,.009*z]],q=>.009-.007*q,4)
  return m.finish()
}

const skin=bodyFrame+`
uniform vec3 uBones[30];
void pose(inout vec3 p,inout vec3 n){
  int i=int(seat.x)*5+int(part);
  vec3 start=uBones[i],arm=uBones[i+1]-start;
  vec3 y=normalize(arm),x=normalize(cross(vec3(.81,-.29,-.49*seat.y),y)+vec3(.00001));
  vec3 z=cross(y,x)*seat.y;
  float width=seat.z*(part>=2.?seat.w:1.);
  p=start+x*p.x*width+y*length(arm)*p.y+z*p.z*width;
  n=normalize(mat3(x,y*width/max(.05,length(arm)),z)*n);
  carry(p,n);
`
const legPaint=`
vec4 paint(Hit h){
  float t=h.rest.y;
  float root=1.-smoothstep(.055,.108,t);
  float heel=smoothstep(.851,.92,t);
  float annulus=ink(t-.148,.026)+ink(t-.836,.014);
  float amber=(.051+.108*root+.163*heel+.093*annulus);
  float spur=step(.24,fract(h.part+.071));
  float bands=.241*ink(abs(fract(4.*t)-.5)-.327,.071)*step(1.95,h.part);
  vec3 pigment=mix(umber(),uBody,clamp(amber+bands+seatColor(h),0.,1.));
  pigment=mix(pigment,uGlow,.119*annulus+.026*spur);
  vec3 c=lacquer(h,pigment,62.);
  c+=mix(vec3(.029,.073,.113),uGlow*.21,keyed(h.normal))*spur;
  float rim=fresnel(h.normal,h.view,1.39);
  float exposed=smoothstep(-.573,.572,dot(h.normal,vec3(.437,.731,-.513)));
  c+=mix(uBody,uGlow,.69)*rim*(.156+.563*exposed);
`

export function legs({group,detail,uniforms},widths,toes,amber,wet){
  const offsets=i=>[i,i%2?1:-1,widths[i>>1],toes]
  const copies=wet?doubles(6,offsets):copiesOf(6,i=>[offsets(i),[0,0,0,0]])
  bodies(group,{name:'Six limbs · femora, bristled tibiae and jointed tarsi',detail,uniforms,copies,
    side:DoubleSide,geometry:segments(detail),
    pose:frame+(wet?mirror:'')+skin+(wet?'reflectBody(p,n);':'')+'}',
    paint:light+(wet?reflectLight:'')+`float seatColor(Hit h){return ${amber}*(1.-.44*h.seat.x/6.);}`
      +legPaint+(wet?'return finishBody(h,vec4(c,1.));}':'return vec4(c,1.);}')})
}
