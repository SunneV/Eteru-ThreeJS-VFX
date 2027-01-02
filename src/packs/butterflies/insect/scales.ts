import {copiesOf,motes} from '../../../core/formKit/parts.js'
import {dice} from '../../../core/formKit/recipe.js'
import {frame} from '../habitat.js'
import {erosion} from './shedding.js'

// Angular pull, loft and drift vary with the receiving surface. A glass
// bead drops directly into a puddle, a samara circles and an ember rises.
const air={
  admiral:[1.53,.1,1.31],malachite:[.23,.57,.79],peacock:[.48,.21,.76],oakleaf:[-1.08,.32,1.42],
  luna:[.12,.64,.59],comet:[1.69,.42,.71],owl:[.86,.23,.69],atlas:[.24,.87,1.12],
  morpho:[.45,-.06,.98],glasswing:[.018,-.22,.31],frost:[-.14,.13,.61],swordtail:[.76,.14,.67],
  monarch:[-.61,1.15,1.24],jay:[.16,.02,.43],sunset:[.82,.38,.82],birdwing:[1.39,.69,.97]
}

// The two streams share the same hinge history. A glint shaken loose by
// the downstroke coasts freely. A scale leaving a dissolving wing curves
// towards the matching destination authored by its habitat.
const drift=`
uniform vec3 uAir;
vec4 mote(float q){
  float t=q*uDuration,k=seat.x,side=seat.y;
  bool returns=trait.w>=0.;
  float birth=returns?shedAt(seat.zw,k,side):-trait.w;
  float age=t-birth;
  float arrive=uReturn+.18*(trait.z-.5);
  float span=returns?arrive-birth:.38+.42*trait.z;
  if(age<0.||age>span+.16)return vec4(0.);
  vec3 start=wingAt(seat.zw,k,side,birth);
  vec3 prior=wingAt(seat.zw,k,side,birth-.028);
  vec3 impulse=(start-prior)*6.21;
  float v=clamp(age/max(.23,span),0.,1.);
  float sweep=grow(age,5.1);
  vec3 p=start+sweep*impulse;
  vec3 wind=wander(age*.43+trait.x,trait.z*6.);
  p.xz+=sweep*(wind.xz*.54+.12*breeze+vec2(.31*side,.0))*uAir.z;
  p.y+=age*(1.9*trait.z-1.6*age);
  float size=trait.y;
  if(returns){
    vec3 destination=landing(trait.w);
    float bow=4.*v*(1.-v);
    p=mix(p,destination,smoothstep(.04,1.,v));
    p.xz=spun(uDirection*bow*uAir.x*(.47+.44*trait.x))*p.xz;
    p.y+=bow*(uAir.y+.67*trait.z);
    p.y=max(.034,p.y);
    // Hundreds of scales share each target. Contract their footprints
    // before contact to avoid an opaque, white disc at the destination.
    size*=outAt(span,span+.094,age)*(.76-.61*smoothstep(.62,1.,v));
  }else{
    p.x+=side*age*.59;
    p.y-=.91*age*age;
    size*=outAt(.42,1.,v);
  }
  return vec4(p,max(0.,size*smoothstep(.0,.049,age)*smoothstep(.0,.1,p.y)));
}
`
const glitter=frame+`
vec4 speck(vec2 f,float speed){
  float r=length(f),core=bell(3.21*r);
  float scale=bell((f.x+.16*f.y)*2.)*outAt(.31,.91,r);
  float star=bell(min(abs(f.y),abs(f.x))*18.)*outAt(.06,1.,r);
  vec3 c=mix(uBody,uGlow,.24+.63*vTrait.x);
  return vec4(mix(c,uGlow,core*.74)*(.73+.64*core),scale+.49*core+.28*star);
}
`

export function scales(s,motion,landing){
  const {detail,group,own,recipe,loose,record}=s
  const roll=dice(recipe.seed,671),n=loose(3520,446)
  const thickness=detail.pick(1,1.31,1.85)
  const freeSize=record.form==='glasswing'?.67:1
  const copies=copiesOf(n+loose(1240,188),i=>{
    const free=i>=n,slot=free?-(record.hit+roll.range(-.049,.293)):i%own.count
    const radius=free?roll.range(.86,1):Math.sqrt(roll.next())
    return [[(i%4)>>1,i%2?1:-1,radius,roll.range(.024,.976)],
      [roll.next(),roll.range(.013,.052)*thickness*(free?freeSize:1),roll.next(),slot]]
  })
  const uniforms={...motion.uniforms,uAir:{value:air[record.form]}}
  return motes(group,{name:'Scales carried on the downstroke',detail,uniforms,copies,
    mote:motion.code+erosion(record.form)+landing+drift,speck:glitter,fit:true,stretch:1.86})
}
