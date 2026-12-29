import {AdditiveBlending,PlaneGeometry} from 'three'
import {bodies,copiesOf,mark,motes,surface} from '../../../core/formKit/parts.js'
import {frame} from '../habitat.js'

// The two orbs are separated along the viewing axis. Their apparent
// diameters approach each other near the first stroke of the wings.
export const landing=`
float arcPhase(float slot){return turn*slot/uCount+uPattern;}
vec3 landing(float slot){
  float a=arcPhase(slot);
  return vec3(1.47*unitAt(a)+vec2(0.,2.34),-1.6);
}
`
const eclipse=frame+landing+`
float pressure(float t){return grow(t-uLaunch,12.)*outAt(uLaunch+.11,uLaunch+.83,t);}
float raysAt(float t){return grow(t-uHit,7.)*outAt(uHit+.21,uHit+1.6,t)+.58*pressure(t);}
float lastAt(float t){return smoothstep(uReturn-.064,uDuration-.085,t);}
float dusk(float t){return smoothstep(.032,.59,t)*outAt(uReturn+.52,uDuration-.07,t);}
float rising(float t){return smoothstep(uBirth-.23,uLaunch+.23,t)*outAt(uShed+.53,uReturn-.09,t);}
float intoOrbit(float t){return outAt(.0,uBirth-.09,t);}
// The moon yields in depth before the hind wings sweep past the rim.
float passage(float t){return smoothstep(uBirth-.39,uLaunch-.08,t)*outAt(uShed+.89,uReturn-.06,t);}
vec3 axisAt(float t){
  return vec3(0.,2.34+.74*rising(t),-1.6-3.24*passage(t));
}
vec3 pathOfMoon(float t){
  float slip=lastAt(t)-intoOrbit(t);
  return axisAt(t)+vec3(3.84*slip*uDirection,slip*(.16+.23*uLayout),.86*slip*slip);
}
vec3 solarPole(float t){return axisAt(t)+vec3(0.,.13+.32*intoOrbit(t)+.37*rising(t),-3.44+2.01*passage(t));}
float separation(float t){return intoOrbit(t)+lastAt(t);}
vec3 rootOfArc(float slot,float t){
  vec3 p=landing(slot)-vec3(0.,2.34,-1.6);
  p.xy=spun(rising(t)*(.74*uDirection+.16*sin(2.*t)))*p.xy;
  return axisAt(t)+p;
}
`

const transit=eclipse+`
// The forward half of the section starts as a sphere. The hidden half
// lies on its axis, ready to form the inside wall as the wing draws light.
void pose(inout vec3 p,inout vec3 n){
  bool moon=seat.x>.5;
  // Light pierces the orbs first. The widening hole frames the folded
  // insect from the rear before its first downstroke lifts both rings.
  float lift=smoothstep(uBirth-.52,uBirth+.44,uT)*outAt(uShed+.53,uReturn-.09,uT);
  float sweep=lift*lift;
  float radius=lift*(moon?.928:.971);
  vec2 outer=unitAt(turn*p.x);
  vec2 section=unitAt(turn*p.y);
  float inner=section.x<0.?sweep:1.;
  float r=radius+(1.-radius)*section.x*inner;
  float depth=1.-.87*radius;
  vec3 local=vec3(r*outer,depth*section.y);
  n=normalize(vec3(section.x*outer*depth,section.y*(1.-radius)*max(inner,.001)));
  p=moon?local*1.429+pathOfMoon(uT):local*1.91+solarPole(uT);
}
`
const light=eclipse+`
vec4 paint(Hit h){
  float f=dusk(uT);
  if(f<.002)discard;
  bool moon=h.seat.x>.5;
  float mu=clamp(dot(h.normal,h.view),0.,1.);
  vec3 body=moon?(h.pos-pathOfMoon(uT))/1.429:(h.pos-solarPole(uT))/1.91;
  vec3 field=body*4.68+uPattern;
  field.xz=spun(uT*.12*uDirection)*field.xz;
  float n=strata(field+strata(field*2.83));
  float peel=moon?1.-n:n;
  if(f<peel*.83+.042)discard;
  float skin=bell(mu*6.);
  float veil=outAt(.0,1.66,uT)*.4;
  if(moon){
    float rock=strata(field*3.1)*.62+.51*n;
    vec3 nrm=normalize(solarPole(uT)-h.pos);
    float back=clamp(.24+dot(h.normal,nrm),0.,1.);
    vec3 c=mix(uDeep*.039,uDeep*.64,rock)+vec3(.07,.08,.09)*(back+veil)*rock;
    c+=mix(uGlow,uBody,.27+.13*sin(uT*1.72))*skin*(.12+back);
    c+=mix(uBody,uGlow,.21)*rising(uT)*bell((length(body.xy)-.795)*32.)*(.46+.47*rock+.54*pressure(uT));
    return vec4(c,1.);
  }
  float wave=sin(field.z*3.+3.34*n+uT*1.4);
  vec3 red=vec3(.98,.163,.029),gold=mix(red,uGlow,.21+.69*n);
  vec3 c=mix(gold,uGlow,n*n)*(.54+.72*mu+.32*n+.21*wave);
  c+=(.011+.12*mu)*uGlow+skin*red*.6;
  // Light flows towards the moon. On the far side the current cools
  // to copper, leaving small incandescent veins in the photosphere.
  float farSide=1.-smoothstep(-.76,.36,body.z+.42*(n-.52));
  float filament=bell((wave+.44*n)*7.);
  vec3 copper=vec3(.94,.28,.05)*(.21+.63*n+.92*filament);
  c=mix(c,c*copper,farSide);
  return vec4(c,1.);
}
`

