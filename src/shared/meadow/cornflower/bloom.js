import {Vector4} from 'three'
import {copiesOf,surface} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {smooth} from '../motion.js'
import {greenery} from './leaves.js'
import {pistils} from './disc.js'
import {petal} from './pigment.js'

const shape=frame+`
uniform vec4 uBloom;
vec3 surface(vec2 q){
  float v=q.y,w=2.*q.x-1.,tier=seat.y;
  float tip=sin((w+.08*seat.w)*14.6+seat.z)*.5+.5;
  float size=v*(1.-.155*w*w-.128*tip*tip);
  float span=(tier<.5?1.87:1.393)*seat.z;
  float at=seat.x+seat.w*.048+.103*v*v*sin(seat.x*4.+uPattern);
  vec2 dir=unitAt(at);
  float wake=bell((uT-uHit-.26-.14*v)*4.)*uPower;
  float open=smoothstep(.13+.124*tier+.046*seat.z,.87+.08*v,uBloom.y);
  float tilt=mix(1.34,.012+.102*seat.w+.052*tier,open);
  float flex=.27*uBloom.z+.68*uBloom.w;
  float press=dot(dir,breeze)*.019-.16*wake;
  float flutter=.047*sin(4.35*uT+seat.x*3.+4.*size+uPattern);
  // A petal peels from the outside whorl first. Its free edge twists
  // before the base releases, then air drag slows the fall.
  float release=uDuration-1.673+.348*trait.z+.159*tier;
  float elapsed=max(0.,uT-release);
  float peel=smoothstep(release-.244,release+.216,uT);
  float slip=(1.-exp(-1.85*elapsed))*.541;
  float tumble=peel*(.157+.687*elapsed)*sin(at+4.41*elapsed+3.16*trait.y);
  float bend=tilt+.199*peel*size+tumble*size*.822+size*(.16*(1.-size)+flutter+press-.11+.16*seat.w);
  float width=(.153+.335*sin(2.14*size))*(1.-.11*tier)*(13.5/uCount);
  float fold=w*w*.122+.035*cos(13.71*w+size*2.)*size-.053*abs(w);
  fold+=w*width*.713*tumble;
  float r=.437+.485*(1.-open)+span*size*cos(bend);
  float y=span*size*sin(bend)+fold+flex*size*size-.35+.055*tier;
  y+=.068*w*sin(at*7.+size)*size+.05*sin(6.*size+seat.w);
  y-=.057*(1.-smoothstep(.81,1.21,r))*open;
  vec2 xz=dir*r+vec2(-dir.y,dir.x)*w*width;
  vec2 tangent=vec2(-dir.y,dir.x);
  xz+=dir*slip*(1.133+.352*seat.w);
  xz+=tangent*slip*(1.083*seat.w+.647*sin(at*7.+elapsed*4.65));
  xz.x+=slip*uDirection*(.54+.441*trait.w);
  y+=slip*(1.641+.712*seat.w)-2.793*(elapsed-slip);
  y+=peel*.137*sin(6.6*elapsed+.524*at);
  return vec3(xz.x*uBloom.y,uBloom.x+y*uBloom.y,xz.y*uBloom.y);
}
`

export function flower(s,follow,height){
  const {group,uniforms,detail,own,roll,duration}=s
  const bloom=new Vector4(),near={},far={}
  uniforms.uBloom={value:bloom}
  greenery(s)
  pistils(s)
  surface(group,{name:'Cornflower · two whorls of fluted petals',uniforms,detail,shape,paint:petal,
    columns:detail.pick(27,18,11),rows:detail.pick(24,16,10),
    copies:copiesOf(own.count*2,i=>[[(i%own.count+(i>=own.count?.367+.102*own.layout:0))*2*Math.PI/own.count+own.pattern,
      i>=own.count?1:0,roll.range(.91,1.116),roll.range(-1,1)],[roll.next(),roll.next(),roll.next(),roll.next()]])})
  return function update(t,f){
    const open=smooth(.03,.93,t)
    const rise=height*smooth(.018,.83,t)
    // The lip of the corolla keeps moving after the stem has stopped.
    bloom.set(rise+f.stem,open,follow(t-.047,near).stem-f.stem,follow(t-.103,far).stem-f.stem)
    return t>.018&&t<duration-.028
  }
}
