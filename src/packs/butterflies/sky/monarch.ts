import {AdditiveBlending} from 'three'
import {bodies,copiesOf,mark,motes,surface} from '../../../core/formKit/parts.js'
import {stone} from '../../../core/formKit/solids.js'
import {frame} from '../habitat.js'

// The gaps between coals form the channels of the returning fire.
export const landing=`
vec3 landing(float slot){
  float a=turn*slot/uCount+uPattern;
  float r=2.51+.45*sin(3.*a+uPath)+.21*cos(2.*a);
  vec2 p=unitAt(a)*r;
  return vec3(p.x,.27+.061*sin(7.*a),p.y);
}
`
const hearth=frame+landing+`
float rushAt(float t,float slot){return bell((t-uBirth*(.81+.049*cos(slot*5.)))*3.2);}
float gust(float t){return grow(t-uLaunch-.035,8.)*outAt(uLaunch+.18,uLaunch+.97,t);}
float downdraft(float t){return .76*gust(t)+grow(t-uHit,7.)*outAt(uHit+.13,uHit+1.12,t);}
float temper(float t,float slot){
  float arrival=grow(t-.082*slot,4.)*outAt(uBirth+.01,uBirth+1.7,t);
  float last=t-uReturn+.059*cos(slot*4.);
  float flash=grow(last+.18,15.)*outAt(.13,.84,last);
  return arrival+.91*downdraft(t)+1.2*flash;
}
vec3 coalAt(float slot,float t){
  vec3 p=landing(slot);
  float j=slot/uCount;
  p.y-=.49*outAt(.05,.71,t-.31*j);
  p.y-=.67*smoothstep(uReturn+.25,uDuration-.075,t-.042*j);
  return p;
}
`
const tumbling=hearth+`
void pose(inout vec3 p,inout vec3 n){
  float v=seat.x;
  vec3 centre=coalAt(v,uT);
  float j=trait.x;
  float strike=downdraft(uT);
  p*=vec3(1.,.72,1.18)*seat.w;
  float roll=seat.y+.35*strike+uDirection*.94*outAt(.04,uBirth,uT);
  p.xz=spun(roll)*p.xz;n.xz=spun(roll)*n.xz;
  p.xy=spun(.21*strike)*p.xy;n.xy=spun(.21*strike)*n.xy;
  centre.xz+=unitAt(seat.y)*(seat.z+strike*.16);
  centre.y-=.165+.08*j;
  centre.y+=strike*(.04+j*.13);
  p+=centre;
}
`
const coals=hearth+`
vec4 paint(Hit h){
  if(h.pos.y<.025||uT<.02||uT>uDuration-.075)discard;
  float hot=temper(uT,h.seat.x),n=strata(h.rest*9.+uPattern);
  float life=grow(uT,9.)*outAt(uReturn+.29,uDuration-.08,uT);
  if(life<.86*n)discard;
  vec2 stone=plates(h.rest*4.4+h.trait.y);
  float split=bell((stone.y-stone.x)*17.);
  vec3 charred=mix(vec3(.016,.01,.018),vec3(.11,.055,.044),n);
  vec3 heat=mix(uBody,uGlow,.37*split+.42*hot*n);
  vec3 c=charred*(.59+.8*keyed(h.normal));
  c+=heat*(split+smoothstep(.42,.93,n)*.38)*(.19+1.21*hot);
  return vec4(c,1.);
}
`
const plume=hearth+`
vec3 surface(vec2 q){
  float slot=seat.x,v=q.y;
  vec3 p=coalAt(slot,uT);
  float rush=rushAt(uT,slot);
  float hot=temper(uT,slot);
  float sweep=downdraft(uT);
  float a=turn*q.x+seat.y+sin(v*4.+uT*6.)*.37;
  float reach=.19+1.04*hot+.63*rush;
  vec2 curl=unitAt(a+v*1.6*uDirection)*(.088+.16*seat.z)*sin(2.94*v+.16);
  vec2 shaft=unitAt(seat.y+uT*4.4+5.4*v)*(.083+.27*v)+.072*breeze;
  p.xz*=1.+v*(.49*sweep-.58*rush);
  p.xz=spun(v*rush*uDirection*.91)*p.xz;
  p.xz+=curl+shaft*v;
  p.y+=v*reach*(.78+.22*sin(seat.y+3.*uT))*(1.-.61*sweep);
  return p;
}
`
const fire=hearth+`
vec4 paint(Hit h){
  float v=h.uv.y;
  vec3 p=vec3(h.pos.xz*4.3,v*3.4-5.73*uT);
  float curl=strata(p+strata(.77*p+h.seat.y)*1.6);
  float hot=temper(uT,h.seat.x);
  float bright=smoothstep(.03,.46,uT)*outAt(uReturn+.49,uDuration-.05,uT);
  float veil=smoothstep(.17,.61,curl-v*.46+.067*hot)*bright;
  float ridge=bell((curl-.53-.35*v)*13.);
  vec3 c=mix(uBody,uGlow,clamp(.27+ridge*.56-.37*v+.21*hot,0.,1.));
  return vec4(c*(.41+hot*.61),veil*(.13+.47*hot)*outAt(.84,1.,v));
}
`

