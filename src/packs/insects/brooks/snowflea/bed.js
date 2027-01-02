import {DoubleSide,PlaneGeometry,Vector3,Vector4} from 'three'
import {bodies,copiesOf,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {shade} from '../../contact.js'
import {cues,water} from '../scores.js'

export const powder=frame+`
float terrain(vec2 p){
  float x=p.x*uDirection,z=p.y;
  return ${water}+.053*sin(x*1.76+z*.743)+.039*cos(z*2.88-x*1.817)+.019*sin(x*4.52+z*2.31);
}
float border(vec2 p){
  return length(p/vec2(4.981,3.126));
}
`

// Bake footprints once. A print belongs to the actual resolved foot at
// contact, and survives scrubbing back from the end of the second leap.
export function impressions(actor){
  const marks=[]
  const pad=new Vector3()
  const {uPads,uChest,uBones,uAttitude}=actor.uniforms
  for(const [t,tripod,count] of actor.path.stamps){
    actor.pose(t)
    for(let i=0;i<6;i++){
      if(count===3&&(((i>>1)+i)%2)!==tripod)continue
      const toe=uPads.value[i]
      pad.copy(uBones.value[5*i+3]).applyMatrix3(uAttitude.value).multiplyScalar(uChest.value.w).add(uChest.value)
      const mark=new Vector4(toe.x,toe.z,t,count===6&&t>0?t===cues.snowflea.hit?1.52:1.26:1)
      marks.push({mark,foot:i,angle:Math.atan2(pad.z-toe.z,pad.x-toe.x)})
    }
  }
  return marks
}

const maxMarks=66
const field=powder+`
uniform vec4 uMarks[${maxMarks}];
void pose(inout vec3 p,inout vec3 n){
  vec2 q=p.xy*vec2(9.962,6.252);
  float h=terrain(q);
  float margin=smoothstep(.627,.994,border(q));
  float powder=lattice(vec3(q*9.39,uPattern));
  float dune=strata(vec3(q*2.17,uPattern+.5));
  h+=(.017*powder-.009)+margin*(.116+.471*dune);
  float pit=0.;
  vec2 bevel=vec2(0.);
  for(int i=0;i<${maxMarks};i++){
    vec4 printAt=uMarks[i];
    if(printAt.z>uT)continue;
    vec2 d=q-printAt.xy;
    float r=dot(d,d)/(printAt.w*printAt.w);
    if(r>.044)continue;
    float push=smoothstep(.0,.066,uT-printAt.z);
    float cut=.037*printAt.w*exp(-r*169.)*push;
    if(cut>pit){
      pit=cut;
      bevel=338.*d*cut/(printAt.w*printAt.w);
    }
  }
  h-=pit;
  p=vec3(q.x,h,q.y);
  float dx=(terrain(q+vec2(.01,0.))-terrain(q-vec2(.01,0.)))*50.;
  float dz=(terrain(q+vec2(0.,.01))-terrain(q-vec2(0.,.01)))*50.;
  n=normalize(vec3(-dx-bevel.x,1.,-dz-bevel.y));
}
`
const snow=powder+shade+`
vec4 paint(Hit h){
  vec2 p=h.pos.xz;
  float edge=border(p);
  if(edge>1.)discard;
  float dune=strata(vec3(p*2.17,uPattern+.5));
  float arch=lattice(vec3(p*17.27,uPattern));
  float fine=lattice(vec3(p*87.,uPattern+.417));
  float bank=edge+.158*(dune-.5)+.086*(arch-.5)+.039*(fine-.5);
  float alpha=(1.-smoothstep(.76,.958,bank))*(1.-smoothstep(.917,1.,edge));
  float pit=smoothstep(.002,.047,terrain(p)-h.pos.y);
  vec3 n=h.normal;
  vec3 slope=normalize(cross(dFdx(h.pos),dFdy(h.pos)));
  n=normalize(mix(n,slope*sign(dot(slope,n)),.617));
  vec3 ray=reflect(-h.view,n);
  float ice=pow(max(0.,.5+.5*ray.y),9.);
  float sun=keyed(n),grain=.694+.13*arch+.23*fine;
  vec3 blue=vec3(.132,.253,.393),powder=vec3(.867,.961,.987);
  float crust=.101+.524*sun+.269*dune-.487*pit-.104*arch;
  vec3 c=mix(blue,powder,clamp(crust,.02,1.))*grain;
  float crystal=smoothstep(.773,.936,lattice(vec3(219.*p,uPattern+1.)));
  c+=vec3(.716,.886,.98)*crystal*crystal*(ice+.101)*(.53+.47*fine);
  c=mix(c*vec3(.674,.791,.924),c,shadowAt(h.pos));
  vec3 delta=h.pos-uChest.xyz;
  float drop=exp(-2.87*dot(delta.xz,delta.xz))*exp(-.618*delta.y*delta.y);
  c*=1.-.532*drop;
  return vec4(c,alpha);
}
`
// A small elliptical lip remains even at the lowest grid resolution.
const pit=powder+`
vec3 surface(vec2 q){
  float load=smoothstep(0.,.057,uT-seat.z);
  vec2 d=spun(trait.x)*((q-.5)*vec2(.281,.164))*seat.w;
  vec2 p=seat.xy+d;
  float radius=length((q-.5)*2.);
  float height=.015+.026*bell((radius-.746)*7.23)*load;
  return vec3(p.x,terrain(p)+height,p.y);
}
`
const rim=powder+`
vec4 paint(Hit h){
  float pressure=smoothstep(0.,.066,uT-h.seat.z);
  float grain=lattice(vec3(h.uv*10.,uPattern));
  vec2 claw=(h.uv-.5)*2.;
  claw.y=abs(claw.y)-.187*(1.-claw.x)*.5;
  float r=length(claw*vec2(1.18,1.32))+.239*(grain-.5);
  float alpha=(1.-smoothstep(.418,.967,r))*pressure;
  float white=bell((r-.736)*6.52)*(.579+.512*h.uv.y);
  vec3 c=mix(vec3(.086,.184,.307),vec3(.942,.993,1.),white+.164*grain);
  return vec4(c,alpha*.687);
}
`

export function snowfield({group,detail,uniforms},actor){
  const marks=impressions(actor)
  if(marks.length>maxMarks)throw Error('Snow track exceeds the print budget')
  uniforms.uMarks={value:Array.from({length:maxMarks},(_,i)=>marks[i]?.mark??new Vector4(0,0,20,1))}
  const geometry=new PlaneGeometry(1,1,detail.pick(197,119,63),detail.pick(137,86,42))
  bodies(group,{name:'Snow · granular crust compressed by the tarsi',detail,uniforms,geometry,
    side:DoubleSide,pose:field,paint:snow,transparent:true,order:1})
  surface(group,{name:'Snow · raised rims of the footprints',detail,uniforms,
    columns:detail.pick(10,7,5),rows:detail.pick(7,5,4),shape:pit,paint:rim,
    copies:copiesOf(marks.length,i=>[marks[i].mark.toArray(),[marks[i].angle,0,0,0]]),
    transparent:true,flat:true,order:2})
}