const halo=eclipse+`
vec3 surface(vec2 q){
  float a=q.x*turn,r=q.y;
  vec3 c=solarPole(uT);
  vec2 e=unitAt(a);
  float surge=raysAt(uT)*uPower;
  c.xy+=e*(1.48+.31*rising(uT)+r*(2.08+.31*uPath+.53*surge));
  float stream=r*r*(1.28+.37*sin(7.*a+uPattern+uT*1.31));
  c.z+=stream+.32*r*sin(4.*a-uT*1.58);
  return c;
}
`
const plasma=eclipse+`
vec4 paint(Hit h){
  float v=h.uv.y;
  vec2 e=unitAt(h.uv.x*turn);
  float spin=uDirection*(uT*.71-1.22*v);
  vec2 p=spun(spin*.12)*e;
  float curl=strata(vec3(p*9.,v*3.-uT*2.4));
  float ray=strata(vec3(29.*p+curl*1.44,v*5.7+spin));
  float flame=bell((v-.225)*4.6)*(ray*.8+curl*.52);
  float light=bell((v-.17)*9.4)+flame+.52*bell((v-.29)*2.1)*ray*ray;
  // A fold seen edge-on must not cut a bright seam into the corona.
  light*=smoothstep(.012,.43,abs(dot(h.normal,h.view)))*smoothstep(0.,.062,v);
  float power=.69+.47*raysAt(uT)-.31*rising(uT);
  vec3 c=mix(vec3(.94,.27,.03),uGlow,.16+.83*curl);
  return vec4(c,dusk(uT)*light*power*outAt(.63,.98,v)*(1.-.79*rising(uT)));
}
`

const loops=eclipse+`
vec3 surface(vec2 q){
  float v=q.y,slot=seat.x;
  vec3 foot=rootOfArc(slot,uT);
  vec3 axis=axisAt(uT);
  float swell=raysAt(uT),s=sin(3.141593*v);
  float angle=uDirection*turn/uCount;
  vec3 e=foot-axis;
  vec3 end=axis+vec3(spun(angle)*e.xy,e.z);
  vec3 p=mix(foot,end,v);
  float wave=.071*sin(14.*v+seat.y+4.*uT);
  vec2 normal=normalize(p.xy-axis.xy);
  float w=(q.x-.5)*(.21+.087*seat.z+.15*swell);
  float arch=.32+.27*seat.z+(.91+.42*seat.z)*swell;
  float bend=.5+.51*cos(seat.y+uT*1.43);
  p.xy+=normal*(w+s*(arch+.22*bend+wave));
  p.z+=(.24+seat.w*.54)*s-.36*v;
  p.xy+=.27*s*vec2(normal.y,-normal.x)*sin(uT*2.+seat.y);
  return p;
}
`
const flare=eclipse+`
vec4 paint(Hit h){
  float v=h.uv.y,w=h.uv.x,slot=h.seat.x;
  float t=uT-uReturn-.061*cos(arcPhase(slot)*2.);
  float morning=bell((t-.35*v)*6.);
  float current=bell((fract(v-uT*.92+h.seat.z)-.47)*6.);
  float field=bell((w-.5)*3.53)*(.64+.36*sin(w*23.+v*4.));
  float first=bell((uT-uBirth+.32*v)*3.6);
  float k=field*(.32+.36*current+morning+.77*raysAt(uT)+first);
  float clear=outAt(.06,.64,separation(uT))*dusk(uT);
  return vec4(mix(uGlow,uBody,.13+morning*.71+.31*current),clear*k);
}
`

