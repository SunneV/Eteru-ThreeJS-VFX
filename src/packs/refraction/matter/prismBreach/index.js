import {AdditiveBlending,DoubleSide} from 'three'
import {bodies,copiesOf,motes,surface} from '../../../../core/formKit/parts.js'
import {crystal} from '../../../../core/formKit/solids.js'
import {frame,instance,planOf} from '../scene.js'
import {charges,forge,transit} from './forge.js'
import {drift,formNeedles,glass,prism,quartz,shatterDelay,train} from './glass.js'

export const plan=planOf('prismBreach',183)

// The light travels 10.3 metres. No energy can pass the centre until
// the incident pulse gets there, even along the strands at the edge.
const wave=train+`
float pulse(float t){
  return 1.31*bell((t-uHit-.071)*9.1)+.57*bell((t-uHit-.32)*9.);
}
float passage(float x){
  float t=uT-(x-focus.x)*.048;
  float front=smoothstep(uHit-.015,uHit+.031,t);
  float last=outAt(uHit+.47,uHit+.89,t);
  return front*last*(x<focus.x?1.:smoothstep(uHit+.085,uHit+.29,t));
}
vec3 pathAt(float x){
  float u=(x+6.5)/10.3;
  float centre=bell((x-focus.x)*.81);
  float a=uT*5.2*uDirection-12.*u*uPath;
  vec2 spiral=unitAt(a)*(.026+.034*bell((u-.42)*3.));
  return vec3(x,focus.yz+spiral*(1.-centre));
}
`
const beam=wave+`
vec3 surface(vec2 q){
  float x=-6.5+q.x*16.5;
  float a=q.y*turn;
  float t=uT-(x-focus.x)*.048;
  float waist=bell((x-focus.x)*1.13);
  float r=(.047+.105*pulse(t))*passage(x)*(1.-.52*waist);
  float n=lattice(vec3(unitAt(a)*2.,x*1.14-uT*8.+uPattern));
  vec3 p=pathAt(x);
  p.yz+=unitAt(a)*r*(.73+.54*n);
  return p;
}
`
const phosphor=wave+`
vec4 paint(Hit h){
  float x=h.pos.x,t=uT-(x-focus.x)*.048;
  float angle=h.uv.y*turn;
  float fluting=strata(vec3(unitAt(angle)*2.,x-uT*6.+uPattern));
  float power=pulse(t);
  float band=smoothstep(focus.x-.21,focus.x+.25,x);
  vec3 cold=mix(uDeep,uBody,.27+.72*fluting);
  float vein=bell((fluting-.63)*12.);
  cold+=mix(uBody,uGlow,.57)*vein*(.27+.16*power);
  vec3 gold=mix(vec3(1.,.36,.017),uGlow,.38*fluting);
  float fade=passage(x)*outAt(8.7,10.,x);
  float gain=mix(.43+.23*fluting,1.08,band);
  return vec4(mix(cold,gold,band)*(.71+.23*power),fade*gain);
}
`

