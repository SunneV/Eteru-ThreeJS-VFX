import {AdditiveBlending,DoubleSide} from 'three'
import {bodies,copiesOf,motes,surface} from '../../../../core/formKit/parts.js'
import {dice} from '../../../../core/formKit/recipe.js'
import {star} from '../../../../core/formKit/solids.js'
import {instance,planOf} from '../scene.js'
import {butterfly} from './swallowtail.js'
import {colors,clock} from './escapement.js'
import {stars} from './stardust.js'

export const plan=planOf('starwing',157)

// The head and the trail use the same path. A delayed sample of the path
// keeps falling after the head touches down, collapsing the tail into it.
const flight=colors+`
float descent(float t){
  float age=clamp((t-.47)/(uHit-.47),0.,1.);
  return 1.-pow(age,3.54);
}
vec3 pathAt(float t){
  float q=descent(t);
  float sweep=sin(3.14159*q);
  return vec3(-uDirection*(5.87*uPath*q-.61*sweep),.15+9.06*q,1.3*q-1.11*sweep);
}
vec3 radial(float a){
  vec3 way=normalize(pathAt(.47)-pathAt(uHit));
  vec3 x=normalize(cross(way,vec3(0.,0.,1.))),z=cross(x,way);
  return cos(a)*x+sin(a)*z;
}
`
const blazing=flight+`
void pose(inout vec3 p,inout vec3 n){
  float spin=uDirection*uT;
  p.xy=spun(spin*3.1)*p.xy;n.xy=spun(spin*3.1)*n.xy;
  p.yz=spun(spin*1.72)*p.yz;n.yz=spun(spin*1.72)*n.yz;
  float build=smoothstep(.03,1.39,uT)*outAt(.0,.13,uT-uHit);
  p=pathAt(uT)+p*build*(.69+.12*sin(7.*uT));
}
`
const heat=colors+`
vec4 paint(Hit h){
  float n=strata(6.*h.rest+uPattern);
  float spec=gloss(h.normal,h.view,43.);
  vec3 c=spectral(.86*n+.44*h.rest.x)*(.75+.43*keyed(h.normal));
  c+=mix(vec3(1.,.51,.02),uGlow,.32)*(.88*h.edge+.74*spec+.4*n);
  return vec4(c,1.);
}
`
const pennon=flight+`
vec3 surface(vec2 q){
  float t=uT-.61*q.x;
  if(uT>uHit+.61||uT<.06)return vec3(0.);
  float a=seat.x+uDirection*(3.74*uT-3.13*q.x);
  float r=smoothstep(.01,.94,t)*(.34+.68*q.x)*seat.y;
  float blur=lattice(vec3(seat.x,3.*q.x-4.*uT,uPattern));
  float width=(q.y-.5)*seat.z*(.53+.68*blur);
  return pathAt(t)+radial(a)*r*(.62+.49*blur)+radial(a+1.57)*width;
}
`
const rainbow=colors+`
vec4 paint(Hit h){
  float s=h.uv.x,t=uT-.61*s;
  float v=h.uv.y;
  float grain=strata(vec3(v*3.2,s*5.3-uT*5.6,h.seat.x));
  float burn=smoothstep(.24,1.75,uT)*outAt(.0,.14,t-uHit);
  float flame=bell((v-.52+.29*(grain-.5))*3.6)*outAt(.33,1.,s);
  vec3 c=mix(spectral(h.seat.w),uGlow,.19*bell(s*3.)+.077*grain);
  return vec4(c*1.1,burn*flame*smoothstep(.16,.51,grain));
}
`
const falling=flight+`
vec4 mote(float q){
  float t=q*uDuration;
  float age=t-seat.x;
  if(age<0.||age>1.17)return vec4(0.);
  float flame=smoothstep(1.47,1.87,seat.x);
  float sweep=mix(1.-age,grow(age,3.5),flame)*seat.z;
  vec3 p=pathAt(seat.x);
  p+=radial(seat.y+age*1.9*uDirection)*sweep;
  p.y+=mix(trait.z-.52,-age*age*2.7,flame);
  float present=smoothstep(.0,.13,min(t,age))*outAt(.65,1.17,age);
  return vec4(p,seat.w*present*outAt(.0,.29,t-uHit));
}
`
const prongs=colors+`
vec3 arc(float t,vec4 path){
  float v=clamp((t-uHit-path.w)/path.z,0.,1.);
  float arm=path.y*(1.-pow(max(0.,1.-v),2.56));
  float a=path.x+.31*sin(v*2.72)*uDirection;
  vec2 p=unitAt(a);
  float parting=grow(v,10.)*.88;
  p.x=mix(p.x,sign(cos(path.x))*(.67+.33*abs(p.x)),parting);
  p.y*=1.-.39*parting;
  p*=arm;
  float y=.11+v*(1.-v)*path.z*path.z*4.44;
  return vec3(p.x,y,p.y);
}
`
const streamers=prongs+`
vec3 surface(vec2 q){
  float t=uT-q.x*.79;
  vec3 p=arc(t,seat);
  float width=trait.y*(q.y-.5)*(1.-q.x);
  float a=seat.x+1.57+uDirection*(1.8*q.x+.71*t);
  p.xz+=width*unitAt(a);
  p.y+=width*.42;
  return p;
}
`
const glint=colors+`
vec4 paint(Hit h){
  float v=(uT-h.uv.x*.79-uHit-h.seat.w)/h.seat.z;
  float alpha=bell((h.uv.y-.5)*4.3)*outAt(.0,1.,h.uv.x)*outAt(.69,.98,v)*smoothstep(.0,.11,v);
  float opened=smoothstep(.087,.24,uT-uHit);
  float cold=opened*outAt(.11,.42,v);
  return vec4(mix(spectral(h.trait.x),uGlow,.38-.27*cold)*(1.26+.26*uPower),alpha*(1.-.83*cold));
}
`
const rain=prongs+`
vec4 mote(float q){
  float t=q*uDuration,age=t-uHit-seat.w;
  float lag=trait.w*.442;
  if(age<lag||age>seat.z+.55)return vec4(0.);
  vec3 p=arc(t-lag,seat);
  vec3 kick=cellular3(trait.xyz*23.)-.5;
  p+=kick*grow(age-lag,3.2)*trait.z;
  p.y-=lag*age*1.21;
  if(p.y<.03)p.y=.03+.41*abs(sin(p.y*1.64))*exp((p.y-.03)*.74);
  // The flash falls away at the centre, leaving room for the brass fan.
  float gap=smoothstep(.073,.34,t-uHit)*outAt(.65,2.47,abs(p.x));
  return vec4(p,trait.y*(1.-.84*gap)*outAt(seat.z*.83,seat.z+.55,age));
}
`
// Solid star points travel through the spray, roll over and gutter
// when their stream hits the dial for the second time.
const rollOver=prongs+`
void pose(inout vec3 p,inout vec3 n){
  float t=uT-trait.y,age=t-uHit-seat.w;
  float glow=smoothstep(.04,.31,age)*outAt(.71,1.,age/seat.z);
  float angle=age*(3.46+5.73*trait.z)+uPattern;
  p.xy=spun(angle)*p.xy;n.xy=spun(angle)*n.xy;
  p.xz=spun(angle*.57)*p.xz;n.xz=spun(angle*.57)*n.xz;
  p=arc(t,seat)+p*trait.w*glow;
}
`
const facets=colors+`
vec4 paint(Hit h){
  vec3 c=mix(spectral(h.trait.x),uGlow,.11+.43*keyed(h.normal));
  c+=uGlow*(h.edge*.39+.73*gloss(h.normal,h.view,31.));
  return vec4(c,1.);
}
`
const middle=colors+`
vec3 surface(vec2 q){
  float age=uT-seat.x;
  if(age<0.||age>1.55)return vec3(0.);
  float a=q.x*turn,rise=grow(age,3.2);
  vec2 ray=unitAt(a);
  float notes=lattice(vec3(ray*uCount,uPattern+age));
  float r=rise*seat.y*(.46+.47*q.y+.15*notes);
  float petals=cos(a*uCount+uPattern)+.41*sin(a*12.);
  float lip=(.25+1.16*notes+.21*petals)*sin(3.14159*q.y);
  float h=.061+lip*seat.w*grow(age,21.)*outAt(.11,.87,age);
  vec2 p=unitAt(a+.23*rise*(1.-q.y)*uDirection)*r;
  vec3 arc=vec3(p.x,h,p.y);
  if(seat.z>0.)arc.yz=spun(-.97)*arc.yz+vec2(seat.z,-.81);
  return arc;
}
`
const shock=colors+`
vec4 paint(Hit h){
  float age=uT-h.seat.x;
  float x=h.uv.x,v=h.uv.y;
  vec2 ray=unitAt(x*turn);
  float n=strata(vec3(ray*9.,v*3.-age*6.+uPattern));
  float streak=bell((v-.83+.19*(n-.5))*14.);
  float film=bell((v-.67)*3.)*smoothstep(.24,.68,n);
  float alpha=(.77*streak+.56*film)*outAt(.16,h.seat.z>.0?1.16:.52,age);
  float echo=h.trait.x;
  vec3 hue=mix(spectral(x+.13*uT+echo*.12),uGlow,(.17+.36*streak)*(1.-.41*echo));
  // The secondary crests disperse into two colours. Keep their feet clear
  // of the first hot impact, which still lights the whole escapement.
  float edge=smoothstep(.15,.83,v);
  float contact=max(step(.01,h.seat.z),outAt(.082,.27,uT-uHit));
  float veil=mix(mix(.36,1.,contact),.063+.31*edge,echo);
  float channel=.5+.5*cos(turn*x*uCount+uPattern+h.trait.y);
  hue=mix(hue,mix(uBody,vec3(1.,.069,.34),channel),echo*.56);
  return vec4(hue*(.86+.62*uPower),alpha*veil);
}
`

