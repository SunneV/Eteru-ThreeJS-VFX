import {copiesOf} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {water,free,skim} from './score.js'

export const reflections=(count,pose)=>copiesOf(count*2,i=>[pose(i%count),[Number(i>=count),0,0,0]])
export const ripple=`
const float water=${water},contactTime=${+(free-skim).toFixed(6)};
uniform vec4 uTrace;
const vec2 basin=vec2(5.96,4.118);
float shore(vec2 xz){return length(xz/basin);}
float ring(vec2 p,float age){
  float r=length(p);
  float q=r-1.863*age;
  float crest=bell(q*8.)-.41*bell((q+.113)*6.31);
  float back=.43*sin(q*21.)*bell((q+.194)*4.193);
  return (crest+back)*exp(-.791*max(0.,age))*smoothstep(0.,.079,age);
}
float wake(vec2 p){
  float age=uT-uHit;
  if(age<0.||age>4.83)return 0.;
  vec2 path=uTrace.zw-uTrace.xy;
  vec2 axis=path/max(.001,length(path));
  vec2 d=p-uTrace.xy;
  float along=dot(d,axis),side=dot(d,vec2(-axis.y,axis.x));
  float glide=smoothstep(.0,contactTime,age);
  float sweep=length(vec2(along-glide*length(path),1.71*side));
  float slip=-.83*bell(9.8*sweep)*smoothstep(.0,.049,age)*outAt(contactTime,contactTime+.158,age);
  float first=ring(d,age)*(.91+.19*along/max(.07,length(d)));
  float second=ring(p-uTrace.zw,age-contactTime);
  return uPower*(first+.806*second+slip)*outAt(3.683,4.83,age);
}
`

export const imaging=ripple+`
vec3 mirror(vec3 p){
  if(trait.x<.5)return p;
  float drift=.022*sin(dot(p.xz,vec2(9.,19.171))+uT*6.79+.586*uPattern);
  drift+=.073*wake(p.xz);
  return vec3(p.x+drift,2.*water-p.y+drift*.36,p.z-drift*.69);
}
`
export const onWater=frame+imaging
export const underWater=ripple+`
vec4 reflection(Hit h,vec4 color){
  if(h.trait.x<.5)return color;
  if(h.view.y<=.001)discard;
  vec2 hit=h.pos.xz+h.view.xz*((water-h.pos.y)/h.view.y);
  float fade=1.-smoothstep(.48,.92,shore(hit));
  fade*=1.-smoothstep(1.34,2.573,water-h.pos.y);
  fade*=1.-smoothstep(.81,1.26,h.pos.y-water);
  if(fade<.054)discard;
  float ripple=.71+.179*sin(51.*hit.y-uT*9.671+8.37*hit.x);
  float tint=ripple*exp(-.297*abs(h.pos.y-water))*fade;
  return vec4(mix(vec3(.006,.036,.089),color.rgb*vec3(.69,.904,1.),tint),color.a);
}
`