const tracer=wave+`
vec3 surface(vec2 q){
  float x=-6.5+16.5*q.x,t=uT-(x-focus.x)*.048;
  float a=seat.x+uDirection*(x*seat.y-4.*uT*uPath);
  float freedom=1.-bell((x-focus.x)*1.12);
  float swell=seat.z*(.21+.79*freedom)*(.58+pulse(t)*.73);
  float noise=lattice(vec3(x*1.27,uT*5.7,seat.w));
  float radius=swell*(.61+.62*noise+.23*sin(x*2.35+seat.w))+q.y*.094;
  vec3 p=pathAt(x);
  p.yz+=unitAt(a)*radius*passage(x);
  return p;
}
`
const thread=wave+`
vec4 paint(Hit h){
  float x=h.pos.x,t=uT-(x-focus.x)*.048;
  float tear=strata(vec3(h.uv.y*3.,x-uT*6.,h.seat.w));
  vec3 light=mix(uBody,vec3(1.,.26,.012),smoothstep(3.61,4.35,x));
  float alpha=passage(x)*outAt(8.7,10.,x)*bell((h.uv.y-.5)*3.);
  float focusFade=1.-.59*bell((x-focus.x)*1.11);
  return vec4(light*(1.2+.63*pulse(t)),alpha*focusFade*smoothstep(.39,.73,tear));
}
`
const ripple=train+`
vec3 surface(vec2 q){
  float age=uT-seat.x;
  if(age<0.||age>1.56)return vec3(0.);
  float a=q.x*turn;
  vec2 outDir=unitAt(a);
  float surge=grow(age,3.64);
  float kink=lattice(vec3(outDir*6.,uPattern+age));
  float r=surge*seat.y*(.72+.28*q.y+.13*(kink-.5));
  float bend=seat.z*surge*(q.y-1.42+.45*kink);
  vec3 p=vec3(bend,r*outDir);
  p.xz=spun(-.69+.17*seat.z)*p.xz;
  return focus+p;
}
`
const wavefront=train+`
vec4 paint(Hit h){
  if(h.pos.y<.03)discard;
  float age=uT-h.seat.x,b=h.uv.y;
  vec2 radial=unitAt(h.uv.x*turn);
  float chaff=strata(vec3(radial*12.,b*2.-age*3.1+uPattern));
  float teeth=bell((chaff-.49)*13.);
  float bands=(.7+.5*teeth)*bell((b-.85)*16.)+.42*bell((b-.46-.19*chaff)*23.);
  float film=.87*bell((b-.78)*5.)*smoothstep(.21,.82,chaff);
  float opacity=outAt(.36,1.32,age)*smoothstep(.12,.53,chaff);
  vec3 tone=mix(uBody,vec3(1.,.38,.029),h.seat.w);
  return vec4(mix(tone,uGlow,.46*teeth)*uPower,(bands+film)*opacity*h.trait.x);
}
`
const shrapnel=train+`
vec4 mote(float q){
  float age=q*uDuration-seat.x;
  if(age<0.||age>2.42)return vec4(0.);
  vec3 v=vec3(seat.w,unitAt(seat.y)*seat.z);
  vec3 p=focus+v*(.045+grow(age,3.8)*trait.x);
  p.y+=age*(trait.y-3.63*age);
  if(p.y<.03)p.y=.03+.41*abs(sin(p.y*1.72))*exp((p.y-.03)*.74);
  float size=(.013+.022*trait.z)*outAt(.10+trait.y,.45+1.93*trait.y,age);
  if(seat.x<uHit+.055)size*=.22+.78*smoothstep(.0,.11,age);
  return vec4(p,size);
}
`
const rift=wave+`
float offset(float x){
  return .75*(lattice(vec3(x*1.65,uPattern,3.))-.5)*uDirection;
}
float gape(float x,float age){
  return grow(age,11.)*outAt(1.48,3.32,age)*(.79+.31*sin(x*2.7));
}
`
const steam=rift+`
vec4 mote(float q){
  float age=q*uDuration-seat.x;
  if(age<0.||age>1.41)return vec4(0.);
  vec3 p=vec3(seat.y,.033,offset(seat.y));
  p.z+=(trait.x-.5)*gape(p.x,uT-splitAt()-.1*abs(p.x-focus.x));
  p.xz+=age*unitAt(trait.w*turn)*.26+breeze*(age*.34);
  p.y+=grow(age,1.9)*seat.z;
  return vec4(p,seat.w*outAt(.33,1.41,age)*outAt(9.12,uDuration-.08,uT));
}
`
const flecks=frame+`
vec4 speck(vec2 f,float speed){
  float r=length(f),core=bell(r*2.7);
  vec3 c=mix(uBody,vec3(1.,.26,.012),smoothstep(.24,.62,vTrait.w));
  return vec4(mix(c,uGlow,core*.86)*(1.+core),outAt(.0,1.,r));
}
`
const channel=rift+`
vec3 surface(vec2 q){return vec3(mix(-8.1,10.43,q.x),.027,(q.y-.5)*8.);}
`
const caustic=rift+`
vec4 paint(Hit h){
  vec2 p=h.pos.xz;
  float x=p.x,ds=abs(x-focus.x);
  float age=uT-splitAt()-.1*ds;
  float width=gape(x,age)*outAt(1.6,4.14,ds);
  float z=p.y-offset(x);
  float n=strata(vec3(p*vec2(4.,12.),uPattern));
  float dist=abs(z+(n-.5)*.24)-.41*width*(.63+n);
  float threat=grow(age,11.)*outAt(1.23,3.29,age)*outAt(1.7,4.11,ds);
  float past=outAt(7.86,9.61,uT)*smoothstep(.0,.92,uT);
  float caustics=bell(p.y*2.7)*smoothstep(-8.,-6.,x)*outAt(8.,10.4,x)*passage(x);
  float shadow=bell(length((p-focus.xz)*vec2(.7,1.))*.72)*smoothstep(uHit,uHit+.35,uT)*outAt(6.51,7.36,uT);
  float charge=bell(length(p-vec2(-6.5,0.))*.98)*outAt(4.34,4.87,uT);
  vec3 tone=mix(uDeep,uBody,n)*(.26*charge+.23*shadow+.37*caustics);
  float lip=bell(dist*19.)+.77*bell(dist*3.);
  vec3 hot=mix(vec3(.35,.028,.004),vec3(1.,.43,.017),n*.94);
  vec3 pool=hot*(lip+(1.-smoothstep(-.061,.012,dist))*.57*n);
  vec3 from=vec3(p.x-focus.x,-focus.y,p.y);
  float sweep=bell((length(from)-4.17*grow(uT-splitAt(),3.64))*7.)*outAt(.31,1.09,uT-splitAt());
  float arc=sweep*bell(dot(from,vec3(.69,0.,-.73))*.93);
  tone+=hot*arc*.76;
  float cover=threat*outAt(.27,.97,dist)+arc*.86;
  return vec4(tone+pool*threat,clamp((charge+shadow+caustics)*past*.63+cover,0.,1.));
}
`

