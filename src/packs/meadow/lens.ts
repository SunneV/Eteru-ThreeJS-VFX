import {SphereGeometry,Vector4} from 'three'
import {bodies,copiesOf} from '../../core/formKit/parts.js'
import {bed} from '../../shared/meadow/level.js'
import {blade} from '../../shared/meadow/blade/leaf.js'
import {crystal} from '../../shared/meadow/blade/dew.js'
import {dew} from './list.js'

export const release=2.664
const first=dew.echoes[0][0]
const beadPath=`
vec2 threadAt(float roll){
  return vec2(.427+.178*roll,.141*(1.-roll)+.021*sin(roll*9.41));
}
vec2 firstAt(float t){
  return threadAt(smoothstep(.094,${dew.hit-first-.025},t));
}
vec2 beadAt(float t){
  float roll=smoothstep(.327,${release},t);
  float v=.089*sin(6.66*t+.24)*sin(roll*3.141593);
  return vec2(.605+.382*roll,v);
}
`
// A wet trail follows the first impact into the larger lens. Both the
// moving focus and its shadow use the same path as the body of water.
export const contactLight=beadPath+`
vec3 lightThroughWater(vec3 c,vec2 uv){
  float t=uT-uHit,early=uT-${first};
  bool first=t<-.068;
  float age=first?early:t;
  float fall=1.-smoothstep(.0,.37,max(.0,-age));
  float fade=smoothstep(${release}-.071,${release}+.09,t);
  if(fall<=0.||fade>=1.)return c;
  vec2 centre=first?firstAt(early):beadAt(t);
  float roll=clamp((uv.x-.427)/.178,0.,1.);
  vec2 line=(uv-threadAt(roll))*vec2(5.17,1.31);
  float wet=exp(-dot(line,line)*441.)*smoothstep(.0,.175,early-1.72*roll);
  wet*=1.-smoothstep(-.64,.61,t);
  c=mix(c,c*vec3(.69,.86,.97)+vec3(.083,.121,.089),.48*wet);
  vec2 d=(uv-centre)*vec2(5.17,2.9-2.44*centre.x);
  float scale=(first?.096:.177)*pow(max(.01,uPower),.3333);
  float spread=1.+.694*bell((age-.091)*11.)+.57*(1.-fall);
  d/=scale*spread;
  float focus=bell(length(d-vec2(.35*uDirection,-.064))*2.35);
  float rim=bell((length(d)-.91)*4.88);
  float shade=exp(-dot(d,d)*.78);
  vec3 transmitted=c*(1.-.591*shade)+vec3(.244,.469,.134)*(focus+.232*rim);
  return mix(c,transmitted,fall*(1.-fade));
}
`

// A smaller drop settles on the midrib before the main drop hits. The
// larger bead stretches past the tip and pinches into two satellites.
const runner=blade+beadPath+`
uniform vec4 uRelease;
void pose(inout vec3 p,inout vec3 n){
  float t=uT-uHit,early=uT-${first},age=max(0.,t-${release});
  bool first=seat.x<0.;
  float pool=first?smoothstep(.044,.109,early)*(1.-smoothstep(-.028,.084,t)):smoothstep(.056,.179,t);
  if(seat.x>1.)pool*=smoothstep(.021,.071,age);
  if(pool<=0.||age>=.577){p=vec3(0.);return;}
  float r=seat.z*pool*pow(uPower,.33333)*(1.-smoothstep(.327,.577,age));
  vec2 uvAt=first?firstAt(early):beadAt(t);
  vec3 spot=placeOnLeaf(uvAt.x,uvAt.y);
  float slide=smoothstep(${release}-.344,${release},t);
  float neck=slide*(1.-smoothstep(.0,.126,age));
  if(age>0.){
    spot=uRelease.xyz+vec3(uDirection*seat.y,uRelease.w+seat.w-5.31*age,trait.x)*age;
    spot.y+=.012*dot(breeze,vec2(.75,.25))*uRelease.x*uRelease.x;
  }
  float clock=max(.0,first?early:t);
  float flatten=.686+.173*sin(24.*clock)*exp(-1.27*clock)+.412*smoothstep(.0,.144,age);
  vec3 scale=vec3(inversesqrt(flatten),flatten,inversesqrt(flatten));
  p*=scale;n=normalize(n/scale);
  if(!first){
    float tail=1.-smoothstep(-.933,.23,p.x*uDirection);
    // Keep the centre's forward offset while the trailing filament
    // shortens. Only the shape recovers after pinching free.
    float pinch=1.-.693*tail*neck;
    p.yz*=pinch;
    n.yz/=pinch;
    p.x+=uDirection*(1.067*slide+neck*(.074-.493*tail));
    p.y+=slide*(.091-.861*flatten)+neck*(.534*tail-.14);
  }
  p=spot+(p+vec3(0.,flatten*.861,0.))*r+vec3(0.,.019,0.);
}
`

// Use the last supported velocity, before the free end recoils.
export function departure(sample,direction){
  const x=5.17*.987-2.59,time=dew.hit+release
  const stalk=t=>{
    const f=sample(t,{})
    return bed-.074*x+.019*x*x+f.stem*(1+.274*x)+.718*f.curl
  }
  const y=stalk(time),speed=(y-stalk(time-.004))/.004
  return new Vector4(x*direction,y,0,speed)
}

export function lenses({group,detail,own,uniforms},sample){
  uniforms.uRelease={value:departure(sample,own.direction)}
  const drops=[[-1,0,.098,0],[1,.976,.151,0],[2,.54,.047,.19],[3,1.34,.033,-.47]]
  return bodies(group,{name:'Rain · lenses merging on the rib and separating at the tip',detail,uniforms,
    geometry:new SphereGeometry(1,detail.pick(35,21,12),detail.pick(23,14,9)),
    copies:copiesOf(drops.length,i=>[drops[i],[[0,.065,.37,-.43][i],0,0,0]]),
    pose:runner,paint:crystal,transparent:true,order:4})
}
