import {copiesOf,surface} from './parts.js'
import {flightHead} from './flightFire.js'

// What a flying body leaves behind when it does not burn. Uniforms as for
// `flightHead`: those of flightOf, `clock` and `wild`.

// Ribbons that lie on the way just flown, wind round it and drift apart. At
// the hit they run into the wound. `paint` gets uv.x across, uv.y backwards.
// seat: angle, distance, length in clock time, id. trait: width, turns per
// flight, drift, delay.
const ribbon=flightHead+`
float wakeAt(float v){return min(flight.x,clock-.09*(1.-smoothstep(.08,.24,clock))-trait.w-seat.z*v);}
vec3 surface(vec2 u){
  float v=u.y,id=seat.w,at=wakeAt(v),age=max(0.,clock-.09-at);
  mat3 frame=flightFrame(at);
  float a=seat.x+trait.y*at*6.2832/flight.x,r=seat.y*smoothstep(0.,.2,v)+trait.z*age*3.;
  vec3 ring=vec3(cos(a),0.,sin(a));
  float wide=trait.x*pow(max(0.,sin(3.1416*min(1.,.1+.9*v))),.7);
  vec3 p=ring*r+vec3(-ring.z,0.,ring.x)*(u.x-.5)*wide;
  return flightAt(at)+frame*p+wander(at*3.+id,id*7.)*wild*age*1.4;
}
`
export function flightRibbons(group,{name='Wake',roll,count,distance=.12,long=.14,wide=.2,turns=1,drift=.4,paint,rows=[40,24,12],...rest}:
  Pick<Parameters<typeof surface>[1],'detail'|'uniforms'|'blending'> & {
    name?:string,roll:{range:(a:number,b:number)=>number,next:()=>number},count:number,distance?:number,long?:number,
    wide?:number,turns?:number,drift?:number,paint:string,rows?:[number,number,number]
  }){
  const {detail}=rest
  return surface(group,{transparent:true,order:4,...rest,name,columns:detail.pick(6,4,2),rows:detail.pick(...rows),shape:ribbon,paint,
    copies:copiesOf(count,i=>[[i/count*6.283+roll.range(-.3,.3),distance*roll.range(.7,1.3),long*roll.range(.6,1.3),roll.next()],
      [wide*roll.range(.6,1.4),turns,drift*roll.range(.4,1.6),roll.range(0,.02)]])})
}

// Loose pieces after the hit, in metres and seconds: thrown with `way` from
// `from`, they fall, hop once and lie. `landing` is the time they touch down.
export const strewn=`
float landing(float high,float up,float size){return (up+sqrt(up*up+19.6*max(.01,high-size)))/9.8;}
vec3 strewnAt(vec3 from,vec3 way,float t,float size){
  float land=landing(from.y,way.y,size),run=min(t,land)+.3*(1.-exp(-3.*max(0.,t-land)));
  float y=from.y+way.y*t-4.9*t*t;
  if(t>land){float s=t-land,up=.26*(9.8*land-way.y);y=size+max(0.,up*s-4.9*s*s);}
  return vec3(from.x+way.x*run,y,from.z+way.z*run);
}
`
