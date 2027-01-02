import {DoubleSide,IcosahedronGeometry} from 'three'
import {bodies,copiesOf,mark,motes,surface} from '../../../../core/formKit/parts.js'
import {bolts} from '../../../../core/formKit/bolt.js'
import {frame,instance,planOf} from '../scene.js'
import {armour,joint,pose,temper} from './armour.js'
import {discharge} from './discharge.js'

export const plan=planOf('stormKite',126)

const pivot=joint+`
void pose(inout vec3 p,inout vec3 n){
  vec3 pin=vec3(0.,0.,.39);
  float tumble=uT*1.1*uDirection+spread(pin)*2.1;
  p.xy=spun(tumble)*p.xy;n.xy=spun(tumble)*n.xy;
  p.xz=spun(tumble*.6)*p.xz;n.xz=spun(tumble*.6)*n.xz;
  p*=vec3(.31,.35,.17)*closes(pin)*(1.-leaves(pin));
  p+=jointAt(pin);
}
`
const spark=frame+`
vec4 paint(Hit h){
  float t=uT-uHit;
  float sheen=gloss(h.normal,h.view,16.),rim=fresnel(h.normal,h.view,2.);
  float heart=pow(max(0.,dot(h.view,h.normal)),8.);
  float overload=bell((t-.05)*6.)*uPower;
  vec3 gem=mix(uBody,uGlow,.5*rim+sheen+.6*heart);
  float response=bell((uT-5.35)*12.);
  gem+=response*uGlow*(.72+3.1*heart)*uPower;
  return vec4(gem*(.19+.66*rim+1.13*heart)+vec3(1.,.51,.1)*overload,1.);
}
`
const circuit=joint+`
vec3 wayOf(float v){
  vec3 pin=seat.xyz;
  vec3 a=jointAt(vec3(0.,0.,.39)),b=jointAt(pin);
  vec3 p=mix(a,b,v);
  float arc=sin(v*3.14159);
  p.z+=.09+(.12+.46*spread(pin))*arc;
  p.xy+=arc*vec2(pin.y,-pin.x)*.11*uDirection;
  return p;
}
float girthOf(float v){
  float t=uT-uHit-.081*length(seat.xy);
  return (.081+.151*bell((t-.36)*3.))*(.9+.3*trait.y)*(.74+.26*v);
}
`
const voltage=frame+`
float powerOf(vec4 a,vec4 b,float f){
  float r=length(a.xy),t=uT-uHit-.081*r;
  float flow=bell((fract(.75*uT+b.x)-f)*4.6)*.86;
  float branch=bell((t-.36)*2.6)*(.22+.39*uPower)*(.14+.96*f);
  float lit=smoothstep(.57,1.31,uT-.29*r)*outAt(6.21,6.83,uT);
  float rebound=bell((uT-5.35+f*.23)*14.)*.76;
  return lit*(rebound+branch+flow*(.55+.48*b.z))*(.35+.65*smoothstep(.0,.32,r));
}
`
// Arc leaders leave the outermost plates only once their load has arrived.
const fringe=joint+`
vec3 wayOf(float v){
  float age=uT-uHit-.04-.16*trait.z;
  vec3 pin=seat.xyz,root=jointAt(pin);
  float bend=v*grow(age,24.);
  vec3 outDir=normalize(vec3(pin.xy,.75)+.48*(trait.xyz-.5));
  vec3 p=root+outDir*bend*(1.56+1.14*trait.y);
  p.z+=.15+.35*sin(3.14*bend);
  p.y=max(.034,p.y-2.29*bend*bend*(.35+.65*trait.w));
  return p;
}
float girthOf(float v){return (.32-.24*v)*(.64+.55*trait.y);}
`
const electric=frame+`
float powerOf(vec4 a,vec4 b,float v){
  float age=uT-uHit-.04-.16*b.z;
  float fork=grow(age,64.)*outAt(.07+b.y*.19,.22+b.y*.48,age);
  float surge=uT-5.35-.13*b.z-.21*v;
  fork+=grow(surge,41.)*outAt(.06,.27,surge)*.81;
  return fork*(.95+.22*uPower)*(1.-.63*v);
}
`

