import {SphereGeometry} from 'three'
import {bodies,copiesOf} from '../../../core/formKit/parts.js'
import {dice} from '../../../core/formKit/recipe.js'
import {frame} from '../../../core/choreography/variation.js'
import {smooth,clamp} from '../motion.js'
import {blade} from './leaf.js'

const pose=blade+`
void pose(inout vec3 p,inout vec3 n){
  float u=seat.x,v=seat.y,age=max(0.,uT-seat.w);
  vec3 at=leafPoint(u,v,min(uT,seat.w));
  float away=1.-exp(-1.32*age);
  if(age>0.){
    float x=5.17*u-2.59;
    float wing=.718*smoothstep(.83,2.46,x);
    at.y+=(trait.x-uLeaf.x)*(1.+.274*x)+(trait.y-uLeaf.y)*wing;
    at.y+=age*(trait.z-5.8*age);
    at.x+=uDirection*away*trait.w;
    float spray=1.-step(.034,seat.z);
    at.z+=sign(v)*away*((1.71+seat.z)*.81+spray*(.38+.45*sin(219.*seat.z)));
    at.x+=uDirection*spray*away*.71*cos(197.*seat.z+trait.z);
  }
  float alive=1.-smoothstep(.41,.669,age);
  float pinch=exp(-age*7.)*sin(age*31.);
  float split=seat.z<.034?smoothstep(0.,.042,age):1.;
  float radius=seat.z*alive*uLeaf.z*split;
  float high=.795+.352*smoothstep(.0,.11,age)+.17*pinch;
  p.y*=high;n.y/=high;
  p.xz*=1.08-.11*pinch;
  p=at+(p+vec3(0.,.627,0.))*radius;
}
`
export const water=frame+`
vec4 water(Hit h){
  vec3 n=h.normal,v=h.view,r=reflect(-v,n);
  float rim=fresnel(n,v,1.66);
  float flare=pow(max(0.,dot(r,normalize(vec3(-.26,.58,.77)))),29.);
  float caustic=pow(max(0.,dot(n,normalize(vec3(.48,-.41,.7)))),28.);
  vec3 lower=vec3(.014,.081,.036),sky=vec3(.13,.279,.514);
  vec3 c=mix(lower,sky,smoothstep(.08,.84,r.y)*.86);
  float angle=max(0.,dot(n,v));
  float lip=ink(abs(angle-.477),.087);
  float reflection=pow(max(0.,dot(r,normalize(vec3(.453,.387,.687)))),141.);
  vec3 ray=refract(-v,n,.752);
  float beam=pow(.5+.5*cos(24.*ray.z+16.*ray.x+3.*ray.y),12.)*smoothstep(.0,.51,r.y);
  float trapped=pow(max(0.,dot(n,normalize(vec3(-.25,-.714,.6)))),49.);
  c+=vec3(.17,.395,.551)*rim+vec3(.715,.897,.346)*caustic;
  c+=vec3(.246,.452,.276)*lip+.741*trapped+vec3(.41,.65,.52)*beam;
  c+=vec3(.983,1.,1.)*(1.67*gloss(n,v,157.)+.37*flare+1.93*reflection);
  float opacity=.28+.64*rim+.53*trapped+.73*caustic+.36*lip+.35*beam;
  if(h.seat.z<.034)c+=vec3(.31,.43,.48)*(.62+rim);
  return vec4(c,min(.98,opacity+reflection+gloss(n,v,59.)+.45*flare));
}
`

export const crystal=water+`vec4 paint(Hit h){return water(h);}`

// Project neighbouring beads apart along each edge once, before
// sampling the launch velocities. The large bead owns the positive tip.
export function beadSeats(seed,count,at){
  const rng=dice(seed,817)
  const seats=Array.from({length:count},(_,i)=>({
    u:i?rng.range(.074,.92):.89,
    v:i?(i%2?1:-1)*rng.range(.726,.961):.344,
    radius:i?rng.range(.034,.102):.191,
    leave:at+rng.range(.0,.068),
    sideways:i?rng.range(-.46,.69):1.13
  }))
  const gap=(a,b)=>1.13*(a.radius+b.radius)/5.17
  for(const sign of [-1,1]){
    const edge=seats.slice(1).filter(d=>d.v*sign>0).sort((a,b)=>a.u-b.u)
    for(let i=1;i<edge.length;i++){
      const left=edge[i-1],right=edge[i]
      right.u=Math.max(right.u,left.u+gap(left,right))
    }
    let next=sign>0?seats[0]:null
    for(let i=edge.length-1;i>=0;i--){
      const dot=edge[i]
      dot.u=Math.min(dot.u,next?next.u-gap(dot,next):.932)
      next=dot
    }
  }
  return seats
}

// Launch from the same material point with the local velocity of the
// recoiling blade. After release the support point no longer pulls the drop.
export function beads({group,detail,own,uniforms,recipe,hit},sample,delay=.09){
  const seats=beadSeats(recipe.seed,own.count,hit+delay)
  const copies=copiesOf(own.count,i=>{
    const {u,v,radius,leave,sideways}=seats[i]
    const x=5.17*u-2.59,wing=.718*smooth(.83,2.46,x)
    const a=sample(leave,{}),b=sample(leave+.004,{})
    const speed=((b.stem-a.stem)*(1+.274*x)+(b.curl-a.curl)*wing)/.004
    return [[u,v,radius,leave],[a.stem,a.curl,clamp(.89*speed+.82,1.18,4.35),sideways]]
  })
  const geometry=new SphereGeometry(1,detail.pick(24,16,8),detail.pick(18,10,6))
  bodies(group,{name:'Dew · beads released by the returning blade',detail,uniforms,geometry,copies,pose,paint:crystal,
    transparent:true,order:3})
  const rng=dice(recipe.seed,823)
  const spray=copiesOf(detail.pick(81,43,13),i=>{
    const j=4*(i%own.count)
    const [u,v,,leave]=copies.seat[0].subarray(j,j+4)
    const [bend,curl,speed,drift]=copies.trait[0].subarray(j,j+4)
    const fine=rng.range(.009,.032)
    return [[u,v,fine,leave],[bend,curl,speed*rng.range(.84,1.42),drift+rng.range(-.36,.41)]]
  })
  bodies(group,{name:'Dew · spray following the larger drops',uniforms,detail,pose,paint:crystal,copies:spray,
    geometry:new SphereGeometry(1,detail.pick(9,7,5),detail.pick(7,5,4)),transparent:true,order:4})
}
