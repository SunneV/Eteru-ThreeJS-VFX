import {SphereGeometry} from 'three'
import {bodies,copiesOf} from '../../core/formKit/parts.js'
import {dice} from '../../core/formKit/recipe.js'
import {lenses,release} from './lens.js'
import {crystal} from '../../shared/meadow/blade/dew.js'
import {centre,teeth,strike,impactTrack,sheet} from './crown.js'

const drops=strike+`
void pose(inout vec3 p,inout vec3 n){
  float t=uT-seat.w;
  vec3 spot;
  float r=seat.z;
  if(seat.x>0.){
    if(t<=-.86||t>=.12){p=vec3(0.);return;}
    spot=placeOnLeaf(seat.x,seat.y);
    float before=max(0.,-t),after=max(0.,t);
    vec3 fall=vec3(-.44*uDirection*uPath,4.59+4.38*before,-.126*uPath)*before;
    spot+=fall;
    if(t<0.)spot.y+=(trait.x-uLeaf.x)*(1.+.274*(5.17*seat.x-2.59));
    float squash=1.-.792*smoothstep(0.,.069,after);
    float stretch=squash+.327*smoothstep(.0,.32,before)+.058*cos(31.*t)*exp(-9.*abs(t));
    spot.y+=r*stretch*.952+.017;
    p.y*=stretch;n.y/=stretch;
    p.xz*=inversesqrt(stretch);
    r*=smoothstep(-.86,-.59,t)*(1.-smoothstep(.035,.12,after));
  }else{
    float age=max(.0,t-seat.y);
    // The first bead at each crest stays on the moving lip until
    // release. Smaller droplets shed behind it in staggered groups.
    bool tip=seat.x < -1.;
    float bud=tip?smoothstep(.014,.059,t):smoothstep(.0,.034,age);
    r*=bud*(1.-smoothstep(.398,.769,age));
    if(r<=0.){p=vec3(0.);return;}
    spot=rim(trait.x,tip?clamp(t,.0,seat.y):seat.y);
    spot+=vec3(trait.y*age*uDirection,trait.z*age-6.72*age*age,trait.w*age);
    float top=supportAt(spot.xz);
    float squash=1.-smoothstep(.0,.089,spot.y-top);
    r*=smoothstep(-.056,.018,spot.y-top);
    spot.y=max(spot.y,top);
    float high=1.+.192*sin(31.*age+trait.x)*exp(-age*3.86)-.396*squash;
    p.y*=high;n.y/=high;
    p.xz*=inversesqrt(high);
  }
  p=spot+p*r;
}
`

export function rain(s,sample){
  const {group,detail,uniforms,recipe,record,hit,power}=s
  const rng=dice(recipe.seed,819),first=record.echoes[0][0]
  const impulse=impactTrack(s,sample)
  uniforms.uImpact={value:impulse}
  const pool=lenses(s,sample)
  const copies=copiesOf(2+teeth*detail.pick(4,2,1),i=>{
    if(i<2){
      const t=i?hit:first,u=i?centre:.427
      return [[u,i?0:.141,(i?.201:.11)*Math.cbrt(power),t],[sample(t,{}).stem,0,0,0]]
    }
    const tip=i-2<teeth
    const stem=(2*Math.PI*((i-2)%teeth)+impulse.z)/teeth
    const a=tip?stem:stem+rng.range(-.133,.133)
    const speed=rng.range(1.43,4.355)*Math.sqrt(impulse.w)
    const angle=a+(tip?0:rng.range(-.248,.248))
    const detach=.073+.018*Math.floor((i-2)/teeth)+rng.range(-.009,.011)
    const vy=.27*impulse.y+impulse.w*rng.range(1.78,4.287)
    const radius=tip?rng.range(.032,.054):rng.range(.013,.041)
    return [[tip?-2:-centre,detach,radius,hit],
      [a,Math.cos(angle)*speed,vy,Math.sin(angle)*speed*.79]]
  })
  const shower=bodies(group,{name:'Rain · two impacts and eleven fans of spray',detail,uniforms,copies,
    geometry:new SphereGeometry(1,detail.pick(25,14,9),detail.pick(17,9,5)),
    pose:drops,paint:crystal,transparent:true,order:5})
  const crown=sheet(s)
  // Leave the materials available for warm-up. Skip whole draws outside
  // conservative bounds for the falling, airborne and supported water.
  return t=>{
    const a=t-first,b=t-hit
    const raining=(a>-.9&&a<.15)||(b>-.9&&b<.95)
    shower.geometry.setDrawRange(0,raining?Infinity:0)
    crown.geometry.setDrawRange(0,b>0&&b<.38?Infinity:0)
    pool.geometry.setDrawRange(0,a>0&&b<release+.6?Infinity:0)
  }
}
