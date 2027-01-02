import {AdditiveBlending} from 'three'
import {copiesOf,mark,motes,surface} from '../../../../core/formKit/parts.js'
import {frame,instance,planOf} from '../scene.js'
import {swim} from './flight.js'
import {ocean,tide} from './wake.js'

export const plan=planOf('manta',194)

const hide=swim+`
vec3 surface(vec2 q){return ray(q,uT,seat.x);}
`
const scales=swim+`
vec4 paint(Hit h){
  float s=abs(h.uv.x*2.-1.),v=h.uv.y,rim=fresnel(h.normal,h.view,2.3);
  float fleck=strata(vec3(s*8.,v*4.,uPattern));
  float life=min(uT-.65-.92*s-.29*v,leaves(h.uv)-uT)+.32*(fleck-.5);
  if(life<0.)discard;
  float line=s*uCount*1.95+.49*sin(4.1*v+s*3.3);
  float streak=ink(fract(line)-.5,.018)*smoothstep(.2,.6,s);
  float dorsal=ink(s-.067-.018*cos(v*11.),.005);
  vec2 scales=fract(vec2(line,v*7.))-.5;
  float spot=outAt(.025,.19,length(scales))*smoothstep(.1,.42,s);
  float front=outAt(.0,.105,v)+smoothstep(.89,.995,v);
  float shine=keyed(h.normal)*.35+gloss(h.normal,h.view,26.)*.8;
  float lit=pow(.5+.5*cos(turn*(v-uT+.5*s)),7.);
  float impulse=bell((s-.85-.63*sin((uT-3.54)*5.))*9.);
  vec3 wet=uDeep*(.11+.34*shine)+uBody*(.025+.32*rim+.42*shine*fleck+.34*spot);
  vec3 vein=mix(uBody,uGlow,.5+.48*sin(10.*s+uPattern));
  wet+=vein*(streak*(.25+.65*lit)+dorsal*.46+front*(.5+.7*rim));
  float ribs=bell((v-.23-.18*cos(15.*s+uPattern))*17.)*smoothstep(.21,.56,s);
  float heel=bell((s+.057*sin(v*4.)-.224)*43.)*smoothstep(.16,.76,v);
  wet+=uGlow*(ribs*.35+heel*.76+outAt(0.,.09,life));
  wet+=(uGlow*.34+uBody*.19)*impulse*(.19+spot+front*.53);
  float eye=length(vec2((s-.183)*2.65,(v-.119)*1.8));
  float belly=1.-step(0.,h.seat.x);
  float gills=ink(fract(v*16.)-.5,.068)*smoothstep(.06,.12,s)*outAt(.155,.21,s);
  gills*=smoothstep(.18,.24,v)*outAt(.46,.51,v);
  wet+=belly*(.12*uBody+.08*uGlow)*outAt(.0,.48,s);
  wet*=1.-.86*belly*gills;
  float iris=outAt(.081,.095,eye),pupil=outAt(.019,.035,eye);
  float glare=bell(length(vec2((s-.171)*2.65,(v-.102)*1.8))*53.);
  wet=mix(wet,vec3(.002,.012,.034)+uGlow*(2.2*ink(eye-.059,.013)+glare*3.+.24*(1.-pupil)),iris);
  float jaw=ink(v-.087-.059*cos(s*22.),.012)*outAt(.062,.127,s);
  wet+=uGlow*.62*jaw;
  float opacity=.41+.57*min(1.,rim+front+spot);
  return vec4(wet,smoothstep(.0,.15,life)*max(iris,opacity));
}
`

// The tail remembers the point where it joined the spine.
const tail=swim+`
vec3 surface(vec2 q){
  float v=q.y,back=uT-.72*v;
  vec3 p=ray(vec2(.5,1.),back,0.);
  p.x+=uDirection*(.42*sin(back*3.1-v*1.35)+.14*sin(back*7.-v*4.))*v;
  p.z-=v*(1.54+.28*uLayout);
  p.y+=v*(.61*sin(v*4.-back*1.85)+.53);
  p.xy+=unitAt(q.x*turn)*(.048-.034*v);
  return p;
}
`
const spine=frame+`
vec4 paint(Hit h){
  float k=uT-h.uv.y*.64;
  float fade=smoothstep(.77,1.9,k)*outAt(uHit+.28,uHit+.91,k);
  return vec4(mix(uBody,uGlow,h.uv.y*.82)*(1.02+gloss(h.normal,h.view,45.)),fade*outAt(.68,1.,h.uv.y));
}
`