// A core of ash rides up with the insect, then changes direction in the
// pressure of its first full stroke and settles between the embers.
const fall=hearth+`
vec4 mote(float q){
  float t=q*uDuration;
  float born=seat.y,age=t-born;
  if(age<0.||age>seat.z)return vec4(0.);
  float v=age/seat.z;
  vec3 p=landing(seat.x);
  float a=trait.x*turn;
  vec2 outward=normalize(p.xz);
  if(born<uBirth){
    // Spirals meet at the seam. Ash then fans out low across the bed,
    // carried by the air from the first sweep instead of rising through it.
    float join=smoothstep(born,uBirth+.074+.25*trait.z,t);
    float open=smoothstep(uBirth-.036,uLaunch-.074,t);
    float wind=grow(t-uLaunch-.041*trait.w,3.8);
    float swirl=join*(1.71+1.51*trait.y)+open*.86+wind*.44;
    float radius=length(p.xz)*(1.-join)+join*(.18+.16*trait.y+open*(.41+trait.z)+wind*1.97);
    p.xz=spun(swirl*uDirection)*outward*radius+unitAt(a)*(.057+.17*wind);
    p.y=mix(p.y,uOrigin+.07+.45*trait.y,join)+.34*sin(join*3.14159);
    p.y=mix(p.y,.056+.22*trait.z,open)+wind*(.36+.55*trait.y)*(1.-wind);
  }else{
    float after=grow(t-max(uHit,born),3.8);
    p.xz=spun(uDirection*after*.87)*p.xz;
    p.xz+=outward*after*(.45+1.33*trait.z)+unitAt(a)*(.13+.33*age)+.11*age*breeze;
    float y=(1.61+2.35*trait.y-2.7*age)*age;
    p.y=max(.034,p.y+y+.16*sin(a+4.*age)*v);
  }
  float live=smoothstep(.0,.13,v)*outAt(.56,1.,v)*outAt(uReturn+.41,uDuration-.07,t);
  return vec4(p,seat.w*live);
}
`
const spark=frame+`
vec4 speck(vec2 f,float speed){
  float d=length(f),core=bell(d*3.);
  vec3 c=mix(uBody,uGlow,.74*core);
  return vec4(c*(.37+.68*vTrait.y+.53*core),outAt(.03,.93,d));
}
`
// The tongues lean inwards, meet beneath the pupa and vent upward. The
// narrowing front and the pressure of the clap move in opposite directions.
const draught=hearth+`
vec3 surface(vec2 q){
  float slot=seat.x,s=q.x,w=q.y-.5;
  float t=uT-.17*s;
  float join=smoothstep(.35,uBirth-.15,t);
  float release=smoothstep(uBirth-.13,uBirth+.53,t);
  vec3 p=landing(slot);
  float v=s*join;
  float h=smoothstep(.0,.79,v);
  float push=downdraft(t);
  float phase=seat.y+7.*v+3.45*t;
  float wing=sin(3.14159*s);
  float lift=.23+.38*seat.z+.15*cos(phase);
  float r=(1.-h)+h*(push*.48+.48*release);
  p.xz=spun(uDirection*(1.07*v+.19*sin(phase)*wing))*p.xz*r;
  p.xz+=unitAt(phase)*(release*.16+wing*.07)*h;
  p.xz+=unitAt(seat.y+v*5.)*wing*w*.35;
  p.y=mix(p.y,uOrigin,h)+wing*lift+.52*wing*w;
  p.y=mix(p.y,.12+.17*seat.z+.18*wing,release*h);
  return p;
}
`
const smoke=hearth+`
vec4 paint(Hit h){
  float s=h.uv.x,w=h.uv.y-.5;
  float heat=strata(vec3(s*5.-3.*uT,6.*w,h.seat.x+uPattern));
  float ray=bell((w+.12*sin(12.*s+4.*uT)+.41*(heat-.5))*25.);
  float veil=bell(w*4.9)*smoothstep(.34,.66,heat);
  float surge=smoothstep(.25,1.26,uT)*outAt(uBirth+.14,uBirth+1.06,uT);
  float fade=sin(s*3.14159);
  vec3 c=mix(uBody,uGlow,.24+.49*ray+.24*heat);
  return vec4(c,fade*(surge+.36*downdraft(uT))*(.81*ray+.64*veil));
}
`

