import {SphereGeometry} from 'three'
import {bodies,copiesOf} from '../../../core/formKit/parts.js'
import {dice} from '../../../core/formKit/recipe.js'
import {frame} from '../../../core/choreography/variation.js'
import {beadSeats,release} from './release.js'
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
  float held=1.-smoothstep(.0,.095,age);
  float flatten=smoothstep(-.156,-.091,uT-seat.w)*(1.-smoothstep(-.091,-.04,uT-seat.w));
  float pull=smoothstep(-.078,.012,uT-seat.w)*held;
  float wobble=sin(uT*(22.-36.*seat.z)+11.*u+uPattern);
  float pinch=.14*exp(-age*6.)*sin(age*36.)+.25*pull-.126*flatten;
  pinch+=held*(.024+.23*abs(uLeaf.x))*wobble;
  at.x+=uDirection*seat.z*held*(.53*uLeaf.x+.048*wobble);
  float split=seat.z<.034?smoothstep(0.,.042,age):1.;
  float radius=seat.z*alive*uLeaf.z*split;
  // A low ejection may land again before the serrated edge. Follow its
  // slope across the blade, then curve the constraint away past the rim.
  if(age>0.&&alive>0.){
    float top=supportAt(at.xz);
    float wet=smoothstep(.0,.048,top-at.y);
    pinch-=.224*wet;
    at.y=max(at.y,top);
  }
  float high=.82+.18*smoothstep(.0,.134,age)+pinch;
  vec3 axes=vec3(inversesqrt(high),high,inversesqrt(high));
  p*=axes;n=normalize(n/axes);
  p.y+=mix(.69*high,.82,smoothstep(.0,.09,age));
  p=at+p*radius;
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

export function beads({group,detail,own,uniforms,recipe,hit},sample){
  const seats=release(beadSeats(recipe.seed,own.count),sample,hit)
  const copies=copiesOf(own.count,i=>{
    const {u,v,radius,leave,stem,curl,speed,sideways}=seats[i]
    return [[u,v,radius,leave],[stem,curl,speed,sideways]]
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
