import {DoubleSide} from 'three'
import {surface,bodies,copiesOf} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {model} from '../../model.js'
import {shade} from '../../contact.js'
import {light} from '../../cuticle.js'
import {bed,lift,land} from './score.js'

const wood=frame+`
uniform vec4 uCork;
float width(float x){
  float w=1.307+.087*sin(2.139*x+uPattern)+.048*sin(8.27*x);
  return w*sqrt(max(.001,1.-pow(abs((x+.327)/3.468),6.)));
}
vec3 bark(float x,float z){
  float y=${bed}+.027*x-.017*x*x-.047*z*z+.043*z+uCork.x*(1.-.042*x*x);
  return vec3(x*uDirection,y,z);
}
`
const shape=wood+`
vec3 surface(vec2 q){
  float x=q.x*6.936-3.795,v=1.-abs(q.y*4.-2.);
  float z=v*width(x),w=smoothstep(.643,1.,abs(v));
  float crack=lattice(vec3(2.2*x,19.*z,uPattern));
  x+=w*.139*(crack-.46);
  vec3 p=bark(x,z);
  float lower=smoothstep(.493,.507,q.y)*(1.-smoothstep(.931,1.,abs(v)));
  p.y+=w*(.177*v*v+.079*sin(x*6.13+z*2.7)+.094*crack);
  p.y-=lower*(.279+.073*sin(14.*z)+.116*crack);
  p.z+=w*.059*sin(21.*x+uPattern);
  return p;
}
`
const pigment=light+shade+`
uniform mat3 uAttitude;
uniform vec4 uJoints,uTools,uFan;
float shelter(vec3 p){
  vec3 d=(p-uChest.xyz)/uChest.w;
  d.xz+=d.y*vec2(.274,-.358);
  vec2 axis=normalize(uAttitude[0].xz+vec2(.0001,0.));
  float x=dot(axis,d.xz),z=dot(d.xz,vec2(-axis.y,axis.x));
  float distance=abs(d.y);
  float near=outAt(.461,1.87,distance);
  float belly=bell((x+.312)*.887)*bell(z*2.813);
  float tail=bell((x+1.438)*1.817)*bell(z*3.093)*outAt(.079,1.897,uJoints.x);
  float head=bell((x-.72)*2.527)*bell(z*3.68);
  float wing=bell((x+.619)*1.147)*bell((abs(z)-1.015)*1.312);
  float fan=wing*.324*uTools.y*(uFan.x+uFan.y)*.5;
  float shadow=.531*belly+.613*tail+.462*head+fan;
  return 1.-min(.818,near*shadow);
}
vec4 paint(Hit h){
  vec3 p=h.pos;
  float v=1.-abs(h.uv.y*4.-2.);
  float woodY=p.y-.03*p.x*uDirection;
  float noise=lattice(vec3(p.x*3.,p.z*7.,uPattern+6.6*woodY));
  float curl=p.z+.064*sin(2.6*p.x+4.41*p.z)+.074*noise;
  curl+=smoothstep(.74,.97,abs(v))*.643*woodY;
  float grain=strata(vec3(p.x*19.,curl*113.,uPattern));
  vec2 cracks=plates(vec3(p.x*1.77,curl*9.39,.577+noise*.419));
  float fissure=ink(cracks.y-cracks.x,.037+.071*grain);
  float rings=sin(47.*curl+noise*5.41+1.191*grain);
  vec3 c=mix(vec3(.026,.013,.012),vec3(.243,.102,.049),.119+.681*grain+.069*rings);
  c=mix(c,vec3(.083,.159,.059),smoothstep(.54,.764,noise)*smoothstep(.18,.87,abs(v)));
  c*=1.-.635*fissure;
  c+=vec3(.117,.095,.051)*ink(cracks.y-cracks.x-.124,.033)*grain;
  c*=.243+.817*keyed(h.normal);
  c+=.049*gloss(h.normal,h.view,16.);
  return vec4(c*shadowAt(p)*shelter(p),1.);
}
`

// A patch of cup lichens. Each hollow cup has a swollen rim and russet
// apothecia around one edge. The taller stems lag behind the downdraft.
function cups(d){
  const m=model(d)
  m.line(0,[[0,0,0],[.019,.143,.01],[-.021,.239,.04],[.003,.319,.025]],
    q=>.027+.046*Math.pow(q,3),d.pick(14,8,4))
  m.oval(4,[0,.021,0],[.088,.027,.063],-.12,0,d.pick(10,7,5))
  m.oval(1,[0,.331,.023],[.115,.038,.102],-.11)
  m.oval(2,[.004,.356,.025],[.088,.024,.079],-.11)
  for(let i=0;i<4;i++)m.oval(3,[-.072+.019*i,.381,.078-.041*i],[.021,.019,.023],0,0,d.pick(8,6,4))
  return m.finish()
}
const pose=wood+`
void pose(inout vec3 p,inout vec3 n){
  float t=uT-${lift}-.061*seat.x;
  float wave=sin(29.*t)*exp(-5.*max(0.,t))*smoothstep(-.032,.072,t);
  float swing=seat.z+.113*sin(uT*3.4+trait.x)+.279*wave+.18*bell((uT-${land})*8.);
  float angle=swing*(.429+1.8*p.y);
  p.xy=spun(angle)*p.xy;n.xy=spun(angle)*n.xy;
  p*=seat.w;
  p.x*=uDirection;n.x*=uDirection;
  p+=bark(seat.x,seat.y)-vec3(0.,.042,0.);
}
`
const cupsPaint=light+`
vec4 paint(Hit h){
  float n=lattice(h.rest*87.+uPattern);
  vec3 c=mix(vec3(.084,.164,.06),vec3(.461,.638,.349),n);
  float k=floor(h.part+.5);
  if(k==1.)c+=vec3(.158,.176,.09);
  if(k==2.)c*=.291;
  if(k==3.)c=vec3(.731,.138,.025);
  if(k==4.)c*=.12;
  return vec4(lacquer(h,c,31.),1.);
}
`
export function bark(s){
  const {group,detail,uniforms,loose,own,roll}=s
  surface(group,{name:'Cork · cracked upper rind',shape,paint:pigment,uniforms,detail,
    columns:detail.pick(149,82,42),rows:detail.pick(64,36,16)})
  bodies(group,{name:'Cork · springing cup lichens',geometry:cups(detail),pose,paint:cupsPaint,
    detail,uniforms,side:DoubleSide,copies:copiesOf(loose(own.count,9),i=>{
      const side=i%3?1:-1
      const x=roll.range(-2.61,1.97)+.107*(own.layout-1)
      return [[x,side*roll.range(.831,.978),roll.range(-.592,.569),roll.range(.351,1.083)],
        [roll.range(0,33),0,0,0]]
    })})
}