// A lance carries a torn sheath. Its head stops in the stone while the tail
// runs in along exactly the same line during the next tenth of a second.
const cast=frame+`
vec3 axis(){return vec3(9.86,1.45*uPath,3.8);}
vec3 aimAt(float u){return vec3(0.,2.25,.55)+u*axis();}
float where(float t){return clamp(-t/.55,0.,1.);}
vec3 radial(float a){
  vec3 x=normalize(cross(axis(),vec3(0.,1.,0.))),y=normalize(cross(x,axis()));
  return x*cos(a)+y*sin(a);
}
`
const lance=cast+`
vec3 surface(vec2 q){
  float t=uT-uHit;
  if(t<-.55||t>.082)return vec3(0.);
  float a=q.y*turn;
  float length1=min(1.-where(t),.27),w=q.x;
  float ridge=1.-abs(2.*mod(q.y*4.,1.)-1.);
  float tip=min(1.,w*1.93);
  float thick=tip*(.08+.31*bell((w-.55)*4.3))*(1.-.78*ridge)*outAt(.91,1.,w);
  vec3 p=aimAt(where(t)+length1*w);
  p+=radial(a+.58*w)*thick*outAt(.0,.08,t);
  return p;
}
`
const forged=frame+`
vec4 paint(Hit h){
  float u=h.uv.x,a=h.uv.y;
  float ridges=ink(fract(a*4.+.5)-.5,.052);
  float rim=fresnel(h.normal,h.view,2.);
  float core=.31+.55*rim+.54*keyed(h.normal);
  vec3 hue=mix(vec3(.47,.021,.005),vec3(1.,.47,.043),core);
  hue+=vec3(1.,.74,.19)*(ridges*1.24+outAt(.0,.48,u));
  return vec4(hue*(.72+.29*uPower),1.);
}
`
const spear=cast+`
vec3 surface(vec2 q){
  float t=uT-uHit;
  if(t<-.55||t>.16)return vec3(0.);
  float f=where(t),begin=f+min(.116,.47*(1.-f))*outAt(.0,.08,t);
  float u=mix(begin,outAt(.03,.16,t),q.x);
  float a=q.y*turn+seat.x;
  float n=lattice(vec3(unitAt(a)*2.,u*8.+uT*6.+uPattern));
  float r=(.096+.28*q.x+.15*bell(q.x*4.))*(.31+n+seat.z)*outAt(.0,.17,t);
  return aimAt(u)+r*radial(a+1.23*u);
}
`
const plume=frame+`
vec4 paint(Hit h){
  float v=h.uv.x,a=h.uv.y*turn;
  vec3 p=vec3(unitAt(a)*2.,h.pos.x-h.pos.z+uT*3.);
  float fold=strata(p+strata(p*.7)*1.95);
  float hot=smoothstep(.31,.77,fold+.13*h.seat.w);
  vec3 coals=mix(vec3(.48,.006,.003),vec3(1.,.29,.018),hot)+vec3(.82,.46,.14)*hot*hot;
  float alpha=smoothstep(.29,.64,fold+.17*h.seat.w)*outAt(.54,1.,v);
  return vec4(coals*(.95+.13*uPower),alpha);
}
`
const cinders=cast+`
vec4 mote(float q){
  float t=q*uDuration-uHit,age=t+.55*seat.y;
  if(age<0.||age>.58)return vec4(0.);
  vec3 p=aimAt(seat.y);
  p+=radial(seat.x)*(seat.z*grow(age,7.3));
  p.y+=age*(trait.x*2.7-.81);
  float ash=outAt(.13,.48,age)*outAt(0.,.32,t);
  return vec4(p,(.006+.022*trait.z)*ash);
}
`
const spray=frame+`
vec4 mote(float q){
  float age=q*uDuration-uHit-seat.w;
  if(age<0.||age>2.65)return vec4(0.);
  float air=grow(age,3.8)*seat.y;
  vec3 at=vec3(0.,2.25,.61)+vec3(cos(seat.x),sin(seat.x),trait.y*.57)*air;
  at.y-=2.92*age*age;
  at.z+=.14*age;
  if(at.y<.03)at.y=.03+.27*abs(sin(at.y*1.8))*exp((at.y-.03)*.74);
  float size=(.007+.021*trait.x)*outAt(.1+trait.z,.54+1.86*trait.z,age);
  return vec4(at,size*(.85+.22*uPower));
}
`
const flint=frame+`
vec4 speck(vec2 f,float speed){
  float hot=bell(length(f)*2.8);
  vec3 color=mix(vec3(1.,.28,.01),uBody,smoothstep(.33,.51,vTrait.w));
  return vec4(mix(color,uGlow,.78*hot)*(1.+hot),outAt(.0,1.,length(f)));
}
`
const imprint=frame+`
vec4 mark(vec2 p,float r,float a){
  float t=uT-uHit;
  float n=strata(vec3(p*2.9,uPattern));
  float pressure=grow(t-.08,7.)*3.56;
  float sweat=bell((pressure-r+.54*(n-.5))*6.)*grow(t-.08,30.)*outAt(.25,.91,t);
  float splits=bell((abs(p.y)-abs(p.x)*.57+.28*n)*10.)*grow(t,18.)*outAt(1.,3.51,t);
  float lit=smoothstep(0.,.92,uT)*outAt(6.22,uDuration-.05,uT)*outAt(.52,3.89,r);
  vec3 c=mix(uDeep,uBody,n)*(.39*bell(p.y*2.2)+.55*splits)*n;
  c+=mix(uBody,uGlow,n)*sweat*uPower;
  return vec4(c,lit);
}
`

