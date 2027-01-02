import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {instancedFromOwned} from '../../core/geometry/index.js'
import {beltLayout} from './beltLayout.js'
import {beltSpeed} from './beltLane.js'

export {avoidBelt} from './beltLayout.js'

const vertex=`
  attribute vec4 rock;
  attribute vec3 drift;
  uniform float seconds,shift;
  varying vec3 surface,facet,eye;
  varying float pigment;
  void main(){
    vec3 hub=rock.xyz-vec3(0.,0.,shift);
    vec3 p=position;
    float angle=6.283185*drift.y+(.19+.28*drift.z)*seconds;
    float nick=hash(p.xy*8.15+p.z*6.72+drift.x*113.);
    p*=vec3(.75+.23*drift.z,.63+.23*drift.x,.99)*(.72+.28*nick);
    facet=p;
    p.xy=rotateBy(p.xy,angle);
    p.xz=rotateBy(p.xz,drift.x*8.+.72*angle);
    pigment=drift.z;
    vec3 world=hub+p*rock.w;
    surface=world;
    vec4 camera=modelViewMatrix*vec4(world,1.);
    eye=cameraPosition-world;
    gl_Position=projectionMatrix*camera;
  }
`
const fragment=`
  varying vec3 surface,facet,eye;
  varying float pigment;
  void main(){
    vec3 viewDir=normalize(eye);
    vec3 n=normalize(cross(dFdx(surface),dFdy(surface)));
    vec2 p=facet.xy*6.4+facet.z*vec2(-4.3,1.9)+43.*pigment;
    vec2 q=facet.yz*9.1+facet.x*vec2(-3.7,-2.4);
    float plates=noise2(p)+.41*noise2(q*1.7);
    float ridge=plates+.22*noise2(p*9.1+q);
    float seam=1.-smoothstep(.0,.065,abs(plates-.72));
    float lit=max(0.,dot(n,normalize(vec3(-.69,.67,.23))));
    float rim=max(0.,dot(n,normalize(vec3(.64,.09,-.76))));
    float edge=pow(1.-clamp(dot(viewDir,n),0.,1.),3.);
    vec3 rock=mix(vec3(.021,.034,.059),vec3(.095,.062,.047),pigment);
    vec3 color=rock*(.24+ridge)*(.14+1.84*lit);
    color*=1.-.49*seam;
    color+=vec3(.27,.37,.57)*rim*(.28+edge)*(.17+.37*ridge);
    color+=vec3(.42,.28,.14)*smoothstep(1.05,1.24,ridge)*lit*.65;
    float haze=smoothstep(19.,79.,length(eye));
    gl_FragColor=vec4(mix(color,vec3(.005,.012,.027),.73*haze),1.);
  }
`

// A single instanced, faceted mesh. The visual envelope never exceeds the
// clearance radius used by the pilots and by the shot planner.
export function asteroidBelt(group,plan,_actors?:unknown[]){
  const rocks=beltLayout(plan)
  if(!rocks)return ()=>{}
  const centers=[],seeds=[]
  for(const rock of rocks){
    centers.push(rock.x,rock.y,rock.z,rock.radius)
    seeds.push(rock.spin,rock.phase,rock.hue)
  }
  const geo=instancedFromOwned(new T.IcosahedronGeometry(1,plan.config.compact?1:2),rocks.length,{
    rock:[centers,4],drift:[seeds,3]
  })
  const seconds={value:0},shift={value:0}
  const mat=fxMaterial({vertex,fragment,chunks:['hash21_a','rotateBy','noise2'],uniforms:{seconds,shift}})
  const belt=new T.Mesh(geo,mat)
  belt.name='Asteroid belt'
  belt.frustumCulled=false
  group.add(belt)
  return t=>{
    seconds.value=t*plan.rate
    shift.value=seconds.value*beltSpeed
  }
}