// A particle is born on the wing at the instant a wave crosses it. Sample
// that instant for every trail vertex so none are dragged by a later stroke.
const current=swim+`
vec3 thread(float t){
  float become=.86+.83*abs(seat.x*2.-1.)+.26*seat.y+.22*trait.z;
  float breakAt=leaves(seat.xy)+.21*(trait.x-.5);
  float stamp=clamp(t,become,breakAt);
  vec3 birth=ray(seat.xy,stamp,seat.z);
  float f=become-t;
  if(f>0.){
    float angle=trait.w*turn+uPattern-f*3.54*uDirection;
    vec2 whirl=unitAt(angle)*(.19+.57*f+.15*trait.y);
    vec3 forming=pathAt(stamp)+vec3(whirl.x,.03,whirl.y);
    forming.y=.035+(1.-smoothstep(.2,1.42,f))*(forming.y-.035);
    return mix(birth,forming,smoothstep(0.,1.24,f));
  }
  float age=max(0.,t-breakAt);
  if(age==0.)return birth;
  vec3 speed=(birth-ray(seat.xy,stamp-.045,seat.z))/.045;
  float drag=grow(age,3.8)*.092;
  float a=turn*trait.w+uPattern*.41+age*uDirection*(1.95+trait.z*.48);
  vec2 coil=unitAt(a);
  float radius=(.38+1.91*trait.x)*grow(age,2.3);
  float spray=1.47*age-.69*age*age;
  vec3 p=birth+speed*drag+vec3(coil.x*radius,spray,coil.y*radius);
  p.xz=spun(age*uDirection*.64)*p.xz;
  p.y+=.36*radius*sin(a+1.35);
  p+=grow(age,1.9)*wander(age*.21,trait.y*20.)*(.08+.39*trait.z);
  p.y=max(.034,p.y);
  return p;
}
float signal(float t){
  float leave=leaves(seat.xy);
  return smoothstep(.08,.81,t)*outAt(leave+.36+trait.z,leave+1.96+trait.z,t)*outAt(uDuration-.77,uDuration-.091,t);
}
`
const dots=current+`
vec4 mote(float q){
  float t=q*uDuration;
  float departing=smoothstep(uHit,uHit+.85,t);
  float hot=.48+bell((t-leaves(seat.xy))*5.);
  return vec4(thread(t),seat.w*signal(t)*(.78+.22*departing+.17*hot));
}
`
const hues=frame+`
vec3 spark(vec4 a,vec4 b){
  float gold=smoothstep(.4,.62,b.y+.51*sin(b.w*turn+uPattern)-.19);
  return mix(uBody,mix(uGlow,vec3(1.,.36,.04),.69),gold);
}
`
const grains=hues+`
vec4 speck(vec2 f,float speed){
  float radius=length(f),center=bell(radius*2.9);
  float scatter=smoothstep(uHit,uHit+.72,uT);
  vec3 shade=spark(vSeat,vTrait)*(.58+1.14*center+.32*scatter);
  return vec4(shade,outAt(.0,1.,radius)*(.28+.34*scatter));
}
`
const trail=current+`
vec3 surface(vec2 q){
  float t=uT-(1.-q.x)*.40;
  vec3 p=thread(t),v=p-thread(t-.019);
  vec3 edge=normalize(cross(v,eyePoint()-p)+vec3(.00001));
  p+=edge*(q.y*2.-1.)*(.004+.008*trait.z)*q.x*signal(t);
  return p;
}
`
const strings=hues+`
vec4 paint(Hit h){
  float trail=smoothstep(.0,.94,h.uv.x)*outAt(.0,.5,abs(h.uv.y-.5));
  float freed=smoothstep(uHit,uHit+.68,uT)+outAt(1.,2.,uT);
  return vec4(spark(h.seat,h.trait),trail*(.045+.44*freed)*outAt(uDuration-.57,uDuration-.053,uT));
}
`
// The wake is laid down where the leading edge passed.
const wake=swim+`
vec4 mote(float q){
  float age=q*uDuration-seat.y;
  if(age<0.||age>1.17)return vec4(0.);
  vec3 p=ray(vec2(seat.x,seat.z),seat.y,1.);
  p.x+=sign(seat.x-.5)*age*(.19+trait.y*.35);
  p.y+=age*(trait.x-.5)*.51-.67*age*age;
  p.z-=.94*age;
  p+=.26*age*wander(age*.23,uPattern+trait.w*33.);
  p.y=max(.034,p.y);
  return vec4(p,seat.w*outAt(.04,1.14,age));
}
`

