import {CylinderGeometry} from 'three'
import {bodies,copiesOf,mark,surface,volume} from '../../../../core/formKit/parts.js'
import {grit} from '../../../../core/matter/grit.js'
import {stoneSurface,stoneTones} from '../../../../core/matter/stone.js'
import {crumble,erosion} from './ash.js'
import {spall} from '../spall.js'
import {frame,lamp,matter,scatter,structure} from '../matter.js'

export const plan=seed=>structure(seed,43,6,10)

// A bank tips up only after the front has gone underneath. The source and
// the last bank stay at opposite ends of the same 10.6 metre fault.
const course=frame+`
float fault(float k){
  float w=sin(k*3.141593),b=uLayout<.5?.96:uLayout<1.5?sin(k*TAU)*1.42:cos(k*9.425)*1.16;
  return uDirection*uPath*w*b;
}
float delay(float k){return .82+(uHit-.82)*pow(sat(k),.76);}
vec3 rootAt(float k){return vec3(k*10.6-5.8,0.,fault(k));}
float crest(float k){return .9+.64*k+1.29*smoothstep(.72,1.,k);}
float cool(float k){return smoothstep(3.6,5.48,uT-k*.92);}
`

const bed=course+grit+`
vec4 mark(vec2 p,float r,float a){
  float k=sat((p.x+5.8)/10.6),t=uT-delay(k),s=uT-uHit;
  vec2 q=p-rootAt(k).xz,end1=p-vec2(4.8,0.);
  vec4 wear=grit(vec3(p*1.6,uPattern)),grain=grit(vec3(p*7.7,uPattern+8.)+wear.yzw*1.4);
  float thick=crest(k),hot=1.-cool(k),d=length(q+vec2(0.,.55*wear.x+.15*grain.y-.35));
  float r1=length(end1),outer=length(p+vec2(5.8,0.)),split=1.-smoothstep(.0,1.3,outer);
  float first=smoothstep(.0,.68,uT)*split,front=smoothstep(-.4,.02,t);
  float fan=1.-smoothstep(0.,3.45,r1);front=max(first,front);
  if(front<=.001||d>2.*thick+1.)discard;
  float belt=1.-smoothstep(.25,1.2,(d+.42*wear.z)/thick);
  float shock=peak((r1-rush(s,8.)*3.45+.32*(grain.z-.5))/.19)*step(0.,s)*exp(-4.*max(0.,s));
  vec2 cell=broken2(p*1.8+wear.yw*.6+grain.xy*.13+uPattern);
  float heat=front*hot,groove=exp(-cell.x*17.),line=exp(-d*6./thick);
  float fire=heat*(line*1.04+1.04*groove*(.4+wear.y)*belt+.86*first);
  float surge=max(peak(t*6.)*belt,peak(s*3.)*fan);
  vec3 c=vec3(.008,.006,.008)+uDeep*(fire+.65*heat*belt+.31*front*groove);
  c+=(mix(uBody,uGlow,smoothstep(.65,1.5,fire))*fire*(.58+1.1*surge)+uBody*shock)*uPower;
  float left=1.-smoothstep(5.1,6.35,uT+.37*(grain.z-.5)+.6*wear.y-.23*k);
  left*=1.-smoothstep(6.11,uDuration-.04,uT);
  return vec4(c,left*sat(front*max(first,belt+line+fan*.76)+shock));
}
`

