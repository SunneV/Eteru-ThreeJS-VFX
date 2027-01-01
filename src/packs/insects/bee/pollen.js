import {Vector3,NormalBlending} from 'three'
import {copiesOf,motes} from '../../../core/formKit/parts.js'
import {dice} from '../../../core/formKit/recipe.js'
import {frame} from '../../../core/choreography/variation.js'
import {disc,land,lift} from './score.js'

const drift=frame+`
vec4 mote(float q){
  float t=q*uDuration,age=t-seat.w;
  float lifeSpan=min(trait.w,uDuration-seat.w-.061);
  if(age<0.||age>=lifeSpan)return vec4(0.);
  float a=age/lifeSpan,rnd=cellular(seat.xyz*54.);
  float drag=mix(1.47,3.8,rnd);
  float flight=(1.-exp(-drag*age))/drag;
  vec3 p=seat.xyz+trait.xyz*flight;
  p.y-=(age-flight)*(1.26-.96*rnd);
  p.xz+=breeze*.12*(age-flight);
  p+=wander(.27*age,rnd*11.)*(age-flight)*.57;
  float glint=.5+.5*cos(rnd*31.+age*(13.+9.*rnd));
  float radius=(.014+.021*rnd*rnd+.017*glint*glint)*smoothstep(0.,.07,age);
  radius*=1.-smoothstep(.42,1.,a);
  return vec4(p,p.y>.028?radius:0.);
}
`
const gold=frame+`
vec4 speck(vec2 f,float speed){
  float r=length(f),id=cellular(vSeat.xyz*54.);
  float core=1.-smoothstep(.16,.47,r);
  float halo=exp(-4.2*r*r)*(1.-smoothstep(.69,1.,r));
  vec3 c=mix(uBody,uGlow,.32+.65*id);
  float glint=pow(.5+.5*sin(uT*14.+id*31.),6.);
  return vec4(c*(.83+.73*core+.75*glint),.48*halo+.47*core);
}
`

// Bake ejection in world space. An airborne grain inherits velocity exactly
// once, then coasts through drag and wind even when the carrier turns back.
export function pollen(s,actor){
  const {group,detail,uniforms,recipe,own,power}=s
  const rng=dice(recipe.seed,359),p=new Vector3(),prior=new Vector3(),speed=new Vector3()
  const n=Math.min(1800,detail.copies(detail.pick(1100,622,292),115))
  const copies=copiesOf(n,()=>{
    const pick=rng.next(),a=rng.next()*Math.PI*2,c=Math.cos(a),d=Math.sin(a)
    let t,life
    if(pick<.41){
      const sign=rng.sign()
      t=rng.range(lift+.04,10.5)
      actor.pose(t-.021)
      actor.basket(sign,prior)
      actor.pose(t)
      actor.basket(sign,p)
      speed.subVectors(p,prior).multiplyScalar(.48/.021)
      p.x+=.127*c;p.z+=.116*d
      speed.x+=c*rng.range(.24,1.3)
      speed.y+=rng.range(-.39,.51)
      speed.z+=d*rng.range(.23,1.28)
      life=rng.range(.48,1.45)
    }else{
      const kick=pick<.74,final=pick>.927
      t=kick?lift+rng.range(.026,.301):final?rng.range(10.23,11.05):land+rng.range(0,3.14)
      const r=final?rng.range(.65,1.91):rng.range(.16,.964)
      const f=actor.pose(t),e=kick?power:final?.81:.34
      const impulse=rng.range(1.57,5.25)*e
      p.set(c*r,disc+f.stem-.112*r*r,d*r)
      speed.set(impulse*(c-d*.43*own.direction),rng.range(1.28,5.62)*e,impulse*(d+c*.43*own.direction))
      life=rng.range(.82,1.82)
    }
    return [[p.x,p.y,p.z,t],[speed.x,speed.y,speed.z,life]]
  })
  return motes(group,{name:'Loose pollen in the downwash',copies,detail,uniforms,
    mote:drift,speck:gold,fit:true,stretch:.43,blending:NormalBlending})
}
