import {AdditiveBlending} from 'three'
import {copiesOf} from '../../../../core/formKit/index.js'
import {flecks,footprint,sheet,skitter} from '../cutKit.js'
import {timing} from './steel.js'

// The first spray is thrown down the skidding edge. The second fans
// out along the countercut. The last two are kicked up by the red steel.
const impacts=timing+skitter+`
vec4 source(float id,float delay){
  if(id<.5)return vec4(scrape(clashAt+delay*.186),clashAt+delay*.186);
  if(id<1.5)return vec4(answer,answerAt+.046*delay);
  if(id<2.5)return uFloor+vec4(0.,0.,0.,.042*delay);
  return uSkip+vec4(0.,0.,0.,.027*delay);
}
vec3 fling(float id,float a,float b,float c){
  float side=a<.27?-1.:1.;
  float phi=(b-.5)*(id<.5?2.45:1.88);
  vec3 v=vec3(cos(phi)*side,sin(phi),(c-.5)*1.78);
  v.xy=spun(id<.5?.71:-.48)*v.xy;
  if(id<.5)v.x-=.33;
  if(id>1.5)v.y=abs(v.y)*.86+.21;
  return normalize(orient(v));
}
`

const motion=`
  float id=seat.x<.34?0.:(seat.x<.78?1.:(seat.x<.92?2.:3.));
  vec4 point=source(id,seat.y*seat.y);
  float age=t-point.w;
  if(age<0.||age>1.42)return vec4(0.);
  vec3 v=fling(id,seat.z,seat.w,trait.y);
  float energy=id<.5?9.8:(id<1.5?14.1:(id<2.5?6.6:3.71));
  float speed=(.12+.88*pow(trait.x,2.1))*energy;
  vec3 p=hop(point.xyz,v*speed,age,14.61,.39);
  float heat=outAt(.16+.27*trait.y,.41+.94*trait.w,age);
  float light=heat*(.63+.59*bell(p.y*11.))*outAt(uDuration-.46,uDuration-.04,t);
  float radius=(.007+.031*pow(trait.z,3.))*(.63+trait.x);
  return vec4(p,radius*light*smoothstep(.0,.021,age));
`
const glitter=`
  float r=dot(f,f);
  vec3 gold=mix(uBody,uGlow,.14+.72*vTrait.y);
  vec3 cold=mix(vec3(.13,.5,1.52),uGlow,vTrait.z);
  vec3 tint=vSeat.x<.22?cold:gold;
  if(vSeat.x>.78)tint=mix(vec3(1.,.092,.014),tint,vTrait.x);
  return vec4(tint*(.98+2.29*bell(3.*r))*uPower,outAt(.01,.95,r));
`

// A few longer fragments retain the tangential velocity of the blow.
// Integrate both ends separately so each line bends as gravity takes over.
const sparks=impacts+`
vec3 surface(vec2 v){
  float id=seat.x;
  vec4 hit=source(id,seat.y*seat.y);
  float age=uT-hit.w;
  float t=max(.0,age-v.x*(.036+.113*trait.y));
  vec3 axis=fling(id,seat.z,seat.w,trait.x);
  float strength=id<.5?12.4:(id<1.5?17.1:6.7);
  vec3 p=hop(hit.xyz,axis*(.39+.61*trait.z)*strength,t,14.61,.38);
  vec3 crosswise=normalize(vec3(-axis.y,axis.x,.016));
  float scale=(.027+.046*trait.y)*(1.-v.x)*smoothstep(.0,.007,t);
  return p+crosswise*((v.y-.5)*scale);
}`
const spall=timing+`
vec4 paint(Hit h){
  float id=h.seat.x;
  float birth=id<.5?clashAt+.186*h.seat.y*h.seat.y:(id<1.5?answerAt:uFloor.w);
  float age=uT-birth;
  float heat=live(0.,.023,.094,.24+.19*h.trait.w,age)*mix(1.,.72,step(.5,id));
  float x=h.uv.x,y=h.uv.y-.5;
  float core=bell(y*6.);
  vec3 tone=id<.5?mix(uBody,vec3(.17,.55,1.4),h.trait.z):uBody;
  vec3 c=mix(tone,uGlow,core*.78*(1.-x));
  return vec4(c*(1.24+core*2.7)*uPower,(1.-x)*bell(3.*y)*heat);
}`

