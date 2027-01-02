import {Vector3} from 'three'
import {bodies,copiesOf,groundBlow,mark,motes} from '../../core/formKit/index.js'
import {stoneGeometry,stoneSurface,stoneTones} from '../../core/matter/stone.js'
import {grit,gritTile} from '../../core/matter/grit.js'
import {light} from './light.js'
import {marched} from './marched.js'
import {STORM,TARGET} from './timing.js'
import {dustWave} from '../../core/matter/dustWave.js'

// What the dragon does to the ground: its shadow, the rock that flies
// where its breath goes off (the blow itself is in onslaught.js), the bowl and
// the web that lightning burns into the earth, the broken rock that stands
// around it when it lands there, and the dust it drives away.
const {take,opens,brakes,spits,widens,spent,slams,roars,leaps,lands}=STORM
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
const scar=`
vec4 mark(vec2 p,float r,float a){
  float t=uT-${(widens+.06).toFixed(2)},t2=uT-${slams.toFixed(2)};
  if(t<0.)discard;
  vec4 w=grit(vec3(p*.16,3.)),w2=grit(vec3(p*.5+w.xy,7.));
  // Branches run outwards: the noise is long along the way and short across it.
  vec2 way=vec2(cos(a),sin(a));
  vec4 b1=grit(vec3(way*(2.6+.16*r)+(w.xy-.5)*.9,r*.16)),b2=grit(vec3(way*(6.5+.5*r)+(w2.xy-.5)*1.1,r*.34+5.));
  float vein=abs(2.*b1.x-1.),fine=abs(2.*b2.x-1.),grown=14.*(1.-exp(-t*9.))*(.6+.6*w.y),fork=a;
  // A crack: a thread of light deep in it, its glow on both walls, a burnt lip.
  float there=smoothstep(grown,grown-3.,r)*smoothstep(.8,2.4,r),near1=min(vein,mix(1.,fine*1.15+.012,smoothstep(.5,.1,vein)))*clamp(r/(2.9+.18*r),1.,4.);  // as thin far out as near the middle
  // Seen flat along the ground a thread is thinner than a pixel: it grows weak
  // there, it does not break into dashes.
  float flat1=fwidth(near1),edge=smoothstep(10.8,7.6,r+1.6*(w.y-.5));
  float line=(smoothstep(.030+flat1,.004,near1)*.03/(.03+flat1)+.42*exp(-near1*30.))*there*edge*smoothstep(.30,.06,flat1),lip=smoothstep(.13,.05,near1)*there*edge;
  float roar=smoothstep(${roars.toFixed(2)},${(roars+.2).toFixed(2)},uT)*(1.-smoothstep(${(roars+2).toFixed(2)},${(roars+3).toFixed(2)},uT));
  float run=grit(vec3(r*.8-uT*4.,fork,2.)).x,fed=1.-smoothstep(${(spent-.05).toFixed(2)},${(spent+.9).toFixed(2)},uT),hot=fed*(.5+1.5*run)+step(0.,t2)*1.3*exp(-t2*1.8)+.16*exp(-t*.14)+roar*(.12+1.0*run*run);
  // Its light has died before it lands: the ground answers its weight, not the sky.
  hot*=1.-.94*smoothstep(${(lands-.8).toFixed(2)},${(lands-.3).toFixed(2)},uT)*(1.-step(0.,t2));
  hot*=line*(1.-smoothstep(${(leaps+.6).toFixed(2)},${(leaps+2.4).toFixed(2)},uT));
  // Burnt earth around it.
  // The bowl that the breath has cut: its near wall lies in the dark, its far
  // rim catches the moon.
  float away1=1.-smoothstep(${(take-1.5).toFixed(2)},${take.toFixed(2)},uT),deepAt=smoothstep(8.6+1.6*(w.z-.5),4.2,r)*smoothstep(0.,.5,t),burnt=max(.34*smoothstep(12.,1.,r)*smoothstep(0.,.1,t)*(.5+.5*w2.y),max(.80*deepAt,.72*lip))*away1;
  vec3 col=mix(mix(deep,body,.6),glow,clamp(hot*.8-.1,0.,1.))*hot*1.7;
  return vec4(col,max(burnt,min(1.,hot)));
}
// It lies on what is there, over every stone and down every slope, not on a
// sheet that hangs over the earth.
void main(){
  vec3 d;float at=through1(d).y;
  if(uSoftDistance<=0.)at=d.y<0.?(.035-vEye.y)/d.y:1e6;
  vec3 p=vEye+d*at,mid=(uLow+uHigh)*.5;
  if(any(greaterThan(abs(p-mid),(uHigh-uLow)*.5-.012)))discard;
  float r=length(p.xz);
  gl_FragColor=mark(p.xz,r,r>1e-4?atan(p.z,p.x):0.)*smoothstep(1.15,.35,p.y);
  if(gl_FragColor.a<.004)discard;
}
`
// Slabs that the landing breaks out of the ground and tips outwards. seat:
// angle, distance, size, number.
const slab=`
uniform float uT;
varying float vHot;
void pose(inout vec3 p,inout vec3 n){
  // Two of three stand up where the breath strikes, the rest where it lands.
  float t=uT-(mod(floor(seat.w),3.)<1.5?${(widens+.10).toFixed(2)}:${slams.toFixed(2)})-seat.y*.018;
  vHot=max(0.,t);
  float up=t<0.?0.:1.-exp(-t*15.)*cos(t*19.),sinks=smoothstep(${(take-2.6).toFixed(2)},${(take-.4).toFixed(2)},uT+trait.x*.6);
  if(up<=0.||sinks>=1.){p=vec3(0.);return;}
  vec3 cut=vec3(.75+.9*trait.x,.34+.30*trait.y,.8+.7*trait.z);
  p*=cut;n/=cut;
  mat2 lean=spun(-(.35+.75*trait.w)*up),face=spun(trait.x*6.3),round1=spun(seat.x);
  p.xz=face*p.xz;n.xz=face*n.xz;p.yz=lean*p.yz;n.yz=lean*n.yz;
  p*=seat.z;p.z+=seat.y;p.y+=seat.z*(mix(-1.1,-.16+.18*trait.y,up)-1.3*sinks)-.10*max(0.,seat.y-3.8);
  // What it lands on is thrown up first and falls back to where it stays.
  if(mod(floor(seat.w),3.)>1.5&&t>0.){float fall=max(0.,t*(5.2+3.*trait.y)-9.8*t*t);p.y+=fall;p.z+=min(1.,t*2.)*.9;}
  p.xz=round1*p.xz;n.xz=round1*n.xz;n=normalize(n);
  // Everything jumps once more under its weight.
  float again=uT-${slams.toFixed(2)};
  if(again>0.)p.y+=.5*trait.w*exp(-again*5.)*abs(sin(again*13.));
}
`
const slabPaint=stoneSurface+light+`
varying float vHot;
vec4 paint(Hit h){
  vec3 at=h.rest*h.seat.z*1.1;
  vec3 col=.45*stoneLight(at,fract(h.seat.w*.37),h.pos,h.normal,h.seat.z,exp(-vHot*2.2),vec3(0.,2.,0.)-h.pos,2.4*exp(-vHot*2.6),deep,body,glow);
  vec3 f=normalize(uFlash.xyz-h.pos),g=normalize(uLamp.xyz-h.pos);
  col+=vec3(.014,.019,.028)*(.4+.9*grit(at*3.).x)*(vec3(.6,.75,1.)*reaches(uFlash,h.pos,26.)*1.3*max(0.,dot(h.normal,f))+mix(body,glow,.4)*reaches(uLamp,h.pos,5.)*2.*max(0.,dot(h.normal,g)));
  return vec4(col*vec3(.74,.80,.88)*(.55+.9*grit(at*2.1+3.).y),1.);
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
  vec3 p=vec3(sin(seat.x)*far,.25+trait.z*(1.6*(1.-exp(-t*2.))+.35*t),cos(seat.x)*far+trait.w)+wander(t*.16+seat.w,seat.w)*.5*t;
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
  const own={...uniforms,uGrit:{value:gritTile()},uUnder:{value:[0,0,0,0]},uSpan:{value:[0,1,1,0]}},prey={value:new Vector3(TARGET[0],.05,TARGET[2])}
  mark(group,{name:'Shadow of the dragon',radius:24,uniforms:own,detail,paint:shadow,order:1,y:.03})
  const burnt=marched(group,{name:'Burnt by lightning',order:1,steps:1,uniforms:own,paint:scar})
  burnt.span(new Vector3(-15,-3.4,-15),new Vector3(15,1.2,15));burnt.fit(-3.4)
  const blow=groundBlow(group,{roll,uniforms:{...uniforms,prey},detail,take,hits:widens+.03,hold:spent-widens,ends:take-1,smoke:roars-.4,reach:15,wall:false,pace:.80,skin:'storm',
    mass:true,swept:lands-.3})
  const wave=dustWave(group,{roll,uniforms:own,detail,take,blows:[[opens+.22,.55,17],[spits+.08,.62,22],[widens+.06,.85,30],[spent+.03,1.1,34],[slams-.01,1.9,17],[leaps+.12,.75,16]],look:{fine:1.7,dense:1.7,tall:.80,shine:.050,near:6.4}})
  const slabs=detail.copies(30,9)
  bodies(group,{name:'Broken slabs',geometry:stoneGeometry(detail.pick(3,2,1),31),uniforms:{...own,...stoneTones('storm')},detail,pose:slab,paint:slabPaint,
    copies:copiesOf(slabs,i=>[[i/slabs*6.2832+roll.range(-.16,.16),i%3?roll.range(4.4,6.2):roll.range(3.4,4.8),i%3?roll.range(.7,1.6):roll.range(.35,.75),i+roll.next()],[roll.next(),roll.next(),roll.next(),roll.next()]])})
  const waves=[[brakes-.5,1.6,22,-17],[brakes+.5,1.4,14,-16],[spits+.08,1.2,26,1],[widens+.1,1.4,30,1],[spent+.1,1.6,24,1],[slams,1,26,0],[roars+.05,.8,18,0],[roars+.9,.6,10,0],[leaps+.15,1,20,0]],rows=waves.flatMap(([t,wide,n,z])=>Array.from({length:detail.copies(Math.round(n*detail.pick(1,.6,.3)),4)},(_,i)=>[[i/n*6.2832+roll.range(-.2,.2)+wide,roll.range(1.5,4.5)*wide,t+roll.range(0,.14),roll.range(0,9)],[roll.next(),roll.next(),roll.next(),z]]))
  motes(group,{name:'Driven dust',uniforms:own,detail,mote:dust,speck,stretch:.5,blending:1,order:4,copies:copiesOf(rows.length,i=>rows[i])})
  return {under:own.uUnder.value,span:own.uSpan.value,blow:(T,force)=>{burnt.mesh.visible=T>widens+.06;blow(T);wave(T,force)}}
}
