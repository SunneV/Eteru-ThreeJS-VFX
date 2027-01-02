import {DoubleSide,IcosahedronGeometry,NormalBlending} from 'three'
import {bodies,copiesOf,motes} from '../../../../core/formKit/parts.js'
import {powder} from './bed.js'
import {flights} from './path.js'

// Both sides of a jump contribute real launch points. At takeoff the
// front pair is already clear. At touchdown all six claws crush the crust.
export function kicks(actor){
  const events=[]
  for(const [j,[start,end]] of flights.entries()){
    for(const land of [false,true]){
      const t=land?end:start
      actor.pose(t)
      for(let i=land?0:2;i<6;i++){
        const pad=actor.uniforms.uPads.value[i]
        events.push({x:pad.x,z:pad.z,t,i,land,force:(land?1:.73)*(j?.64:1)})
      }
    }
  }
  return events
}

const ballistic=powder+`
vec4 flight(float t){
  float age=t-seat.z;
  if(age<.0)return vec4(0.);
  float speed=trait.y*(.733+.28*uPower);
  float span=speed/5.38;
  float life=min(age,span);
  float hop=max(.0,age-span);
  float jump=life*(speed-5.38*life);
  float bound=max(.0,hop*(speed*.24-5.38*hop));
  float reach=(1.-exp(-2.457*life))*.437+.37*min(hop,span*.24);
  vec2 p=seat.xy+reach*vec2(trait.x,trait.z);
  float size=seat.w*(.68+.46*uPower);
  return vec4(p.x,terrain(p)+jump+bound+size*.389,p.y,size);
}
`
const spin=ballistic+`
void pose(inout vec3 p,inout vec3 n){
  vec4 q=flight(uT);
  float a=trait.w+min(max(.0,uT-seat.z),trait.y*.23)*11.7;
  p.xy=spun(a)*p.xy;n.xy=spun(a)*n.xy;
  p.xz=spun(a*.681)*p.xz;n.xz=spun(a*.681)*n.xz;
  p=q.xyz+p*q.w*vec3(1.,.687,.822);
}
`
const iceGrain=powder+`
vec4 paint(Hit h){
  float shine=gloss(h.normal,h.view,71.);
  float sky=.26+.68*keyed(h.normal);
  vec3 c=mix(vec3(.197,.359,.551),vec3(.979,.982,.992),sky);
  return vec4(c+vec3(.709,.879,.968)*shine,1.);
}
`
export function spray({group,roll,detail,own,uniforms,loose},actor){
  const events=kicks(actor)
  const eject=i=>{
    const {x,z,t,i:foot,force,land}=events[i%events.length]
    const outward=foot%2?1:-1,az=roll.range(-1.183,1.183)
    const vx=(Math.sin(az)+(land?.619:-1.152))*own.direction
    const vz=Math.cos(az)*outward
    const w=roll.range(.009,.039)*(.69+.31*force)
    const speed=roll.range(1.36,3.74)*force*(1.29-11.71*w)
    return [[x,z,t+roll.range(.001,.08),w],[vx*speed*.841,speed,vz*speed*.834,roll.range(0,7)]]
  }
  bodies(group,{name:'Snow · chunks tumble, rebound and settle',uniforms,detail,
    geometry:new IcosahedronGeometry(1,0),pose:spin,paint:iceGrain,side:DoubleSide,
    copies:copiesOf(loose(own.count*12,60),eject)})
  motes(group,{name:'Snow · powder stripped from the print',uniforms,detail,
    copies:copiesOf(loose(own.count*36,120),eject),fit:true,stretch:.264,blending:NormalBlending,
    mote:ballistic+`
    vec4 mote(float clock){
      float t=clock*uDuration;
      vec4 q=flight(t);
      // Fine powder drifts out of the fan and settles under drag.
      float age=max(0.,t-seat.z);
      float drift=age*(1.-smoothstep(.037,.82,age));
      q.x+=.39*age*trait.x;
      q.y+=.391*drift*trait.y;
      q.z+=.242*age*trait.z;
      q.w*=.557*(1.-smoothstep(.169,.692,age));
      return q;
    }`,
    speck:`
    vec4 speck(vec2 q,float speed){
      vec3 c=mix(vec3(.373,.624,.817),vec3(.923,.984,1.),fract(2.134*vTrait.w));
      return vec4(c,.881*(1.-smoothstep(.117,1.,dot(q,q))));
    }`})
  motes(group,{name:'Snow · falling crystals in the breeze',uniforms,detail,
    copies:copiesOf(loose(own.count*6,28),()=>[
      [roll.range(-4.33,4.33),roll.next(),roll.range(-2.4,2.4),roll.range(.004,.023)],
      [roll.range(0,6.3),roll.range(.058,.136),roll.next(),0]]),
    fit:true,blending:NormalBlending,stretch:.147,
    mote:powder+`
    vec4 mote(float clock){
      float phase=fract(seat.y-clock*uDuration*trait.y);
      vec2 p=seat.xz+vec2(.481*sin(trait.x+clock*7.61),.393*cos(trait.x+clock*7.64));
      float size=seat.w*smoothstep(.0,.126,phase)*(1.-smoothstep(.841,1.,phase));
      return vec4(p.x,terrain(p)+phase*3.743,p.y,size);
    }`,
    speck:`
    vec4 speck(vec2 q,float speed){
      float sparkle=.638+.212*cos(vTrait.x+11.*vTrait.y);
      float flake=max(abs(q.x),.5*abs(q.x)+.866*abs(q.y));
      return vec4(.854,.928,1.,sparkle*(1.-smoothstep(.09,.941,flake)));
    }`})
}
