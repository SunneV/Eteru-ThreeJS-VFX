import {DoubleSide,PlaneGeometry,Vector3,Vector4} from 'three'
import {bodies,copiesOf,surface} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {clamp} from '../../../shared/meadow/motion.js'
import {shore,wakePath} from './current.js'
import {water} from './scores.js'

const ripples=frame+shore+`
uniform vec4 uSoles[6];
uniform vec3 uPads[6];
uniform vec4 uChest;
// Elliptical pressure well aligned with the last joint. A capsule has
// a flat floor and pinches into lobes when the upper foot is foreshortened.
vec4 contact(vec2 p,int i){
  vec4 bank=uSoles[i];
  vec2 rel=p-mix(bank.xy,bank.zw,.557),rail=bank.zw-bank.xy;
  float span=length(rail);
  vec2 axis=rail/max(.001,span);
  float load=max(0.,water-uPads[i].y+.005);
  float width=.092+.72*load;
  float stretch=width/(width+.458*span);
  vec2 along=axis*dot(rel,axis);
  vec2 q=rel-along*(1.-stretch);
  float r=max(.0001,length(q));
  vec2 slope=(rel-along*(1.-stretch*stretch))/(width*r);
  return vec4(r/width,load,slope);
}
`
const depress=ripples+`
void pose(inout vec3 p,inout vec3 n){
  vec2 pt=p.xy*vec2(11.78,8.72);
  float wind=.923+.91*uFlow.x;
  float bend=lattice(vec3(pt*1.964-uT*.113,uPattern+.126*uT));
  vec2 wave=vec2(9.26,-5.671);
  float broad=dot(pt,wave)-uT*3.1+uPattern+10.27*bend;
  float fine=dot(pt,vec2(17.57,13.2))+uT*4.74-19.76*bend;
  float h=(.0023*sin(broad)+.00137*sin(fine))*wind;
  vec2 gradient=.0023*cos(broad)*wave+.00137*cos(fine)*vec2(17.57,13.2);
  gradient*=wind;
  for(int i=0;i<6;i++){
    vec4 dip=contact(pt,i);
    if(dip.x>2.87||dip.y<.0001)continue;
    float q=dip.x;
    float lip=(q-1.42)*2.324;
    float centre=bell(q),raised=.204*bell(lip);
    h+=dip.y*(raised-centre);
    float slope=dip.y*(2.*q*centre-4.648*lip*raised);
    gradient+=dip.zw*slope;
  }
  p=vec3(pt.x,water+h,pt.y);
  n=normalize(vec3(-gradient.x,1.,-gradient.y));
}
`

const glass=cold=>ripples+`
vec4 paint(Hit h){
  vec2 p=h.pos.xz;
  float dist=beach(p);
  if(dist>=1.)discard;
  vec3 n=h.normal,v=h.view;
  vec2 wind=vec2(.124*uT+.06*breeze.x,.076*uT);
  float vein=lattice(vec3(2.94*p-wind,uPattern+.128*uT));
  float stain=strata(vec3(.924*p+.39*n.xz-wind*.151,uPattern));
  float facet=lattice(vec3(p*16.1-wind*4.,vein*1.67));
  float rim=dist+.153*(stain-.52)+.051*(vein-.5);
  float alpha=(1.-smoothstep(.72,.961,rim))*(1.-smoothstep(.938,1.,dist));
  float hollow=0.,shadow=0.,ridge=0.,meniscus=0.;
  for(int i=0;i<6;i++){
    vec4 dip=contact(p,i);
    if(dip.x>2.87||dip.y<.0001)continue;
    float q=dip.x+.097*(facet-.5);
    float pressure=smoothstep(.0,.044,dip.y);
    hollow+=pressure*bell(1.78*q);
    shadow+=pressure*bell((q-.59)*1.84);
    float lip=pressure*bell((q-1.409)*6.67);
    float lit=dot(dip.zw,vec2(-.681,.723));
    ridge+=lip*(.22+.78*facet)+.17*pressure*bell((q-2.101)*8.88);
    meniscus+=lip*(.013+.763*smoothstep(-1.,8.,lit));
  }
  n=normalize(n+vec3(.049*(vein-.41),0.,.042*(facet-.47)));
  vec3 ray=reflect(-v,n);
  float light=dot(ray,normalize(vec3(-.349,.706,-.328)));
  float sheen=pow(max(0.,light),411.)+.135*pow(max(0.,light),16.);
  float foam=pow(max(0.,dot(ray,normalize(vec3(.51,.514,-.515)))),64.);
  float canopy=smoothstep(.21,.797,strata(vec3(p*.516+1.46*ray.xz+vein*.126,uPattern)));
  float bloom=pow(.5+.5*cos(stain*14.+vein*5.15+1.54*n.z),11.);
  float dim=1.-.517*bell(length((p-uChest.xz)*vec2(.914,1.748)));
  vec3 pool=${cold?'vec3(.032,.086,.173)':'vec3(.004,.076,.081)'};
  vec3 sky=${cold?'vec3(.341,.596,.844)':'vec3(.059,.416,.489)'};
  vec3 c=mix(pool*.413,sky,(.116+.643*canopy)*(.212+.706*stain));
  c+=mix(pool,sky,.29)*(.117*bloom+.34*fresnel(n,v,2.7));
  float trees=smoothstep(.528,.688,lattice(vec3(p*vec2(.96,.46)+3.24*ray.xz,vein*1.83)));
  c+=trees*vec3(.104,.081,.017)*(.238+.762*canopy);
  c*=dim*(${cold?'.877':'.747'}-.352*min(1.,shadow+.354*hollow));
  c+=vec3(.418,.757,.876)*(.473*sheen+.128*foam+.085*ridge*(.18+vein));
  c+=vec3(.451,.812,.942)*meniscus*(.109+.351*facet);
  float wall=pow(max(0.,1.-n.y),.647);
  c+=vec3(.381,.574,.593)*wall*(.493+.792*trees);
  float cover=.687+.073*ridge-.134*hollow+.138*sheen-.329*(1.-dim);
  return vec4(c,clamp(cover,.327,.951)*alpha);
}
`