const wind=eclipse+`
vec4 mote(float q){
  float t=q*uDuration;
  float v=(t-seat.y)/seat.z;
  if(v<0.||v>1.)return vec4(0.);
  vec3 p=rootOfArc(seat.x,t);
  vec3 axis=axisAt(t);
  vec2 side=unitAt(turn*trait.x);
  float f=smoothstep(.02,.19,v)*outAt(.55,1.,v);
  if(seat.y<uBirth){
    // Thread two currents around the front of the moon. Leave a glowing
    // seam along the folding wings, behind the thorax in the final curl.
    float fall=smoothstep(.21,1.,v);
    float strand=mod(seat.x,2.)*3.141593+uDirection*(4.97*v+uPattern);
    float a=arcPhase(seat.x);
    vec2 arc=unitAt(a+uDirection*2.7*v);
    vec2 coil=unitAt(strand+.49*trait.x);
    float peak=sin(v*3.141593);
    p.xy=mix(axis.xy,vec2(0.,uOrigin),fall);
    p.xy+=arc*1.52*(1.-fall)+coil*vec2(.72,1.08)*peak;
    p.xy+=side*(.014+.089*trait.y)*peak;
    p.z=mix(axis.z,-.115,smoothstep(.0,.56,v))+.059*trait.z;
    f=smoothstep(.02,.16,v)*outAt(.78,1.,v);
  }else{
    vec2 d=normalize(p.xy-axis.xy);
    vec2 e=spun(uDirection*(.54*trait.x+.81*v))*d;
    p.xy+=e*v*(1.2+1.97*trait.y)+side*.32*v;
    p.z+=v*trait.z*(seat.y<uHit-.2?.54:1.04);
    p.y-=v*v*.97;
  }
  return vec4(p,seat.w*f*dusk(t));
}
`
const sparks=frame+`
vec4 speck(vec2 f,float speed){
  float r=length(f),b=bell(r*2.38);
  float rim=bell(min(abs(f.y),abs(f.x))*16.)*outAt(.03,.91,r);
  vec3 c=mix(uBody,uGlow,vTrait.w);
  return vec4(c,.71*b+.49*rim);
}
`
const shade=eclipse+`
vec4 mark(vec2 p,float r,float a){
  float t=uT,offset=separation(t);
  float wave=raysAt(t);
  vec2 center=pathOfMoon(t).xz*vec2(.55,.28);
  float d=length((p-center)*vec2(.84,1.06));
  float dark=outAt(1.64,1.96,d)*outAt(.12,.73,offset);
  float edge=bell((d-1.9-.81*wave)*6.);
  float gold=bell(r*.36);
  float flicker=strata(vec3(p*1.8,uT*.71));
  float lit=(.16+.74*offset)*gold+.41*edge*(1.-offset);
  vec3 c=mix(uGlow*(lit+wave*.22)*flicker,uDeep*.022,dark);
  return vec4(c,dusk(t)*outAt(3.51,4.62,r)*(.41+.31*dark+.34*edge));
}
`

export default function birdwing(s){
  const {group,detail,own,uniforms,loose,record,roll,launch}=s
  const base={uniforms,detail}
  bodies(group,{...base,name:'Lunar transit',pose:transit,paint:light,
    geometry:new PlaneGeometry(1,1,detail.pick(66,46,26),detail.pick(40,28,17)),
    copies:copiesOf(2,i=>[[i,0,0,0],[0,0,0,0]])})
  surface(group,{...base,name:'Solar wind',shape:halo,paint:plasma,closed:true,
    transparent:true,blending:AdditiveBlending,columns:detail.pick(116,76,45),rows:6})
  surface(group,{...base,name:'Coronal loops',shape:loops,paint:flare,flat:true,transparent:true,
    blending:AdditiveBlending,columns:5,rows:detail.pick(46,27,13),
    copies:copiesOf(own.count*3,i=>[[i%own.count,roll.range(0,6.28),roll.next(),roll.next()],[0,0,0,0]])})
  motes(group,{...base,name:'Beads in transit',mote:wind,speck:sparks,fit:true,stretch:1.75,
    copies:copiesOf(loose(3780,551),i=>{
      const band=i%4
      const t=band===0?roll.range(.86,record.birth-.53):band===1?launch+roll.range(.012,.19):
        band===2?record.hit+roll.range(-.08,.56):record.home+roll.range(-.14,.28)
      return [[Math.floor(i/4)%own.count,t,band===0?record.birth-t+roll.range(.016,.257):roll.range(.66,1.51),
        roll.range(.013,.052)*detail.pick(1,1.22,1.76)],[roll.next(),roll.next(),roll.next(),roll.next()]]
    })})
  mark(group,{...base,name:'Moving umbra',paint:shade,radius:4.77})
}