// A tilted, bevelled prism, roughened in its own coordinates as it rises.
// seat = progress, lateral angle, distance from the fault, radius.
// trait = rise, lean, variation, delay relative to the bank.
const raise=course+`
vec3 raised(vec3 p,float when){
  float k=seat.x,y=p.y+.5,t=when-delay(k)-trait.w;
  if(t<=0.)return vec3(0.);
  float up=rush(t,mix(23.,12.,k))+.079*sin(t*18.)*exp(-6.*t);
  float top=trait.x*up*uSize;
  vec2 go=polar(seat.y);
  vec3 c=rootAt(k);
  c.xz+=go*seat.z;
  p.xz=spun(trait.z*5.)*p.xz;
  float seam=sin(19.*y+trait.z*91.+p.x)*.036;
  p.xz*=seat.w*(1.-.12*y+seam+.1*p.z*p.x-.21*smoothstep(.9,1.,y));
  p.y=top*y*(1.+dot(p.xz,polar(trait.z*42.))*.28)-.12;
  p.xz+=vec2(trait.y*(1.+.33*cos(trait.z*31.))+.18,go.y*.32)*p.y;
  // The last row opens from its base under pressure from the vent.
  float split=smoothstep(.04,.46,t)*smoothstep(.76,1.,k);
  p.xz+=(.13+split*seat.z*.83)*go*y*y;
  return p+c;
}
`

const rock=course+stoneSurface+erosion+`
vec4 paint(Hit h){
  float k=h.seat.x,t=max(0.,uT-delay(k)-h.trait.w),height=h.rest.y+.5;
  float heat=(.36+1.19*exp(-.91*t)+.19*peak((uT-3.68-.59*k)*2.))*(1.-cool(k)),red=heat*(1.15-.61*height);
  vec3 g=vec3(h.rest.xz,h.rest.y*h.trait.x*1.6);
  vec3 n=normalize(cross(dFdx(h.pos),dFdy(h.pos))+1e-8);
  if(h.pos.y<0.)discard;
  vec4 pit=grit(g*3.5+h.trait.z*30.);
  vec3 c=stoneLight(g*.68,h.trait.z,h.pos,n,.52,red,rootAt(k)+vec3(.4,.1,.15)-h.pos,2.1*heat,uDeep,uBody,uGlow);
  float rind=fresnel(n,h.view,3.)*heat*(.32+.67*pit.y);
  float run=abs(h.rest.x-.27*sin(h.trait.z*31.)+(pit.x-.5)*.24);
  float seam=exp(-26.*run)*(1.-smoothstep(.08,.4,height-.7+exp(-t*1.4)));
  // Lava reaches each ledge later than the one above it. The rough skin
  // is fixed to the slab while the thin hot channels move downhill.
  float film=abs(h.rest.z-.4*sin(h.trait.z*39.)+.16*pit.z);
  float flow=exp(-17.*film)+.37*exp(-41.*abs(film-.27));
  float fall=height+.86*t-.96-.15*pit.x;
  float stream=flow*smoothstep(-.07,.05,fall)*(1.-smoothstep(.57,1.26,fall));
  float wet=exp(-4.*height)*(.3+pit.y)+.71*seam;
  c+=mix(uBody,uGlow,sat(stream*1.13))*stream*heat*2.3*uPower;
  c+=mix(uDeep,uBody,.34)*(rind+wet*red*2.)*uPower;
  c+=uGlow*.6*pow(wet,3.)*red*uPower;
  if(uT>3.47){
    float left=parting(h.rest,h.seat,h.trait)-uT;
    if(left<.0)discard;
    float rim=1.-smoothstep(.0,.057,left);
    float ash=1.-smoothstep(.11,.31,left);
    vec3 coal=mix(uBody,uGlow,.061+pit.z*.24);
    c*=1.-ash*.55;
    c+=coal*rim*(.36+1.26*pit.y)*uPower;
  }
  return vec4(c,1.);
}
`