const rows=30,lifetime=1.473
const trace=frame+shore+`
uniform vec4 uTrace[${rows*6}];
vec3 surface(vec2 q){
  float t=q.x*${rows-1}.0;
  int i=min(${rows-2},int(t))*6+int(seat.x);
  vec4 a=uTrace[i],b=uTrace[i+6];
  float u=t-float(i/6);
  vec4 last=mix(a,b,u);
  vec2 left=uTrace[max(int(seat.x),i-6)].xz-b.xz;
  vec2 right=a.xz-uTrace[min(${rows*6-6}+int(seat.x),i+12)].xz;
  vec2 motion=mix(left,right,u);
  vec2 dir=motion/max(.022,length(motion));
  float wet=smoothstep(-.02,.043,water-last.y);
  float speed=smoothstep(.013,.113,length(motion));
  float scale=wet*speed*(1.-q.x)*smoothstep(0.,.085,q.x);
  scale*=.914+.086*cos(17.12*q.x+seat.x*.717);
  float life=sqrt(q.x+.026)-.161;
  float shear=sin(14.84*q.x+seat.x*.713+uT*1.27);
  float radius=life*(.477+.214*seat.z+.031*shear)+(.038+.118*q.x)*(2.*q.y-1.);
  vec2 p=last.xz+vec2(dir.y,-dir.x)*radius*seat.y;
  return vec3(p.x,water+.007+.041*sin(3.141593*q.y)*scale,p.y);
}
`
const foam=frame+shore+`
vec4 paint(Hit h){
  float q=h.uv.y;
  float light=smoothstep(.009,.051,h.pos.y-water);
  float cut=lattice(vec3(h.pos.xz*17.62,uPattern+.658*uT));
  float ridge=sin(3.141593*q);
  float strip=pow(max(0.,ridge),1.49);
  float fleck=smoothstep(.26,.71,cut+.093*sin(27.15*h.uv.x));
  float side=.47+.47*smoothstep(-.4,.74,h.seat.y*cos(h.uv.x*9.471+.137*uT));
  vec3 tint=mix(vec3(.012,.153,.273),vec3(.677,.929,.996),light*cut+.076);
  return vec4(tint,strip*light*side*(.071+.37*cut+.259*fleck)*(1.-smoothstep(.73,.917,beach(h.pos.xz))));
}
`

export function pond({group,detail,uniforms,duration},actor,cold){
  const steps=Math.round(duration*30)
  const trail=wakePath(actor,0,duration,steps)
  const soles=Array.from({length:6},()=>new Vector4())
  const tracePoints=Array.from({length:6*rows},()=>new Vector4())
  uniforms.uSoles={value:soles}
  uniforms.uTrace={value:tracePoints}
  const geometry=new PlaneGeometry(1,1,detail.pick(208,128,64),detail.pick(159,96,46))
  bodies(group,{name:'Water · six pressure wells and capillary rims',detail,uniforms,
    side:DoubleSide,geometry,pose:depress,paint:glass(cold),transparent:true,order:4})
  surface(group,{name:'Water · travelling wakes from six independent feet',detail,uniforms,
    copies:copiesOf(12,i=>[[i>>1,i%2?1:-1,(i>>2)*.34,0],[0,0,0,0]]),
    shape:trace,paint:foam,columns:detail.pick(54,36,18),rows:detail.pick(6,5,3),
    transparent:true,order:5,flat:true})
  const point=new Vector3()
  const {uChest,uAttitude,uBones,uPads}=uniforms
  return ({time})=>{
    const chest=uChest.value
    for(let i=0;i<6;i++){
      point.copy(uBones.value[i*5+2]).applyMatrix3(uAttitude.value).multiplyScalar(chest.w).add(chest)
      const toe=uPads.value[i]
      soles[i].set(point.x,point.z,toe.x,toe.z)
    }
    for(let j=0;j<rows;j++){
      const t=clamp(time-lifetime*j/(rows-1),0,duration)*steps/duration
      const k=Math.min(steps-1,Math.floor(t))
      for(let i=0;i<6;i++)tracePoints[j*6+i].lerpVectors(trail[6*k+i],trail[6*k+i+6],t-k)
    }
  }
}