// A travelling air front, tilted to the collision normal, breaks apart
// instead of hovering around the contact as the steel separates.
const shock=timing+`
vec3 surface(vec2 v){
  float id=seat.x,age=uT-mix(clashAt,answerAt,id)-seat.y*.027;
  float a=v.x*turn+seat.w;
  float k=pickUp(age,6.51);
  float bend=.13*sin(a*7.+brush_pattern)+.073*cos(13.*a-seat.w);
  float r=(1.87+1.24*id+.61*seat.z+.41*brush_size+bend)*k;
  float width=(v.y-.5)*(.61+seat.z*.61)*k;
  vec2 section=vec2(cos(a),sin(a))*(r+width);
  vec3 p=vec3(section,.13*sin(3.*a+seat.w)*k);
  p.yz=spun((.41+.84*seat.y)*mix(1.,-1.,id))*p.yz;
  p.xy=spun(mix(.57,-.39,id))*p.xy;
  p.x+=k*(id-.46)*1.42;
  p.y=max(.034,p.y+mix(pinch,answer,id).y);
  return orient(p)+vec3(0.,0.,id*answer.z);
}`
const pressure=timing+`
vec4 paint(Hit h){
  float id=h.seat.x,age=uT-mix(clashAt,answerAt,id)-h.seat.y*.027;
  float t=h.uv.x,w=h.uv.y-.5;
  float flash=live(.0,.024,.062,.36+.11*id,age);
  float smoke=strata(h.pos*2.+brush_pattern+.71*age);
  float ripple=bell(23.*(w+.18*smoke-.11))+.41*bell(7.*w);
  float burst=bell(4.*sin(turn*t*2.+brush_pattern+h.seat.w));
  float light=flash*bell(w*3.)*smoothstep(.24,.76,smoke+.27*burst-.39*age);
  vec3 hue=mix(mix(vec3(.21,.56,1.),uGlow,smoke),mix(uBody,uGlow,smoke*.82),id);
  return vec4(hue*(.46+1.62*burst),light*(ripple+.21*smoke)*uPower);
}`

const scars=timing+`
vec4 mark(vec2 p,float r,float a){
  float t=uT-answerAt,age=uT-uFloor.w;
  vec2 q=p-uFloor.xz;
  float n=strata(vec3(p*vec2(2.,4.),brush_pattern+uT*.16));
  float fault=abs(q.y+.13*(n-.5)+.37*q.x*sideOfField());
  float heat=bell(1.05*q.x)*live(0.,.064,.46,1.39,age);
  float chip=heat*bell(fault*18.)*(.25+3.1*pow(n,2.));
  float flash=bell(2.4*length(p-uSkip.xz))*bell(13.*(uT-uSkip.w));
  float run=pickUp(t-.081,3.8)*3.82;
  float d=abs(p.y-.7-.061*p.x+.74*(n-.5));
  float scorched=live(.13,.33,.79,1.87,t)*bell(1.39*(p.x*sideOfField()-1.36));
  float cut=bell(11.9*d)*scorched*pow(n,2.)*4.;
  float force=live(.0,.051,.23,.54,t)*bell((r-run+.52*n)*6.4);
  float ripple=bell(5.*(length(q)-2.07*pickUp(age,6.)+.23*n))*live(.0,.064,.11,.44,age);
  vec3 c=mix(uDeep*.31,uBody,unit(flash+cut+force+chip+ripple*.31));
  float alpha=unit(scorched*bell(1.82*d)+cut+heat*bell(fault*4.)+chip+force*n+ripple*n+flash);
  return vec4(c*(.36+1.35*n)*uPower,alpha*outAt(uDuration-.39,uDuration-.03,uT)*outAt(6.6,7.36,r));
}`

export function hitEffects(s){
  const {roll,own}=s
  const waves=copiesOf(6,i=>[[i%2,Math.floor(i/2)*.49,roll.next(),roll.next()*6.28],[0,0,0,0]])
  const front=sheet(s,'Air kicked by the two blows',[128,76,45],[8,5,3],shock,pressure,
    {copies:waves,blending:AdditiveBlending})
  const n=own.count*8+23
  const molten=copiesOf(s.detail.pick(n,Math.ceil(n*.7),Math.ceil(n*.45)),(i,count)=>[
    [i/count<.4?0:i/count<.83?1:2,roll.next(),roll.next(),roll.next()],
    [roll.next(),roll.next(),roll.next(),roll.next()]])
  const spray=sheet(s,'Hot filings on the tangent',[14,9,5],[4,2,1],sparks,spall,
    {copies:molten,blending:AdditiveBlending,order:5})
  const stars=flecks(s,'Sparks from both edges and the landing',[2240,1280,537],motion,glitter,{prelude:impacts,stretch:7.8})
  const line=footprint(s,'Drag across the stone',7.4,scars)
  return t=>{
    front.visible=t>1.15&&t<2.74
    spray.visible=t>1.15&&t<s.uniforms.uFloor.value.w+.5
    stars.visible=t>1.15&&t<s.duration-.03
    line.visible=t>2.19&&t<s.duration-.03
  }
}