export default function build(stage){
  const s=instance(stage,plan),{group,uniforms,detail,own,loose,roll,hit}=s
  const {geometry,centres}=armour(own)
  const base={uniforms,detail},electricity={detail,uniforms:{
    ...uniforms,deep:uniforms.uDeep,body:uniforms.uBody,glow:uniforms.uGlow}}
  bodies(group,{...base,name:'Spring steel',geometry,pose,paint:temper,side:DoubleSide})
  bodies(group,{...base,name:'Storm stone',geometry:new IcosahedronGeometry(1,detail.pick(2,1,1)),pose:pivot,paint:spark})
  const pins=list=>copiesOf(list.length,i=>[[...list[i],roll.range(.75,1.27)],
    [roll.next(),roll.next(),roll.next(),roll.next()]])
  const conduits=bolts(group,{...electricity,name:'Induction',copies:pins(centres),way:circuit,power:voltage,jag:.24,rows:[71,40,16]})
  const crown=bolts(group,{...electricity,name:'Crown discharge',copies:pins(centres.filter((p,i)=>i%2&&Math.hypot(p[0],p[1])>1.12)),
    way:fringe,power:electric,jag:.95,rows:[84,48,20]})
  const tip=surface(group,{...base,name:'Barbed head',shape:lance,paint:forged,columns:detail.pick(44,30,18),
    rows:detail.pick(32,16,8)})
  const trail=motes(group,{...base,name:'Cinders along the flight',copies:copiesOf(loose(1390,184),()=>[
    [roll.range(0,6.283),roll.next(),roll.range(.02,.73),roll.next()],
    [roll.next(),roll.next(),roll.next(),roll.range(.01,.29)]]),mote:cinders,speck:flint,fit:true,stretch:2.9})
  const fire=surface(group,{...base,name:'Flaming lance',shape:spear,paint:plume,columns:detail.pick(108,72,48),
    rows:detail.pick(25,16,9),flat:true,transparent:true,
    copies:copiesOf(2,i=>[[i,0,i?.18:-.26,+!i],[0,0,0,0]])})
  const shards=motes(group,{...base,name:'Metal spray',copies:copiesOf(loose(1475,221),()=>[
    [roll.range(0,6.283),roll.range(.65,4.35),roll.next(),roll.range(.0,.29)],
    [roll.next(),roll.next(),roll.next(),roll.next()]]),mote:spray,speck:flint,fit:true,stretch:4.7})
  mark(group,{...base,name:'Ionized ground',radius:4.25,paint:imprint})
  const {filings,ring}=discharge(s,centres)
  return t=>{
    // The lance arrives half a second before impact. Skip the flight and
    // both bursts of metal outside their shader lifetimes, even on a seek.
    const age=t-hit
    conduits.visible=t>.52&&t<6.88
    crown.visible=age>0&&t<6.04
    tip.visible=age>-.6&&age<.13
    trail.visible=age>-.6&&age<.38
    fire.visible=age>-.6&&age<.21
    shards.visible=age>-.04&&age<3
    filings.visible=age>-.04
    ring.visible=age>-.04&&t<6.68
    const pulse=Math.exp(-((t-5.41)**2)*63)
    stage.light.intensity+=pulse*stage.power*19
    stage.picture.shaft+=pulse*.071
  }
}
