import {AdditiveBlending} from 'three'
import {copiesOf,mark,motes,surface} from '../../../../core/formKit/parts.js'
import {frame,instance,planOf} from '../scene.js'
import {drake} from './drake.js'
import {spine} from './flight.js'

export const plan=planOf('jadeCoil',181)

const air=spine+`
vec2 radial(float a){return vec2(uDirection*sin(a),cos(a));}
vec3 funnel(float h,float a,float gap,float t){
  float tall=smoothstep(.07,2.84,t);
  float lip=h*3.52*tall;
  float funnelWidth=(.82+.14*sin(4.*h+uPattern))*width(h);
  float r=funnelWidth+gap+1.12*bell(h*6.)+.49*bell((h-.95)*7.);
  float y=.058+lip*(1.+.046*sin(a*3.+t));
  vec2 p=radial(a)*r+vec2(.31*sin(h*5.+t),.21*cos(h*3.-t))*h;
  p+=breeze*(.029*h);
  return vec3(p.x,y,p.y);
}
`
const sweep=air+`
vec3 surface(vec2 q){
  float s=q.x,v=q.y-.5;
  float age=max(uT-uHit-.37*s,0.);
  float spread=grow(age,3.8);
  float blade=sin(s*3.14159);
  float h=clamp(s*seat.z+seat.w+.055*blade*sin(s*7.+seat.x+uT),.001,1.15);
  float a=seat.x+min(uT,uHit)*seat.y-10.1*s*uPath+.93*spread;
  float gap=trait.x+.12*sin(s*16.+uPattern+uT*2.);
  gap+=v*blade*(h+.2)*.37+spread*(2.08+trait.z*.94);
  vec3 p=funnel(h,a,gap,uT);
  p.y+=v*blade*trait.y;
  p.y*=1.-.86*spread;
  return p;
}
`
const stream=frame+`
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y;
  vec3 p=vec3(s*5.7+1.7*uT,v*3.9,h.seat.x+uPattern);
  float gust=strata(p+strata(.73*p));
  float rib=bell((v-.67+.35*(gust-.5))*23.);
  float eddy=bell((gust-.51)*8.);
  float split=bell((v-.24+gust*.15)*28.);
  float thin=bell((v-.49)*3.6)*smoothstep(.16,.88,gust);
  float cut=outAt(.13,.96,uT-uHit-.37*s)*smoothstep(.12,.95,uT);
  float tip=smoothstep(.01,.22,s)*outAt(.81,1.,s);
  float density=(.16*split+.47*rib*eddy+.32*thin)*tip*cut;
  density*=.61+.28*cos(h.seat.x+s*9.);
  vec3 hue=mix(uBody,uGlow,.38*gust+h.trait.w*.15);
  return vec4(hue,density*smoothstep(.11,.47,gust));
}
`

// The leaf keeps its tangential speed when the updraft breaks. At contact
// its motion becomes a radial throw and gravity takes over the height.
const leaf=air+`
vec3 surface(vec2 q){
  float launch=seat.x,dur=abs(seat.w);
  float age=uT-launch;
  if(age<0.)return vec3(0.);
  bool burst=seat.w<0.;
  float dt=max(0.,uT-max(uHit,launch));
  float rise=burst?0.:min(uT,uHit)-launch;
  float drag=grow(dt,2.4);
  float v=clamp(rise/dur,0.,1.);
  float a=seat.y+(rise+.51*drag)*(3.76+trait.y*2.15);
  float h=smoothstep(.04,1.,v);
  vec3 p=burst?vec3(0.,.042,0.):funnel(h,a,seat.z,min(uT,uHit));
  p.xz+=radial(a)*(drag*(burst?1.67+2.21*trait.w:.81+1.19*trait.w));
  p.xz+=breeze*.12*dt;
  float y=p.y+dt*((burst?3.11:.34)+2.35*trait.x-3.26*dt);
  float pitch=age*(3.25+trait.y*3.15);
  float flap=sin(pitch+seat.y);
  p.y=max(.054,y+.18*h*flap);
  vec2 f=q*2.-1.;
  vec3 local=vec3(f,.21*abs(f.x)+.33*f.y*f.y*flap);
  local.xz=spun(f.y*flap*.48)*local.xz;
  local.xy=spun(pitch*.86)*local.xy;
  local.yz=spun(mix(1.57,.79+flap,smoothstep(.04,.33,p.y)))*local.yz;
  local.xz=spun(-a*uDirection)*local.xz;
  float appear=smoothstep(0.,.27,min(age,uT));
  float fade=burst?outAt(1.43+trait.w,2.44+trait.w,age):outAt(.81*dur,1.1*dur,age);
  return p+local*trait.z*appear*fade*outAt(7.43,8.35,uT);
}
`
const autumn=frame+`
vec4 paint(Hit h){
  vec2 p=h.uv*2.-1.;
  p.y+=.36;
  float a=atan(p.x,p.y);
  float r=length(p);
  float serration=.029*cos(31.*a)+.022*cos(57.*a);
  float stem=max(abs(p.x)-.021,max(-.62-p.y,p.y));
  float edge,rib;
  if(h.trait.y<.72){
    float arm=clamp(floor(a/.716+.5),-3.,3.);
    vec2 l=spun(.716*arm)*p;
    float len=1.29-.217*abs(arm);
    float mid=.236*pow(max(.0,1.-l.y/len),.76)*(.86+.25*len);
    edge=max(abs(l.x)-mid+serration,l.y-len);
    edge=max(edge,-l.y-.023);
    rib=ink(l.x,.011)+.34*ink(fract(8.*(l.y-.79*abs(l.x)))-.5,.057);
  }else{
    edge=max(abs(a)-1.04,r-1.11+.22*bell(a*9.)+serration);
    rib=.35*ink(sin(a*17.),.19);
  }
  edge=min(edge,stem);
  if(edge>0.)discard;
  float key=keyed(h.normal);
  float silk=ink(edge,.016);
  vec3 bronze=mix(vec3(.57,.011,.002),vec3(.96,.41,.018),smoothstep(.2,.81,h.trait.x));
  vec3 leaf=mix(bronze,mix(uBody,uGlow,.43),smoothstep(.78,.93,h.trait.w));
  vec3 c=leaf*(.66+.78*key)+mix(leaf,uGlow,.43)*(.14*rib+.19*silk+.17*fresnel(h.normal,h.view,2.));
  return vec4(c,1.);
}
`

