import {copiesOf,motes} from '../../../core/formKit/parts.js'
import {dice} from '../../../core/formKit/recipe.js'
import {frame} from '../../../core/choreography/variation.js'
import {STORM} from './score.js'
import {flightCode} from './flight.js'

// Dust of their wings. Every grain leaves one certain butterfly at one moment,
// keeps some of its speed, slows in the air and sinks, turning in the light.
const air=`
vec4 mote(float q){
  float t=q*uDuration,age=t-seat.y,span=seat.z;
  if(age<0.||age>span)return vec4(0.);
  int id=int(seat.x);
  vec3 from=placeAt(seat.y,id).xyz,go=(from-placeAt(seat.y-.034,id).xyz)*29.;
  float u=age/span,slow=(1.-exp(-age*2.6))/2.6;
  vec3 p=from+(trait.xyz-.5)*.22+go*slow*.55+wander(age*.31+trait.x,trait.y*8.)*.42*slow*2.;
  p.xz+=breeze*.08*age;
  p.y-=.34*age*age*(.5+trait.z);
  float turnIt=.35+.65*pow(.5+.5*sin(age*(9.+14.*trait.y)+trait.x*40.),3.);
  return vec4(p,p.y<.03?0.:seat.w*turnIt*smoothstep(0.,.06,age)*(1.-u*u));
}`
const speck=frame+`
vec4 speck(vec2 f,float speed){
  float r=length(f),core=exp(-r*r*16.),halo=exp(-r*r*4.5)*(1.-smoothstep(.7,1.,r));
  vec3 c=mix(vec3(1.,.86,.56),uGlow,vTrait.w);
  return vec4(c*(.55*halo+2.2*core),halo*.8+core);
}`
export function pollen(group,{flight,uniforms,detail,seed}){
  const roll=dice(seed,809),n=detail.copies(detail.pick(3400,1500,420),160)
  const copies=copiesOf(n,()=>{
    // Most of it falls when they throw their wings: at the burst and the stroke.
    const h=roll.next(),t=h<.30?STORM.bursts+roll.range(-.02,.75):h<.62?STORM.beats+roll.range(-.30,.35):h<.72?STORM.again+roll.range(-.2,.25):roll.range(STORM.bursts,STORM.gone-.8)
    // The last one goes out in dust of its own.
    if(roll.chance(.10))return [[0,STORM.melts+roll.range(-.05,.42),roll.range(.35,.62),roll.range(.012,.034)*detail.pick(1,1.25,1.7)],[roll.range(-.8,1.8),roll.range(-.8,1.8),roll.next(),roll.next()]]
    return [[roll.int(0,flight.count-1),t,roll.range(.7,1.9),roll.range(.012,.036)*detail.pick(1,1.25,1.7)],[roll.next(),roll.next(),roll.next(),roll.next()]]
  })
  return motes(group,{name:'Dust of the wings',detail,copies,uniforms:{...uniforms,uTrack:{value:flight.maps.track},uTurns:{value:flight.maps.turns},uWho:{value:flight.maps.who}},
    mote:frame+flightCode(flight)+air,speck,fit:true,stretch:1.4})
}
