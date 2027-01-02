import {Vector4} from 'three'
import {copiesOf,surface} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {smooth} from '../motion.js'
import {support,supportFrame} from './support.js'
import {dice} from '../../../core/formKit/recipe.js'
import {greenery} from './leaves.js'
import {pistils} from './disc.js'
import {petal} from './pigment.js'
import {falling,freePetal} from './release.js'

const shape=frame+support+freePetal+`
vec3 surface(vec2 q){
  float v=q.y,w=2.*q.x-1.,tier=seat.y;
  bool loose=trait.w>1.;
  int k=int(max(0.,trait.w-2.));
  float tip=sin((w+.08*seat.w)*14.6+seat.z)*.5+.5;
  float size=v*(1.-.155*w*w-.128*tip*tip);
  float span=(tier<.5?1.87:1.393)*seat.z;
  float at=seat.x+seat.w*.048+.103*v*v*sin(seat.x*4.+uPattern);
  vec2 dir=unitAt(at);
  float wake=bell((uT-uHit-.26-.14*v)*4.)*uPower;
  float open=smoothstep(.13+.124*tier+.046*seat.z,.87+.08*v,uBloom.y);
  float tilt=mix(1.34,.012+.102*seat.w+.052*tier,open);
  float delay=dot(dir,uSlope.zw);
  float flex=.27*uBloom.z+.68*uBloom.w+delay*(.72+.16*seat.w);
  float gust=bell((uT-uHit-.081-.24*size-.071*dir.x*uDirection)*7.1);
  float torque=.149*uPower*gust*dir.y*uDirection+.18*delay;
  float press=dot(dir,breeze)*.019-.16*wake;
  float flutter=.052*sin(4.35*uT+seat.x*3.-4.*size+uPattern);
  flutter+=.034*sin(10.47*uT-3.1*size+at)*size+torque*.64;
  flutter+=.016*sin(14.1*uT-6.7*size+3.1*w+seat.x)*size*size;
  // A petal peels from the outside whorl first. Its free edge twists
  // before the base releases, then air drag slows the fall.
  float release=loose?uPeelDrift[k].x:uDuration-1.653+.381*trait.z+.194*tier;
  float elapsed=max(0.,uT-release);
  float peel=smoothstep(release-.244,release+.216,uT);
  float slip=(1.-exp(-1.85*elapsed))*.541;
  float tumble=peel*(.157+.447*elapsed)*sin(at+4.41*elapsed+3.16*trait.y);
  if(loose){
    flex=mix(flex,.68*uPeelDrift[k].w,outAt(-.018,.0,release-uT));
    tumble=peel*.264*sin(seat.x+5.16*trait.y);
  }
  float bend=tilt+.199*peel*size+tumble*size*.822+size*(.16*(1.-size)+flutter+press-.11+.16*seat.w);
  float width=(.153+.335*sin(2.14*size))*(1.-.11*tier)*(13.5/uCount);
  float fold=w*w*.122+.035*cos(13.71*w+size*2.)*size-.053*abs(w);
  fold+=w*width*(.713*tumble+1.12*torque*size);
  float r=.437+.485*(1.-open)+span*size*cos(bend);
  float y=span*size*sin(bend)+fold+flex*size*size-.35+.055*tier;
  y+=.068*w*sin(at*7.+size)*size+.05*sin(6.*size+seat.w);
  y-=.057*(1.-smoothstep(.81,1.21,r))*open;
  vec2 xz=dir*r+vec2(-dir.y,dir.x)*w*width;
  vec2 tangent=vec2(-dir.y,dir.x);
  if(loose&&elapsed>0.)return tumblePetal(xz,y,span,elapsed,k,size);
  xz+=dir*slip*(1.133+.352*seat.w);
  xz+=tangent*slip*(1.083*seat.w+.647*sin(at*7.+elapsed*4.65));
  xz.x+=slip*uDirection*(.54+.441*trait.w);
  y+=slip*(1.641+.712*seat.w)-2.793*(elapsed-slip);
  y+=peel*.137*sin(6.6*elapsed+.524*at);
  return onDisc(xz,y);
}
`

const baseCornflower={name:'Cornflower · two whorls of fluted petals',shape,paint:petal}
const cornflower:typeof baseCornflower & {droop?:boolean}=baseCornflower

export function flower(s,follow,height,lift=-.38,rays=cornflower){
  const {group,uniforms,detail,own,recipe,duration}=s
  const balance=supportFrame(s),roll=dice(recipe.seed,8171)
  const bloom=new Vector4(),near={},far={}
  uniforms.uBloom={value:bloom}
  const peel=falling(s,follow,height,lift)
  greenery(s,rays.droop)
  pistils(s)
  surface(group,{name:rays.name,uniforms,detail,shape:rays.shape,paint:rays.paint,
    columns:detail.pick(27,18,11),rows:detail.pick(24,16,10),
    copies:copiesOf(own.count*2,i=>[[(i%own.count+(i>=own.count?.367+.102*own.layout:0))*2*Math.PI/own.count+own.pattern,
      i>=own.count?1:0,roll.range(.91,1.116),roll.range(-1,1)],[roll.next(),roll.next(),roll.next(),peel(i,roll.next())]])})
  return function update(t,f){
    const open=smooth(.03,.93,t)
    const rise=height*smooth(.018,.83,t)
    // The lip of the corolla keeps moving after the stem has stopped.
    bloom.set(rise+f.stem,open,follow(t-.047,near).stem-f.stem,follow(t-.103,far).stem-f.stem)
    uniforms.uLean.value=f.lean??0
    balance(f,far,height)
    return t>.018&&t<duration-.028
  }
}