function basalt(work){
  const {group,detail,uniforms,own,roll}=work
  const slabs=[]
  for(let i=0;i<own.count;i++){
    const k=i/(own.count-1),last=i===own.count-1
    const h=last?4.82:(1.34+.91*k)*roll.range(.82,1.19)
    const lean=[.19,.38,.066][own.layout]
    slabs.push([[k,roll.range(0,6.28),0,last?.83:.53],[h,lean,roll.next(),0]])
    for(let j=0;j<(last?12:6);j++){
      const a=j*2.4+roll.range(-.21,.21),r=roll.range(.43,.88)*(last?1.69:1)
      slabs.push([[k,a,r,roll.range(.28,.5)*(last?1.25:1)],
        [h*roll.range(.33,.9),lean+.27*Math.cos(a),roll.next(),roll.range(.005,.135)]])
    }
  }
  const rocks=bodies(group,{name:'Upturned banks',detail,uniforms:{...uniforms,...stoneTones('fire')},
    geometry:new CylinderGeometry(1,1,1,detail.pick(9,7,5),detail.pick(12,7,3)),
    copies:copiesOf(slabs.length,i=>slabs[i]),paint:rock,
    pose:raise+'void pose(inout vec3 p,inout vec3 n){p=raised(p,uT);}'})
  return crumble(work,slabs,rocks.geometry,raise)
}

// Jets pull out at the base of each bank, turn over and rain down behind it.
const jet=course+`
vec3 surface(vec2 uv){
  float k=seat.x,age=uT-delay(k)-seat.w,f=uv.y;
  float s=age-f*.48;
  if(age<0.||age>1.80)return vec3(0.);
  float flight=clamp(s,0.,1.2),drop=4.9*flight*flight;
  vec3 p=rootAt(k);
  p.y+=trait.x*flight-drop;
  vec2 along=polar(seat.y);
  p.xz+=along*(seat.z+(1.+trait.y)*flight*1.38);
  p.xz+=vec2(-along.y,along.x)*(uv.x-.5)*trait.z*(.5+.45*f);
  return p;
}
`
const liquid=course+grit+`
vec4 paint(Hit h){
  float f=h.uv.y,s=uT-delay(h.seat.x)-h.seat.w-f*.48;
  if(s<0.||h.pos.y<.03)discard;
  float x=abs(h.uv.x*2.-1.);
  vec4 q=grit(vec3(h.uv.x*3.,f*4.+uT*1.7,h.trait.w*21.));
  float rag=(q.x-.5)*1.3+(grit(q.yzw*2.6+f*7.).w-.5)*.55;
  float left=.82-x+rag-.55*f-1.6*smoothstep(.65,1.18,s);
  float a=smoothstep(-.08,.12,left)*smoothstep(0.,.12,f)*(1.-smoothstep(.72,1.,f));
  float heat=(.49+.76*sat(left)+.23*q.z)*exp(-.89*s);
  vec3 c=mix(uDeep,uBody,sat(heat*1.62))+.97*uGlow*smoothstep(.58,1.,heat);
  return vec4(c*uPower*1.37,a);
}
`
// Hot grit is drawn in at the source, then races just ahead of the break.
const charge=course+`
vec4 mote(float clock){
  float t=clock*uDuration,start=seat.y*.5,age=t-start;
  if(age<0.||age>uHit+.3)return vec4(0.);
  float k=pow(sat((t-.75-trait.z*.13)/(uHit-.82)),1./.76);
  float curl=seat.x*TAU+uDirection*(t*2.7+.51*seat.z);
  float gather=.63+(.86-1.32*smoothstep(0.,.86,t))*seat.w;
  vec3 p=rootAt(k);
  p.xz+=polar(curl)*gather;
  float way=fract(trait.y+t*(.64+.81*trait.w));
  p.y=.12+way*(.38+.96*trait.x)*(.75+.46*peak((t-.87)*5.));
  float on=smoothstep(.0,.13,age)*(1.-smoothstep(uHit-.37,uHit+.14,t));
  return vec4(p,(.006+.026*seat.w)*on*4.*way*(1.-way));
}
`