const spray=frame+`
vec4 mote(float q){
  float t=q*uDuration-uHit-seat.w,reach=grow(t,2.9)*seat.y;
  if(t<0.||t>1.47)return vec4(0.);
  vec3 p=vec3(cos(seat.x)*reach,seat.z*t-4.9*t*t+.06,sin(seat.x)*reach);
  float visible=smoothstep(.02,.13,p.y);
  return vec4(p,visible*(.012+.028*trait.z)*outAt(.07,1.43,t)*uPower);
}
`
const shoal=swim+tide+`
vec4 mark(vec2 p,float r,float a){
  float t=uT-uHit;
  float n=strata(vec3(p*1.24+uPattern,uT*.4));
  float water=strata(vec3(p*vec2(2.4,4.6)+n*2.86,-uT*.53));
  float line=bell((water-.51)*22.);
  float broken=r+.37*(n-.5)+.18*sin(a*3.+1.8*r+.4*uT),front=breakRadius(a,t);
  float crest=bell((broken-front)*7.)*(1.+.66*n);
  float wake=bell((broken-front+.63)*8.)*(.34+.65*n);
  float rim=(crest+wake)*grow(t,76.)*outAt(.09,1.7,t)*uPower*(.21+.53*n+.29*line);
  float pool=length(vec2(p.x*1.17,p.y+1.91));
  float wet=outAt(2.91,7.14,pool)*smoothstep(0.,1.14,uT)*outAt(7.54,uDuration-.04,uT);
  vec3 hue=uDeep*.13+uBody*(.048+.42*line)*n;
  float dark=length((p-pathAt(uT).xz)*vec2(.36,.86));
  hue*=1.-.72*outAt(.05,1.,dark)*smoothstep(1.,1.8,uT)*outAt(5.1,6.8,uT);
  hue+=mix(uBody,uGlow,water)*(.42+line)*rim;
  return vec4(hue,min(1.,wet*.79+rim));
}
`

export default function build(stage){
  const s=instance(stage,plan),{group,uniforms,detail,own,loose,roll,hit}=s
  const base={uniforms,detail},lit={...base,blending:AdditiveBlending,transparent:true,flat:true}
  surface(group,{...base,name:'Back and belly',copies:copiesOf(2,i=>[[i?1:-1,0,0,0],[0,0,0,0]]),
    columns:detail.pick(144,90,54),rows:detail.pick(36,21,11),shape:hide,paint:scales,transparent:true})
  const whip=surface(group,{...base,name:'Whip tail',columns:detail.pick(12,9,6),rows:detail.pick(56,35,20),
    shape:tail,paint:spine,closed:true,transparent:true})
  // Wings narrow towards the tips. Sample in proportion to chord length.
  const scalesOnRay=copiesOf(loose(7900,964),i=>[
    [.5+roll.sign()*.5*(1-Math.sqrt(roll.next())),roll.next(),roll.sign(),roll.range(.005,.017)*detail.pick(1,1.26,1.96)],
    [roll.next(),roll.next(),roll.next(),(i%own.count)/own.count]])
  motes(group,{...base,name:'Shedding scales',copies:scalesOnRay,mote:dots,speck:grains,fit:true,stretch:2.6})
  surface(group,{...lit,name:'Past positions',copies:{...scalesOnRay,count:loose(1040,135)},shape:trail,
    paint:strings,columns:detail.pick(15,9,6),rows:1,order:5})
  const tips=motes(group,{...base,name:'Wingtip spray',mote:wake,speck:grains,fit:true,stretch:2.6,
    copies:copiesOf(loose(2270,273),i=>[
      [.5+roll.sign()*roll.range(.36,.50),roll.range(1.76,5.91),roll.range(.43,1.),roll.range(.007,.021)*detail.pick(1,1.29,1.74)],
      [roll.next(),roll.next(),roll.next(),(i%own.count)/own.count]])})
  const splash=motes(group,{...base,name:'Spray under the wings',mote:spray,speck:grains,fit:true,stretch:4,
    copies:copiesOf(loose(980,115),()=>[[roll.range(0,6.283),roll.range(1.6,4.3),roll.range(1.2,6.2),roll.range(.0,.16)],
      [roll.next(),roll.next(),roll.next(),roll.next()]])})
  mark(group,{...base,name:'Surface tension',radius:9.33,paint:shoal})
  const updateOcean=ocean(s)
  return t=>{
    // Include the tail's .64 s lag and the last particles' full flight.
    whip.visible=t>.72&&t<hit+1.61
    tips.visible=t>1.71&&t<7.13
    splash.visible=t>hit-.04&&t<hit+1.68
    updateOcean(t)
    stage.light.position[1]+=(1-Math.exp(-((t-hit)**2)*2.1))*1.55
    stage.picture.blur*=.43
    stage.light.position[2]=-3.5*Math.min(1,Math.max(0,(hit-t)*.82))
  }
}
