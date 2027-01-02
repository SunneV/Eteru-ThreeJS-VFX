import {AdditiveBlending} from 'three'
import {copiesOf,motes,surface} from '../../../../core/formKit/parts.js'
import {frame,instance,planOf} from '../scene.js'
import {glacialField,shore} from './ice.js'

const field=planOf('amberCascade',221)
export function plan(seed){
  const shape=field(seed)
  // Wide showers can trace a ring. Narrow ones read as one frozen globe.
  if(shape.layout===1&&shape.count<=5)shape.layout=0
  if(shape.layout===0)shape.size=1
  return shape
}

// Intersect the falling thread with the upper zero of each distance field:
// a sphere, a ring in the xy plane or a capsule along x. The nearest point on
// its medial axis also gives the gradient. Transform the normal by inverse scale.
export function collision({layout,size,direction,path},x,z){
  const ring=layout===1,arc=ring?.69:0,cap=layout===2?.62:0
  const dx=x-Math.min(cap,Math.max(-cap,x))
  const r=Math.sqrt((1-arc)**2-z*z)+arc
  const y=Math.sqrt(r*r-dx*dx)
  const nx=dx*(1-arc/r)/size,ny=y*(1-arc/r),nz=z
  const len=Math.hypot(nx,ny,nz),c=Math.cos(path*.35),s=direction*Math.sin(path*.35)
  return {point:[x*size*c-z*s,1.55+y,z*c+x*size*s],normal:[(nx*c-nz*s)/len,ny/len,(nz*c+nx*s)/len]}
}

// Each particle carries its own contact time, position and outgoing velocity.
// The field stays fixed throughout the shower. Even a single frame taken
// out of order has the exact same deflection and the same footprint.
const strikeInterval=14
function showers({own,roll,hit,detail},n){
  const {count,layout,path,pattern,direction}=own
  return copiesOf(n,i=>{
    const stream=i%count,beat=i%strikeInterval===0
    const t=beat?hit+roll.range(0,.21):roll.range(1.02,6.42)
    const phase=pattern+stream/count*2*Math.PI+t*path*direction*.57
    const x=Math.sin(phase)*(layout===2?1.30:.71)+roll.range(-.12,.12)
    // On the long, flat shoulder the normal must send even the slowest
    // rebound clear of the field before the particle falls back down.
    const jitter=layout===2?.18:.24,depth=layout===2?.55:layout===1?.26:.48
    const z=(Math.cos(phase)*.7+roll.range(-jitter,jitter))*depth
    const {point,normal:[nx,ny,nz]}=collision(own,x,z)
    const speed=8,restitution=roll.range(.31,.60)+(beat?.2:0),impulse=(1+restitution)*ny*speed
    const radius=roll.range(.009,.027)*(beat?1.32:1)*detail.pick(1,1.21,1.71)
    return [[...point,t],[nx*impulse,ny*impulse-speed,nz*impulse,radius]]
  })
}