const bed=hearth+`
vec4 mark(vec2 p,float r,float a){
  float n=strata(vec3(p*2.7,uPattern));
  float live=smoothstep(.03,.81,uT)*outAt(uReturn+.4,uDuration-.04,uT);
  float radius=grow(uT,.87)*3.16+.31*(n-.5);
  float ray=a-uPattern+uDirection*.43*(r-2.4);
  float cracks=ink(sin(ray*uCount*.5)+.46*(n-.48),.049);
  float wave=bell((r-4.1*grow(uT-uHit,2.7))*6.)*downdraft(uT);
  wave+=.89*bell((r-3.63*grow(uT-uLaunch-.03,3.1))*5.)*gust(uT);
  float current=bell((r-2.9*outAt(.23,uBirth,uT))*4.3)*outAt(uBirth,uBirth+.53,uT);
  float lit=(.32+.68*n)*(cracks+.18)*(.14+.97*current+.61*wave);
  lit+=.44*wave+.33*bell((uT-uReturn)*4.)*n;
  vec3 c=mix(vec3(.015,.006,.02),uBody,lit)+uGlow*lit*lit*.43;
  return vec4(c,live*max(.79*outAt(radius-.52,radius+.64,r),wave));
}
`
export default function monarch(s){
  const {group,own,detail,uniforms,loose,roll,hit,record}=s
  const base={uniforms,detail}
  bodies(group,{...base,name:'Coal seams',geometry:stone(roll,{detail:detail.pick(3,2,1),cuts:6,radius:.5}),
    pose:tumbling,paint:coals,copies:copiesOf(own.count*5,i=>[
      [i%own.count,roll.range(0,6.28),i<own.count?0:roll.range(.17,.53),i<own.count?.89:roll.range(.26,.65)],
      [roll.next(),roll.next(),0,0]])})
  surface(group,{...base,name:'Flames folding into the updraft',flat:true,transparent:true,blending:AdditiveBlending,
    shape:plume,paint:fire,columns:detail.pick(13,9,5),rows:detail.pick(25,16,8),
    copies:copiesOf(own.count*3,i=>[[i%own.count,roll.range(0,6.28),roll.next(),0],[0,0,0,0]])})
  motes(group,{...base,name:'Ash from the coal bed',fit:true,stretch:1.55,
    copies:copiesOf(loose(3610,486),i=>[
      [Math.floor(i/3)%own.count,i%3===0?roll.range(.22,record.birth):i%3===1?hit+roll.range(-1.36,.1):record.home+roll.range(-.17,.23),
        roll.range(1.34,2.36),roll.range(.009,.032)*detail.pick(1,1.17,1.72)],
      [roll.next(),roll.next(),roll.next(),roll.next()]]),mote:fall,speck:spark})
  surface(group,{...base,name:'Converging fire',flat:true,transparent:true,blending:AdditiveBlending,
    shape:draught,paint:smoke,columns:detail.pick(60,46,26),rows:detail.pick(8,5,3),
    copies:copiesOf(own.count*2,i=>[[i%own.count,roll.range(0,6.28),roll.next(),0],[0,0,0,0]])})
  mark(group,{...base,name:'Bank of hot ash',paint:bed,radius:4.7})
}