function meteor(scene){
  const {group,uniforms,detail,own,loose,roll,hit}=scene
  const base={uniforms,detail},shine={...base,flat:true,transparent:true,blending:AdditiveBlending}
  const thickness=detail.pick(1,1.32,1.84)
  const nucleus=bodies(group,{...base,name:'Burning nucleus',geometry:star(roll),pose:blazing,paint:heat,side:DoubleSide})
  const tail=surface(group,{...shine,name:'Spectral tail',shape:pennon,paint:rainbow,
    columns:detail.pick(113,64,43),rows:detail.pick(6,5,3),
    copies:copiesOf(own.count,i=>[[i*6.283/own.count,roll.range(.86,1.15),roll.range(.44,.9),i/own.count],
      [0,0,0,0]])})
  const sparks=motes(group,{...base,name:'Sparks in flight',copies:copiesOf(loose(2310,231),()=>[
    [roll.range(-.61,hit),roll.range(0,6.283),roll.range(.28,1.69),roll.range(.006,.041)*thickness],
    [roll.next(),roll.next(),roll.next(),roll.next()]]),mote:falling,speck:stars,fit:true,stretch:3.52})
  const n=own.count*3,arcRoll=dice(scene.recipe.seed,525)
  const paths=Array.from({length:n},(_,i)=>[
    [i*6.283/n+arcRoll.range(-.07,.07),arcRoll.range(2.84,5.25),arcRoll.range(.76,1.94),arcRoll.range(0,.118)],
    [i/n,arcRoll.range(.052,.15),arcRoll.next(),arcRoll.next()]])
  const arches=surface(group,{...shine,name:'Falling arches',shape:streamers,paint:glint,
    columns:detail.pick(72,41,20),rows:detail.pick(4,3,1),copies:copiesOf(n,i=>paths[i])})
  const spray=motes(group,{...base,name:'Prismatic rain',copies:copiesOf(loose(4240,447),i=>[
    paths[i%n][0],[paths[i%n][1][0],roll.range(.007,.044)*thickness,roll.range(.06,1.14),roll.next()]]),
    mote:rain,speck:stars,fit:true,stretch:2.72})
  const rolling=bodies(group,{...base,name:'Rolling stars',geometry:star(arcRoll,{points:1,core:.33}),
    pose:rollOver,paint:facets,copies:copiesOf(n*detail.pick(2,1,1),i=>[
      paths[i%n][0],[paths[i%n][1][0],i<n?0:.34,arcRoll.next(),arcRoll.range(.088,.171)]])})
  const beats=[[hit,4.96,0,1.21],[hit+.12,3.91,0,2.1],[hit+.21,2.52,0,2.6],[5.4,3.31,3.01,.49]]
  const bloom=surface(group,{...shine,name:'Bloom',shape:middle,paint:shock,columns:detail.pick(127,81,44),
    rows:detail.pick(13,9,5),copies:copiesOf(beats.length,i=>[beats[i],[i===1||i===2?1:0,i===2?Math.PI:0,0,0]])})
  return {nucleus,tail,sparks,arches,spray,rolling,bloom}
}