const ejecta=course+`
vec4 mote(float clock){
  float k=seat.x<.42?1.:floor(seat.z*uCount)/(uCount-1.);
  float t=clock*uDuration-delay(k)-.68*seat.y*seat.y;
  if(t<0.)return vec4(0.);
  vec3 p=rootAt(k);
  float a=seat.w*TAU,h=crest(k);
  p.xz+=polar(a)*((.41+.36*trait.x)*h+(1.+2.7*trait.z)*rush(t,1.9));
  p.y=trait.y*h*.36+(2.6+3.55*trait.y*sqrt(h))*t-4.905*t*t;
  float r=(.014+.049*pow(trait.w,3.))*(1.-smoothstep(.71,1.68,t));
  return vec4(p,r*smoothstep(.0,.12,p.y));
}
`

const billow=frame+grit+`
float density(vec3 p){
  float age=uT-uHit;
  if(age<0.)return 0.;
  float spread=rush(age,25.)*(.62+.26*rush(age,1.3));
  vec3 q=p;
  q.y+=.74-.65*rush(age,1.3)-.08*age;
  float r=length(q*vec3(1.,1.38,1.));
  vec4 g=grit(q*4.+uPattern+vec3(0.,-age*.8,0.));
  vec4 fine=grit(q*10.+(g.xyz-.5)*2.-vec3(0.,age*1.8,0.));
  float body=spread-r+(g.z-.5)*.53+(fine.z-.5)*.34;
  return smoothstep(.02,.24,body)*(1.-smoothstep(.74,.97,length(p)))*(1.-smoothstep(1.15,3.25,age));
}
vec3 tint(vec3 p,float d,float depth){
  float age=uT-uHit;
  float hot=exp(-1.8*age)*(.76+1.15*d)*(1.-p.y);
  vec3 fire=mix(uDeep,uBody,sat(hot))+.8*uGlow*smoothstep(1.,1.9,hot);
  return vec3(.012,.009,.009)*(.26+1.4*d)+fire*hot*uPower*(1.-.54*depth)*1.62;
}
`

export default function build(stage){
  const work=matter(stage,plan(stage.recipe.seed)),{group,detail,uniforms,roll,hit,own}=work
  mark(group,{name:'Travelling fault',radius:8.6,detail,uniforms,paint:bed})
  const shed=basalt(work)
  spall(work,{drive:[4.1,8.9,1.3]})
  // Draw the same rows first and retain an even sample of the whole seam.
  const lava=Array.from({length:66},(_,i)=>[
    [i<19?1.:(i%own.count)/(own.count-1),roll.range(0,6.283),roll.range(.18,.66),roll.range(0,.66)],
    [roll.range(3.9,i<19?9.19:6.25),roll.next(),roll.range(.37,1.3),roll.next()]])
  const rows=lava.filter((_,i)=>detail.level===0||i%3<detail.pick(3,2,1))
  surface(group,{name:'Sheets of lava',detail,uniforms,columns:detail.pick(6,4,2),rows:detail.pick(28,18,10),
    copies:copiesOf(rows.length,i=>rows[i]),
    transparent:true,flat:true,order:6,shape:jet,paint:liquid})
  scatter(work,'Furnace front',[434,260,116],charge)
  scatter(work,'Basalt spatter',[1750,990,485],ejecta)
  const smoke=volume(group,{name:'Blowback',detail,uniforms,centre:[4.8,2.1,0],radii:[3.7,2.45,3.5],
    density:billow,tint:'',steps:[22,16,10],sunk:true,strength:3.25})
  return t=>{
    const f=Math.min(1,Math.pow(Math.max(0,(t-.82)/(hit-.82)),1/.76))
    const after=Math.max(0,t-hit)
    shed(t)
    smoke.visible=t>=hit&&after<3.25
    const bend=[.96,Math.sin(2*Math.PI*f)*1.42,Math.cos(f*9.425)*1.16][own.layout]
    const z=own.direction*own.path*Math.sin(Math.PI*f)*bend
    lamp(work,-5.8+10.6*f,.52,z,(1-Math.exp(-4*t))*(8+17*f+21*Math.exp(-after*8)*f**7)*Math.exp(-1.15*after),13)
  }
}
