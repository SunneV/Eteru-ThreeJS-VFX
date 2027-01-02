import {Group,Vector2,Vector3} from 'three'
import {createBlast} from '../matter/blast.js'
import {createDetonation} from '../matter/detonation.js'
import {heat} from '../matter/fire.js'
import {gritTile} from '../matter/grit.js'
import {stoneSurface,stoneTones} from '../matter/stone.js'
import {surface} from './parts.js'
import {tornFire} from './tornFire.js'

// Something heavy comes down: the blow itself, a wall of broken rock that is
// thrown up around the place and glows on the inside, and black smoke that
// keeps rising out of the hole. `uniforms` has deep, body, glow, pattern and
// `life`, the part of the take; `prey` is the place, a vector that may move.
// hits, ends: seconds of the take, take: its length, smoke: when the crater
// stops smoking. reach: metres of the blast, wide: how much bigger the crater
// is than one of 5 m, wall: whether rock is broken out in a ring. cloud: where
// the cloud stands, seen from the place, pace: how fast it lives, matter: what
// is different in the blow, hold: how long a beam feeds it, see blast.js. mass: the look of the blow as one
// body of fire and smoke, see detonation.js, true: the effect draws that body itself, swept: when a gust clears it away. thrown:
// how many burning rocks fly out of it.
const n2=x=>x.toFixed(2)
// Leans with the air. seat: angle, distance, when it starts, number.
const stem=take=>`uniform float life;
uniform vec3 prey;
uniform float wide;
vec3 wayOf(float v){
  float T=life*${n2(take)},tall=(5.+4.5*trait.x)*wide*smoothstep(0.,1.5,T-seat.z+.25);
  return prey+vec3(cos(seat.x)*seat.y*wide,.1+tall*v,sin(seat.x)*seat.y*wide)*vec3(1.-.35*v,1.,1.-.35*v)+wander(life*9.-v*1.1+trait.y*9.,seat.w*5.)*(.25+1.5*v)*v+vec3(.8,0.,.2)*v*v;
}
float girthOf(float v){return (.35+1.25*v)*(.7+.6*trait.z)*wide;}
`
const stemPower=(take,ends)=>`uniform float life,pattern;
float powerOf(vec4 seat,vec4 trait,float v){
  float T=life*${n2(take)};
  warm=-.50-.35*v+.55*exp(-9.*v);
  return .62*smoothstep(seat.z,seat.z+.8,T)*(1.-smoothstep(${n2(ends-1.1)},${n2(ends-.15)},T+.4*v));
}
`
// Burning rock flies out of the blow, each on a throw of its own, and draws fire
// and smoke over the sky behind it. seat: angle, how fast.
const arc=(take,at)=>`uniform float life,wide;
uniform vec3 prey;
vec3 wayOf(float v){
  float s=max(0.,life*${n2(take)}-${n2(at)}-.05*trait.y),u=max(0.,s-(.03+(.34+.34*trait.x)*smoothstep(0.,.7,s))*v),steep=.30+1.05*trait.y,slow=(17.+19.*seat.y)*(1.-exp(-1.15*u))/1.15;
  vec3 at=prey+(vec3(cos(seat.x)*cos(steep),sin(steep),sin(seat.x)*cos(steep))*slow+vec3(0.,.4-6.2*u*u,0.))*wide+wander(u*1.6+trait.x*9.,seat.w*5.)*(.25+1.1*v)*v*min(1.,s*1.4);
  return max(at,vec3(-99.,.1,-99.));
}
float girthOf(float v){float s=max(0.,life*${n2(take)}-${n2(at)});return (.24+.95*v)*(.7+.6*trait.z)*smoothstep(-.03,.06,v)*smoothstep(1.1,.7,v)*min(1.5,.6+s)*wide;}
`
const arcPower=(take,at)=>`uniform float life,pattern;
float powerOf(vec4 seat,vec4 trait,float v){
  float s=life*${n2(take)}-${n2(at)}-.05*trait.y,lasts=1.5+1.*trait.x;
  warm=.34-1.25*smoothstep(0.,.42,v)-.30*s;
  return s<=0.||s>lasts?0.:smoothstep(0.,.04,s)*smoothstep(lasts,lasts*.4,s+.35*v)*(1.35-.45*v);
}
`
const wall=(take,hits,ends)=>`
uniform float life,pattern,wide;
uniform vec3 prey;
float ragged(float a,float k){return lattice(vec3(cos(a)*k,sin(a)*k,pattern+k));}
vec3 surface(vec2 u){
  float T=life*${n2(take)},after=T-${n2(hits)};
  if(after<0.)return vec3(0.,-9.,0.);
  float a=u.x*6.2832,v=u.y,up=(1.-exp(-9.*after))*(1.-smoothstep(${n2(ends-.75)},${n2(ends-.05)},T));
  // Slabs that were tipped outwards: each has a height and a lean of its own.
  float slab=ragged(a,3.1),small=ragged(a,9.3),r=mix(1.5,5.4,v)+(slab-.5)*1.1*smoothstep(0.,.3,v),ridge=mix(.34,.46,small);
  float h=v<ridge?pow(v/ridge,1.7):pow(max(0.,1.-(v-ridge)/(1.-ridge)),1.35);
  float rough=lattice(vec3(cos(a)*r*1.7,sin(a)*r*1.7,3.+pattern))+.5*lattice(vec3(cos(a)*r*4.1,sin(a)*r*4.1,7.+pattern))-.75;
  return prey+vec3(cos(a)*r,-.12+up*(h*(.35+1.35*slab*slab+.55*small)+.32*rough*h),sin(a)*r)*wide;
}
`
const wallPaint=(take,hits)=>heat+stoneSurface+`
uniform float life,pattern,wide;
uniform vec3 prey;
vec4 paint(Hit h){
  float after=life*${n2(take)}-${n2(hits)},v=h.uv.y;
  vec3 at=(h.pos-prey)/wide,flat1=normalize(cross(dFdx(h.pos),dFdy(h.pos)));
  vec4 a=grit(at*1.3+pattern),b=grit(at*3.7+a.xyz);
  // Split rock has faces and corners.
  vec3 n=normalize(mix(h.normal,flat1*sign(dot(flat1,h.view)),.6)+.35*(b.xyz-.5));
  if(n.y<-.2)n=-n;
  if(v>.86+.12*a.x-.1*b.y)discard;
  float inside=smoothstep(.5,.1,v),warm=exp(-after*.5);
  vec3 col=stoneLight(at*.74+(a.yzw-.5)*.45,pattern,h.pos,n,.8,(.03+.97*inside)*warm,vec3(0.,.5,0.)-at,3.2*exp(-after*1.1)+.35*warm,deep,body,glow);
  // The floor of the hole is still liquid and gets a skin.
  float skin1=smoothstep(.25,.6,.6*a.y+.4*b.x+.25*(1.-warm)),seam=1.-abs(2.*b.z-1.);
  col+=heated((.25+.75*warm)*(.55+.55*seam*seam-.45*skin1))*smoothstep(.36,.06,v)*1.2;
  return vec4(col,1.);
}
`
export function groundBlow(group,{roll,uniforms,detail,take,hits,ends=take,reach=7.4,wide=1,skin='fire',matter=undefined,smoke=ends,pace=undefined,cloud=[0,0,0],wall:walled=true,hold=0,mass=undefined,swept=Infinity,thrown=0}){
  const root=new Group(),own={...uniforms,uGrit:{value:gritTile()},wide:{value:wide}},{deep,body,glow,pattern,prey}=uniforms
  // One thing of its own inside a form, like an explosion of the library.
  root.name='Layer'
  group.add(root)
  const tones={shade:deep.value.clone().multiplyScalar(.16),body:deep.value,edge:body.value,core:glow.value,accent:body.value}
  const blast=createBlast(root,{tones,compact:detail.level>1,reach,seed:pattern.value,matter:mass?{...matter,dome:false,plume:false}:matter,skin,hold,...(pace?{pace}:{})}),middle=new Vector3()
  const body1=mass&&mass!==true?createDetonation(root,{uniforms:own,detail,seed:pattern.value,look:mass}):null
  tornFire(root,{name:'Smoke of the crater',uniforms:own,detail,way:stem(take),power:stemPower(take,smoke),long:3.6,run:26,torn:1.5,soot:1,order:6,columns:[6,4,2],steps:[26,16,9],
    rows:Array.from({length:detail.pick(9,6,3)},(_,i)=>[[i*2.4,roll.range(.1,1.7),hits+hold+roll.range(.9,1.6),i+1],[roll.next(),roll.next(),roll.next(),0]])})
  if(thrown)tornFire(root,{name:'Burning rock',uniforms:own,detail,way:arc(take,hits+hold),power:arcPower(take,hits+hold),long:5.5,run:24,torn:1.2,soot:1,order:5.2,steps:[34,20,11],
    rows:Array.from({length:detail.pick(thrown,Math.ceil(thrown*.6),Math.ceil(thrown*.3))},(_,i)=>[[i*2.4+roll.range(-.5,.5),roll.next(),0,i+1],[roll.next(),roll.next(),roll.next(),0]])})
  if(walled)surface(root,{name:'Broken rock',columns:detail.pick(120,72,36),rows:detail.pick(12,9,6),closed:true,uniforms:{...own,...stoneTones(skin),uNature:{value:new Vector2(.08,1)}},detail,shape:wall(take,hits,ends),paint:wallPaint(take,hits)})
  // T: second of the take.
  return T=>{
    root.visible=T>=hits
    if(!root.visible)return
    blast(T-hits,middle.set(...cloud as [number,number,number]).add(prey.value))
    // As long as a beam feeds it, it swells and boils, then it goes off.
    const age=T-hits,over=age-hold+4*Math.max(0,T-swept),fed=hold?Math.min(1,Math.max(0,1-over/.3)):0,held=hold?.10+.36*(1-Math.exp(-age*2.6)):0
    if(!hold)body1?.(age,prey.value,{reach:mass.reach??reach})
    else body1?.(over<0?Math.min(age,held):Math.min(hold,held)+over,prey.value,{reach:(mass.reach??reach)*(over<0?.62:.62+.38*(1-Math.exp(-over*9))),fed,boil:age*1.5,flash:Math.exp(-age*15)+(over<0?0:Math.exp(-over*4.2))})
  }
}