const grains=air+`
vec4 mote(float q){
  float t=q*uDuration;
  float age=t-seat.x;
  if(age<0.||age>seat.z)return vec4(0.);
  float v=age/seat.z;
  float a=seat.y+age*(4.+trait.x);
  vec3 p;
  if(seat.x<uHit){
    p=funnel(v,a,trait.y,t);
    p.xz+=radial(a)*grow(t-uHit,2.1)*1.84;
    p.y*=outAt(.13,1.14,t-uHit);
  }else{
    float spin=seat.y+grow(age,1.8)*1.33;
    vec2 spread=radial(spin)*grow(age,2.57)*(1.36+3.1*trait.x);
    float y=(1.68+5.33*trait.z-4.1*age)*age;
    if(y<.0)y=.29*abs(sin(y*2.7))*exp(.71*y);
    p=vec3(spread.x,.043+y,spread.y);
  }
  float lit=smoothstep(.0,.13,min(t,age))*outAt(.7,1.,v);
  return vec4(p,seat.w*lit);
}
`
const glints=spine+`
vec4 mote(float q){
  float age=q*uDuration-seat.x;
  if(age<0.||age>1.37)return vec4(0.);
  float t=seat.x-lagAt(seat.y,seat.x);
  float sweep=grow(age,3.8);
  vec3 from=unwind(pathAt(t),seat.y,seat.x);
  vec3 prev=unwind(pathAt(t-.05),seat.y,seat.x-.05);
  vec3 p=from+(from-prev)*sweep*1.35;
  p+=axesAt(t)*vec3(unitAt(seat.z),0.)*(.13+trait.z*sweep*.83);
  p.y+=age*(1.71*trait.x-3.74*age);
  if(p.y<.024)return vec4(0.);
  return vec4(p,seat.w*outAt(.33,1.37,age));
}
`
const sparks=frame+`
vec4 speck(vec2 f,float speed){
  float r=length(f),star=bell(r*2.8);
  vec3 c=mix(uBody,vec3(1.,.51,.023),smoothstep(.21,.57,vTrait.w));
  return vec4(mix(c,uGlow,star)*(.79+.73*star),outAt(.09,1.,r));
}
`
const curtain=air+`
vec3 surface(vec2 q){
  float dt=uT-uHit-seat.x;
  if(dt<0.||dt>1.82)return vec3(0.);
  float v=q.y,a=q.x*turn;
  vec2 outDir=radial(a);
  float tooth=lattice(vec3(outDir*7.,uPattern+dt));
  float wave=grow(dt,4.35);
  float r=wave*seat.y*(.39+.65*v+.26*tooth);
  vec2 p=radial(a+.81*wave*v)*r;
  float swirl=.5+.5*cos((4.+uLayout)*a+uPattern+seat.x*6.-wave);
  float crest=sin(3.14159*v)*(.55+1.41*tooth)*(.39+.83*swirl);
  float lift=.038+crest*seat.z*grow(dt,24.)*outAt(.16,1.13,dt);
  return vec3(p.x,lift,p.y);
}
`
const foam=frame+`
vec4 paint(Hit h){
  float dt=uT-uHit-h.seat.x;
  float v=h.uv.y;
  vec3 p=vec3(unitAt(h.uv.x*turn)*7.,v*4.1-dt*7.+uPattern);
  float n=strata(p+1.42*strata(p*.83));
  float sweep=bell((v-.67)*3.1)*smoothstep(.26,.64,n);
  float rim=bell((v-.93+.1*n)*19.)*.91;
  float split=.5+.5*cos((4.+uLayout)*h.uv.x*turn+uPattern+h.seat.x*6.-grow(dt,4.35));
  float veil=(.49*sweep+.72*rim)*outAt(.23,.93,dt)*smoothstep(.21,.57,n)*(.29+.61*split);
  vec3 c=mix(uBody,vec3(1.,.41,.03),h.seat.w);
  c=mix(c,uGlow,.24*n+.31*rim);
  return vec4(c*(.49+.45*uPower),veil);
}
`
const floor=frame+`
vec4 mark(vec2 p,float r,float a){
  float age=uT-uHit;
  float reach=grow(age,3.8)*4.41;
  float n=strata(vec3(p*2.5,uPattern));
  float wind=outAt(.09,.85,age)*smoothstep(.0,.76,uT);
  float line=bell((r-1.11+.45*(n-.5))*6.)+.27*bell(.8*r);
  float burst=grow(age,49.)*outAt(.03,.41,age)*bell(.62*r);
  float front=bell((r-reach+.36*(n-.5))*7.)*grow(age,31.)*outAt(.35,.91,age);
  float count=2.+uLayout;
  float phase=a*uDirection+r*1.72*uPath+uPattern;
  float blade=sin(phase*count+r*.68+n*.62);
  float scar=bell((blade+.48)*7.)+.6*bell((blade-.85)*15.);
  float burn=grow(age-.11*r,12.)*outAt(6.11,uDuration,uT)*outAt(2.07,3.93,r);
  vec3 stain=mix(vec3(.15,.021,.005),vec3(1.,.51,.043),n);
  vec3 glow=mix(uDeep,uBody,n)*wind*line*.72+stain*(scar+.49*n)*burn;
  glow+=uGlow*(burst*1.53+front)*uPower;
  float fade=clamp(wind*line+burst+front+burn,0.,1.);
  return vec4(glow,fade*outAt(4.21,4.71,r));
}
`
export default function build(stage){
  const scene=instance(stage,plan)
  const {group,uniforms,detail,own,loose,roll,hit,light,picture}=scene
  drake(group,scene)
  const base={uniforms,detail},shine={...base,flat:true,transparent:true,blending:AdditiveBlending}
  surface(group,{...shine,name:'Updraft',shape:sweep,paint:stream,columns:detail.pick(151,96,55),
    rows:detail.pick(11,7,3),copies:copiesOf(own.count,i=>[
      [i*6.283/own.count,roll.range(2.7,4.43),roll.range(.72,1.13),roll.range(-.21,.09)],
      [roll.range(-.34,.57),roll.range(.31,1.33),roll.next(),roll.next()]])})
  surface(group,{...base,name:'Copper and maple',shape:leaf,paint:autumn,columns:detail.pick(6,4,3),
    rows:detail.pick(6,5,3),copies:copiesOf(loose(426,114),i=>{
      const burst=i%4===0
      return [[burst?hit+roll.range(.0,.52):roll.range(-1.85,hit),roll.range(0,6.283),
        roll.range(-.23,.54),roll.range(2.29,3.81)*(burst?-1:1)],
        [roll.next(),roll.next(),roll.range(.074,.21)*detail.pick(1,1.16,1.36),roll.next()]]
    })})
  surface(group,{...shine,name:'Pressure crest',shape:curtain,paint:foam,columns:detail.pick(159,99,51),
    rows:detail.pick(17,9,5),copies:copiesOf(3,i=>[[.14*i,3.92-.83*i,.84+.41*i,i*.48],[0,0,0,0]])})
  motes(group,{...base,name:'Pollen thrown clear',copies:copiesOf(loose(4150,662),i=>[
    [i%3===0?hit+roll.range(.0,.63):roll.range(-1.44,hit),roll.range(0,6.283),
      roll.range(1.11,2.76),roll.range(.005,.023)*detail.pick(1,1.32,1.91)],
    [roll.next(),roll.range(-.47,.72),roll.next(),roll.next()]]),mote:grains,speck:sparks,fit:true,stretch:2.81})
  motes(group,{...base,name:'Broken scales',copies:copiesOf(loose(790,146),()=>{
    const s=roll.range(.12,.95)
    return [[4.92+.53*s+roll.range(-.085,.085),s,roll.range(0,6.283),roll.range(.011,.042)*detail.pick(1,1.31,1.66)],
      [roll.next(),roll.next(),roll.next(),roll.next()]]
  }),mote:glints,speck:sparks,fit:true,stretch:2.6})
  mark(group,{...base,name:'Golden spiral',radius:4.83,paint:floor})
  return t=>{
    if(t<hit)light.position[1]+=.25+Math.min(1,t/3.91)*(Math.min(1,(hit-t)*2))*2.43
    picture.shaft*=.71
  }
}