const rebound=`
float poolTime(vec4 place,vec4 speed){
  return (speed.y+sqrt(speed.y*speed.y+19.6*(place.y-.038)))/9.8;
}
float rippleLife(vec4 place,vec4 speed){
  float strike=9.8*poolTime(place,speed)-speed.y;
  float grain=cellular(place.xzw*vec3(19.,31.,9.));
  return .29+.21*smoothstep(5.2,8.52,strike)+.31*grain;
}
`
const fall=frame+rebound+`
// Time after impact on the field. Solve y(t) = 0 once, then skip.
float flightTime(){return (8.-sqrt(64.-19.6*(4.75-seat.y)))/9.8;}
float floorTime(){
  return poolTime(seat,trait);
}
vec3 pathAt(float t){
  float skip=floorTime(),b=max(0.,t-skip);
  float h=(t<0.?-8.:trait.y)*t-4.9*t*t;
  vec3 p=seat.xyz+vec3(trait.x,0.,trait.z)*grow(t,1.63)/1.63;
  p.y+=h;
  if(t<0.){
    float f=clamp(-t/flightTime(),0.,1.);
    float lift=f*f;
    p.xz=spun(uDirection*lift*2.44)*seat.xz*(1.-.45*lift);
    p.xz+=lift*vec2(.74*uDirection+.35*sin(seat.w*3.1),-.23);
  }
  if(b>0.)p.y=.038+max(0.,b*(1.9-4.9*b));
  return p;
}
float lifeAt(float t){
  return smoothstep(-flightTime(),.13-flightTime(),t)*outAt(.18,.47,t-floorTime())*outAt(7.7,uDuration-.06,uT);
}
// A transparent globe writes no depth. Attenuate sparks seen across a chord
// of ice, so that a ricochet behind the field never looks like a penetration.
float transmission(vec3 p){
  if(uLayout>.5)return 1.;
  vec3 ray=normalize((inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz-p);
  vec3 c=vec3(0.,1.55,0.)-p;
  float chord=length(c-ray*max(0.,dot(c,ray)));
  float frozen=smoothstep(.02,1.05,uT)*outAt(6.51,7.36,uT);
  return 1.-.94*frozen*outAt(.88,1.,chord);
}
`
const flecks=fall+`
vec4 mote(float q){
  float t=q*uDuration-seat.w;
  vec3 p=pathAt(t);
  float burst=bell(t*36.)+bell((t-floorTime())*22.);
  return vec4(p,trait.w*lifeAt(t)*transmission(p)*(1.+1.48*burst*uPower));
}
`
const paint=frame+`
vec4 speck(vec2 f,float speed){
  float age=uT-vSeat.w,w=length(f),center=bell(w*2.7),d=bell(age*28.);
  vec3 hue=mix(uDeep,uBody,smoothstep(.01,.045,vTrait.w)+center*.58);
  hue=mix(hue,uGlow,.14+center*.4);
  hue=mix(hue,uDeep,.6*smoothstep(.35,1.1,age));
  float heat=.86+.33*bell((uT-uHit)*4.)*uPower;
  return vec4(hue*heat*(.57+d+center*1.65),outAt(.1,1.,w));
}
`
const filament=fall+`
vec3 surface(vec2 q){
  float t=uT-seat.w;
  if(t>floorTime()+.34||t<-.68)return vec3(0.);
  float a=t-(1.-q.x)*.18;
  vec3 p=pathAt(a),along=p-pathAt(a-.005);
  vec3 side=normalize(cross(eyePoint()-p,along)+vec3(1e-6));
  return p+side*(2.*q.y-1.)*trait.w*(.19+.57*q.x)*lifeAt(a)*transmission(p);
}
`
const golden=frame+`
vec4 paint(Hit h){
  float t=uT-h.seat.w-(1.-h.uv.x)*.18;
  float width=outAt(.1,1.,abs(h.uv.y*2.-1.));
  return vec4(mix(uDeep,uBody,h.uv.x*.62)+uBody*bell(t*20.),.82*h.uv.x*width);
}
`
const landing=fall+`
vec3 surface(vec2 q){
  float s=floorTime(),b=uT-seat.w-s;
  float life=rippleLife(seat,trait);
  if(b<0.||b>life)return vec3(0.);
  vec3 p=pathAt(s);
  // A fast skip drags the crest away from the contact and leaves a longer
  // wake. The local y axis of the patch follows that velocity.
  vec2 dir=normalize(trait.xz+vec2(.0001,0.));
  float slip=clamp(.052*length(trait.xz),.0,.37);
  float span=(.23+.46*life)*(.73+.67*grow(b,4.));
  vec2 g=(q*2.-1.)*span;
  p.xz+=vec2(-dir.y,dir.x)*g.x+dir*(g.y*(1.+slip)+slip*grow(b,3.8));
  p.y=.034;
  return p;
}
`
const wet=shore+rebound+`
vec4 paint(Hit h){
  float age=uT-h.seat.w-poolTime(h.seat,h.trait);
  float phase=age/rippleLife(h.seat,h.trait);
  vec2 p=h.uv*2.-1.;
  float r=length(p),reach=grow(phase,2.52);
  float n=lattice(vec3(h.pos.xz*11.-age*breeze,h.seat.w));
  vec2 arc=p/max(.002,r);
  float chop=lattice(vec3(arc*3.1,h.seat.x*4.+age));
  float d=r-reach*(.73+.16*(n-.5)+.19*(chop-.5));
  float ring=ink(d,.028)+.36*ink(d+.09+.11*chop,.023);
  float spray=smoothstep(.15,.83,n+.61*chop+.27*arc.y-.43*phase);
  float heat=outAt(.07,.87,phase);
  vec3 cool=vec3(.11,.64,1.);
  vec3 glint=mix(cool,mix(uGlow,uBody,reach),heat);
  vec3 shade=glint*ring+mix(cool*.41,uDeep,heat)*bell(8.*d);
  float alpha=(.27+.38*outAt(.0,.13,age))*outAt(.23,1.,phase);
  float dist=length(h.pos.xz);
  float edge=lake(h.pos.xz/max(.001,dist))-dist;
  return vec4(shade,alpha*spray*outAt(.83,.99,r)*smoothstep(.0,.27,edge)*openAt());
}
`