export default function build(stage){
  const s=instance(stage,plan),{group,uniforms,detail,own,loose,roll,hit,light,power}=s
  const boom=hit+shatterDelay
  const base={uniforms,detail},shine={...base,flat:true,transparent:true,blending:AdditiveBlending}
  const plates=bodies(group,{...base,name:'Brittle prism',geometry:prism({own,roll}),pose:drift,paint:glass,side:DoubleSide})
  const depth=detail.pick(1,1.31,1.96)
  const n=own.count*3
  const needles=bodies(group,{...base,name:'Crystalline rays',geometry:crystal(roll,{sides:6,radius:.112}),
    copies:copiesOf(n,i=>[
      [i*6.283/n+own.pattern+roll.range(-.13,.13),roll.range(1.34,2.51),roll.range(-.84,.84),roll.range(.088,.37)],
      [roll.next(),roll.next(),roll.range(.39,.89),roll.next()]]),pose:formNeedles,paint:quartz})
  const updateForge=forge(s)
  const ray=surface(group,{...shine,name:'Refracted ray',shape:beam,paint:phosphor,columns:detail.pick(232,144,72),
    rows:detail.pick(21,15,9)})
  const coils=surface(group,{...shine,name:'Helical channels',shape:tracer,paint:thread,columns:detail.pick(276,155,96),
    rows:detail.pick(5,3,1),copies:copiesOf(own.count,i=>[
      [i*6.283/own.count,roll.range(.72,2.6),roll.range(.31,.67),roll.range(0,6.283)],[0,0,0,0]])})
  const beats=[hit+.061,hit+.38,boom]
  const waves=surface(group,{...shine,name:'Compression waves',shape:ripple,paint:wavefront,
    columns:detail.pick(145,96,55),rows:detail.pick(13,9,5),copies:copiesOf(6,i=>{
      const k=i%3,echo=i>=3
      return [[beats[k]+(echo?.083:0),(2.31+k*.93)*(echo?.72:1),echo?-1.27:1.55,1],
        [k===1?.36:k===2?1.32:.92,0,0,0]]
    })})
  const shards=motes(group,{...base,name:'Reflected splinters',copies:copiesOf(loose(3240),i=>{
    const k=i%6>1?2:i%6,dir=k===2?1:-1
    // First a short blue spray at the exact stop, then the gold wave.
    const when=k===0?hit+(i===0?0:roll.range(0,.034)):beats[k]+roll.range(0,.21)
    return [[when,roll.range(0,6.283),roll.range(.89,3.91),dir*roll.range(-.29,4.72)],
      [roll.range(.19,k===0?.73:.44+.29*k),roll.next()*(k===0?.36:1),roll.next()*depth,
        k===2?roll.range(.32,1):roll.range(0,k===0?.22:.61)]]
  }),mote:shrapnel,speck:flecks,fit:true,stretch:5.7})
  surface(group,{...base,name:'Glass trench',shape:channel,paint:caustic,columns:1,rows:1,
    transparent:true,flat:true,order:1})
  const vapour=motes(group,{...base,name:'Boiling splinters',copies:copiesOf(loose(1940),()=>{
    const x=roll.range(1.09,7.15)
    return [[boom+roll.range(.12,2.71)+Math.abs(x-3.8)*.1,x,roll.range(.093,1.32),roll.range(.007,.036)*depth],
      [roll.next(),roll.next(),roll.next(),roll.range(.39,1)]]
  }),mote:steam,speck:flecks,fit:true,stretch:1.3})
  return t=>{
    updateForge(t)
    // Leave room on both sides of the travelled pulse. The second
    // burst sets the last possible launch of each group of splinters.
    ray.visible=coils.visible=t>hit-.56&&t<hit+1.24
    const struck=t>hit-.04
    plates.visible=struck
    needles.visible=struck&&t<boom+2.42
    waves.visible=struck&&t<boom+1.69
    shards.visible=struck&&t<boom+2.69
    vapour.visible=t>boom+.07
    if(t<hit){
      light.position[0]=3.8-Math.min(10.3,(hit-t)*10.3/transit)
      for(const beat of charges)light.intensity+=power*13*Math.exp(-((t-beat)**2)*63)
      stage.picture.contact[0]=light.position[0]
    }
    if(t>boom){
      const late=t-boom
      light.position[1]=Math.max(.35,2-late*2)
      light.intensity+=power*21*Math.exp(-late*5)
      stage.picture.shaft+=.17*Math.exp(-late*4.8)
    }
    stage.picture.blur*=.58
  }
}