export default function build(stage){
  const scene=instance(stage,plan)
  const {group,own,hit,light,picture,power}=scene
  const {tracks,update:updateClock}=clock(scene)
  const {nucleus,tail,sparks,arches,spray,rolling,bloom}=meteor(scene)
  const {body,wings,dust}=butterfly(group,scene,tracks)
  function tick(t){
    // Leave at least 40 ms around the earliest birth and latest decay,
    // including the longest seeded delay and the full trail of each arc.
    nucleus.visible=t<hit+.17
    tail.visible=t<hit+.66
    sparks.visible=t<hit+.34
    const impact=t>hit-.04
    arches.visible=impact&&t<hit+2.9
    spray.visible=impact&&t<hit+2.66
    rolling.visible=impact&&t<hit+2.45
    bloom.visible=impact&&(t<hit+1.81||t>5.36&&t<7)
    body.visible=t>2.87&&t<8.5
    wings.visible=t>2.87&&t<8.38
    dust.visible=t>5.36&&t<9.3
    if(t<hit){
      const q=1-Math.max(0,(t-.47)/(hit-.47))**3.54
      const sweep=Math.sin(q*Math.PI)
      light.position[0]=-own.direction*(5.87*own.path*q-.61*sweep)
      light.position[1]=.15+9.06*q
      light.position[2]=1.3*q-1.11*sweep
      light.intensity+=9*power*Math.min(1,t)
    }else{
      const h=Math.min(1,Math.max(0,(t-2.94)/1.58))
      light.position[1]=.15+2.86*h*h*(3-2*h)
      if(t>=5.4)light.intensity+=18*power*Math.exp(-4.2*(t-5.4))
      const land=Math.max(0,Math.min(1,(t-7.22)/1.32))
      light.position[1]-=2.86*land*land*(3-2*land)
      light.intensity+=9*power*Math.exp(-((t-8.47)**2)*14)
    }
    updateClock(t)
    picture.shaft*=1.62
  }
  return tick
}