// The hottest ore collects under the lip of an overturning cloud. Each
// thread narrows as it tears away and accelerates into free fall.
const foundry=frame+`
vec3 surface(vec2 q){
  float v=q.y,a=q.x*turn+uDirection*uT*.39;
  float t=uT-uHit;
  float reach=.37+v*(.95+.13*uCount);
  float tooth=sin(a*uCount+uPattern);
  float r=reach*(1.+.14*tooth)+.23*v*tooth;
  vec2 root=vec2(.74*uDirection+.35*sin((uT+.39)*3.1),-.23);
  float heat=bell((t+.26)*6.2),alive=smoothstep(0.,.82,uT)*outAt(5.81,6.69,uT);
  vec2 p=root+unitAt(a)*r*(.55+.45*alive);
  float n=strata(vec3(p*2.7,uT*.78));
  return vec3(p.x,4.52+.46*sqrt(v)+v*.42*n-.25*heat+.22*n,p.y);
}
`
const ore=frame+`
vec4 paint(Hit h){
  float v=h.uv.y,t=uT-uHit;
  vec3 q=vec3(h.pos.xz,uT*.65);
  q.xy=spun(v*.9)*q.xy;
  float n=strata(q*1.63+uPattern);
  float rough=strata(q*3.5+2.32*n);
  float live=smoothstep(0.,.69,uT)*outAt(5.84,6.92,uT);
  float glow=outAt(.02,.84,v+.34*n);
  float flame=bell((rough-.54)*12.)+bell((n-.37)*16.)*.4;
  vec3 color=mix(vec3(.016,.006,.003)+.04*uDeep*n,uBody*.47,glow);
  color+=mix(uBody,uGlow,.55*glow)*flame*(.45+1.36*glow+.84*bell((t+.4)*4.));
  float mist=outAt(.32,.98,v+.74*(rough-.4));
  return vec4(color,live*mist*smoothstep(.02,.48,n+glow*.52)*outAt(.9,1.,v));
}
`
// Cold spray follows the same thermal shock. Each crystal chips away from
// an actual strike in the bright, synchronised group of falling coals.
const blast=frame+`
vec4 mote(float q){
  float age=q*uDuration-seat.w;
  if(age<0.||age>1.3)return vec4(0.);
  float r=trait.x*grow(age,6.1);
  vec2 xz=seat.xz+unitAt(trait.w+.24*uDirection*age)*r;
  float h=seat.y+age*(trait.y-4.9*age);
  float fade=outAt(.08,1.3,age)*smoothstep(.0,.11,h);
  return vec4(xz.x,h,xz.y,(.011+.027*trait.z)*fade);
}
`
const steam=frame+`
vec4 speck(vec2 f,float speed){
  float d=length(f);
  vec3 hue=mix(vec3(.008,.37,.98),uGlow,vTrait.z*vTrait.z*.54);
  return vec4(hue*(.57+bell(d*3.))*uPower,outAt(.0,1.,d));
}
`

export default function build(stage){
  const s=instance(stage,plan),{group,uniforms,detail,loose}=s
  const base={uniforms,detail},lit={...base,blending:AdditiveBlending,transparent:true,flat:true}
  const sparks=showers(s,loose(8600,817))
  const first=n=>({...sparks,count:Math.min(loose(n,Math.round(n*.117)),sparks.count)})
  glacialField(s,first(2410))
  motes(group,{...base,name:'Reflected coals',copies:sparks,mote:flecks,speck:paint,stretch:3.4,fit:true})
  surface(group,{...lit,name:'Threads of gold',copies:first(1540),columns:detail.pick(12,9,5),rows:1,
    shape:filament,paint:golden,order:6})
  surface(group,{...lit,name:'First landing',copies:first(750),columns:1,rows:1,shape:landing,paint:wet,order:2})
  surface(group,{...base,name:'Crucible in the sky',columns:detail.pick(84,58,32),rows:detail.pick(18,12,8),
    shape:foundry,paint:ore,closed:true,transparent:true,flat:true})
  const {roll}=s
  motes(group,{...base,name:'Splash of frost',copies:copiesOf(loose(814,136),i=>{
    const j=(i%Math.ceil(sparks.count/strikeInterval))*strikeInterval*4
    const [x,y,z,t]=sparks.seat[0].subarray(j,j+4)
    const a=Math.atan2(z,x)+roll.range(-1.43,1.43)
    return [[x,y,z,t],[roll.range(.86,3.54),roll.range(-.46,4.52),roll.next(),a]]
  }),mote:blast,speck:steam,stretch:4.5,fit:true})
  return t=>{
    stage.picture.blur*=.45
    stage.light.intensity*=.8
    stage.light.position[1]+=1.86*Math.exp(-((t-.97)**2)*1.8)
  }
}
