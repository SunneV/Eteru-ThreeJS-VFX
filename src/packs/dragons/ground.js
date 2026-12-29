import {Vector3} from 'three'
import {bodies,copiesOf,groundBlow,mark,motes} from '../../core/formKit/index.js'
import {stoneGeometry,stoneSurface,stoneTones} from '../../core/matter/stone.js'
import {grit,gritTile} from '../../core/matter/grit.js'
import {light} from './light.js'
import {STORM} from './timing.js'
import {dragonWave} from './wave.js'

// What the dragon does to the ground: its shadow, the blow of its landing with
// a cloud and flying rock, the web that lightning burns into the earth, and the
// dust its wings and its roar drive away.
const {take,slams,roars,leaps}=STORM
const shadow=`
uniform vec4 uUnder,uSpan;
uniform float uT;
vec4 mark(vec2 p,float r,float a){
  // One soft mass under the body, a wider and weaker one under its wings.
  vec2 q=p-uUnder.xy,go=uSpan.xy,q1=vec2(dot(q,go),dot(q,vec2(-go.y,go.x)));
  float high=uUnder.z,near=exp(-high*.22),body1=exp(-dot(q1*vec2(.30,.62),q1*vec2(.30,.62))/(1.+high*.25)),wing=exp(-dot(q1*vec2(.24,.085),q1*vec2(.24,.085))/(1.+high*.1));
  float dark=(.62*body1+.34*wing*uSpan.z)*near;
  return vec4(vec3(.002,.003,.006),clamp(dark,0.,.86)*smoothstep(24.,17.,r));
}
`
// Lightning that runs through the earth leaves a tree of glass.
const scar=grit+`
uniform float uT;
uniform vec3 deep,body,glow;
vec4 mark(vec2 p,float r,float a){
  float t=uT-${slams.toFixed(2)};
  if(t<0.)discard;
  vec4 w=grit(vec3(p*.16,3.)),w2=grit(vec3(p*.5+w.xy,7.));
  // Branches run outwards: the noise is long along the way and short across it.
  vec2 way=vec2(cos(a),sin(a));
  vec4 b1=grit(vec3(way*(2.6+.16*r)+(w.xy-.5)*.9,r*.16)),b2=grit(vec3(way*(6.5+.5*r)+(w2.xy-.5)*1.1,r*.34+5.));
  float vein=abs(2.*b1.x-1.),fine=abs(2.*b2.x-1.),grown=14.*(1.-exp(-t*9.))*(.6+.6*w.y),fork=a;
  float line=max(smoothstep(.055,.0,vein),smoothstep(.06,.0,fine)*smoothstep(.5,.1,vein)*.7)*smoothstep(grown,grown-3.,r)*smoothstep(.8,2.4,r);
  float roar=smoothstep(${roars.toFixed(2)},${(roars+.2).toFixed(2)},uT)*(1.-smoothstep(${(roars+2).toFixed(2)},${(roars+3).toFixed(2)},uT));
  float run=grit(vec3(r*.8-uT*4.,fork,2.)).x,hot=exp(-t*1.6)*1.5+.07*exp(-t*.2)+roar*(.10+.9*run*run);
  hot*=line*(1.-smoothstep(${(leaps+.6).toFixed(2)},${(leaps+2.4).toFixed(2)},uT));
  // Burnt earth around it.
  float burnt=.34*smoothstep(9.,1.,r)*smoothstep(0.,.1,t)*(.5+.5*w2.y)*(1.-smoothstep(${(take-1.5).toFixed(2)},${take.toFixed(2)},uT));
  vec3 col=mix(mix(deep,body,.6),glow,clamp(hot*.8-.1,0.,1.))*hot*1.7;
  return vec4(col/max(.02,max(burnt,min(1.,hot))),max(burnt,min(1.,hot)));
}
`
// Slabs that the landing breaks out of the ground and tips outwards. seat:
// angle, distance, size, number.
const slab=`
uniform float uT;
varying float vHot;
void pose(inout vec3 p,inout vec3 n){
  float t=uT-${slams.toFixed(2)}-seat.y*.012;
  vHot=max(0.,t);
  float up=t<0.?0.:1.-exp(-t*15.)*cos(t*19.),sinks=smoothstep(${(take-2.6).toFixed(2)},${(take-.4).toFixed(2)},uT+trait.x*.6);
  if(up<=0.||sinks>=1.){p=vec3(0.);return;}
  vec3 cut=vec3(.75+.9*trait.x,.34+.30*trait.y,.8+.7*trait.z);
  p*=cut;n/=cut;
  mat2 lean=spun(-(.35+.75*trait.w)*up),face=spun(trait.x*6.3),round1=spun(seat.x);
  p.xz=face*p.xz;n.xz=face*n.xz;p.yz=lean*p.yz;n.yz=lean*n.yz;
  p*=seat.z;p.z+=seat.y;p.y+=seat.z*(mix(-1.1,.12+.18*trait.y,up)-1.3*sinks);
  p.xz=round1*p.xz;n.xz=round1*n.xz;n=normalize(n);
}
`
const slabPaint=stoneSurface+light+`
varying float vHot;
vec4 paint(Hit h){
  vec3 at=h.rest*h.seat.z*1.1;
  vec3 col=.45*stoneLight(at,fract(h.seat.w*.37),h.pos,h.normal,h.seat.z,exp(-vHot*2.2),vec3(0.,2.,0.)-h.pos,2.4*exp(-vHot*2.6),deep,body,glow);
  vec3 f=normalize(uFlash.xyz-h.pos),g=normalize(uLamp.xyz-h.pos);
  col+=vec3(.014,.019,.028)*(.4+.9*grit(at*3.).x)*(vec3(.6,.75,1.)*reaches(uFlash,h.pos,26.)*1.3*max(0.,dot(h.normal,f))+mix(body,glow,.4)*reaches(uLamp,h.pos,5.)*2.*max(0.,dot(h.normal,g)));
  return vec4(col*vec3(.62,.82,1.15),1.);
}
`
// Dust that is driven out along the ground. seat: angle, distance, start,
// number; trait x size, y pace, z height.
const dust=`
uniform float uT;
vec4 mote(float x){
  float t=uT+(x-life)*${take.toFixed(1)}-seat.z;
  if(t<0.||t>2.6)return vec4(0.);
  float far=seat.y+(9.+13.*trait.y)*(1.-exp(-t*(1.3+trait.y)));
  vec3 p=vec3(sin(seat.x)*far,.25+trait.z*(1.6*(1.-exp(-t*2.))+.35*t),cos(seat.x)*far)+wander(t*.16+seat.w,seat.w)*.5*t;
  return vec4(p,(.35+1.15*trait.x)*(.35+1.5*(1.-exp(-t*1.6))));
}
`
const speck=grit+`
uniform float uT;
uniform vec4 uFlash;
uniform vec3 body,glow;
vec4 speck(vec2 f,float speed){
  float r=length(f);
  if(r>1.)discard;
  vec4 a=grit(vec3(f*1.1+vSeat.w*3.,vSeat.w+uT*.25)),b=grit(vec3(f*2.6+a.xy,vSeat.w*2.+uT*.4));
  float thick=smoothstep(1.,.15,r+.75*(a.x-.5)+.5*(b.x-.5)),t=uT-vSeat.z;
  float cover=thick*smoothstep(0.,.12,t)*(1.-smoothstep(.7,2.4,t))*.34;
  vec3 col=mix(vec3(.010,.016,.030),vec3(.034,.050,.086),.5+.5*f.y*.6+.6*(b.y-.5));
  col+=mix(body,glow,.4)*uFlash.w/(1.+dot(uFlash.xyz,uFlash.xyz)/900.)*.055*(.4+b.z);
  return vec4(col,cover);
}
`
export function dragonGround(group,{roll,uniforms,detail,recipe}){
  const own={...uniforms,uGrit:{value:gritTile()},uUnder:{value:[0,0,0,0]},uSpan:{value:[0,1,1,0]}},prey={value:new Vector3(0,.05,.6)}
  mark(group,{name:'Shadow of the dragon',radius:24,uniforms:own,detail,paint:shadow,order:1,y:.03})
  mark(group,{name:'Burnt by lightning',radius:15,uniforms:own,detail,paint:scar,order:1,y:.035})
  const blow=groundBlow(group,{roll,uniforms:{...uniforms,prey},detail,take,hits:slams,ends:take-1,smoke:slams+2.9,reach:13,wall:false,pace:.95,cloud:[0,0,-8.5],skin:'storm',
    matter:{dome:false,plume:{rise:.52,spread:1.7,cap:0,tall:.6,puffs:11,power:1.5,lamp:3,cool:5,char:13,throw:1.3,cover:.9,dark:'vec3(.003,.007,.016)',pale:'vec3(.018,.034,.066)'},rubble:{count:150}}})
  const wave=dragonWave(group,{roll,uniforms:own,detail,take})
  const slabs=detail.copies(30,9)
  bodies(group,{name:'Broken slabs',geometry:stoneGeometry(detail.pick(3,2,1),31),uniforms:{...own,...stoneTones('storm')},detail,pose:slab,paint:slabPaint,
    copies:copiesOf(slabs,i=>[[i/slabs*6.2832+roll.range(-.16,.16),i%3?roll.range(5.6,8.4):roll.range(3.6,5.2),i%3?roll.range(.7,1.6):roll.range(.35,.75),i+roll.next()],[roll.next(),roll.next(),roll.next(),roll.next()]])})
  const waves=[[slams,1,26],[roars+.05,.8,18],[roars+.9,.6,10],[leaps+.15,1,20]],rows=waves.flatMap(([t,wide,n])=>Array.from({length:detail.copies(Math.round(n*detail.pick(1,.6,.3)),4)},(_,i)=>[[i/n*6.2832+roll.range(-.2,.2)+wide,roll.range(1.5,4.5)*wide,t+roll.range(0,.14),roll.range(0,9)],[roll.next(),roll.next(),roll.next(),0]]))
  motes(group,{name:'Driven dust',uniforms:own,detail,mote:dust,speck,stretch:.5,blending:1,order:4,copies:copiesOf(rows.length,i=>rows[i])})
  return {under:own.uUnder.value,span:own.uSpan.value,blow:(T,force)=>{blow(T);wave(T,force)}}
}
