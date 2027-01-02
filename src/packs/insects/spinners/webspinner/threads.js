import {Vector3} from 'three'
import {buildGeometry} from '../../../../core/geometry/attributes.js'
import {frame} from '../../../../core/choreography/variation.js'
import {light} from '../../materials/satin.js'
import {cycles} from './motion.js'
import {cast} from './rig.js'
import {start,finish} from './score.js'

// Trace both actual footprints once. Sign encodes the foreleg and the
// absolute value stores deposition time. A partial interval always ends on
// the moving tarsus, even when playback reverses or skips several strokes.
export function threads(d,p,at){
  const n=d.pick(43,26,14)*p.count,m=d.pick(6,5,4)
  const position=[],normal=[],stamp=[],index=[]
  const points=Array.from({length:n+1},()=>new Vector3())
  const tangent=new Vector3(),across=new Vector3(),out=new Vector3(),radial=new Vector3()
  const f={},moment=i=>start+(finish-start)*i/n
  for(const s of [-1,1]){
    for(let i=0;i<=n;i++){
      const t=moment(i)
      at(t,f)
      f.stroke=cycles(p,t)
      cast(p,f,s,points[i])
      points[i].y-=.078
      points[i].x*=p.direction
    }
    across.set(0,1,0)
    for(let i=0;i<=n;i++){
      tangent.subVectors(points[Math.min(n,i+1)],points[Math.max(0,i-1)]).normalize()
      across.addScaledVector(tangent,-across.dot(tangent)).normalize()
      out.crossVectors(tangent,across)
      const base=stamp.length
      for(let j=0;j<m;j++){
        const a=j*2*Math.PI/m
        radial.copy(across).multiplyScalar(Math.cos(a)).addScaledVector(out,Math.sin(a))
        const b=points[i],r=.0037*p.thread
        position.push(b.x+r*radial.x,b.y+r*radial.y,b.z+r*radial.z)
        normal.push(radial.x,radial.y,radial.z)
        stamp.push(s*moment(i))
        if(i){
          const k=base+j,q=base+(j+1)%m
          index.push(k-m,q-m,k,k,q-m,q)
        }
      }
    }
  }
  return buildGeometry({position:[position,3],normal:[normal,3],part:[stamp,1]},index)
}

export const spin=frame+`
uniform vec3 uSpinners[2];
uniform vec4 uEffort;
void pose(inout vec3 p,inout vec3 n){
  float t=abs(part),age=uT-t;
  float offset=seat.x;
  vec3 radial=vec3(.107*cos(t*11.11+offset),.024*sin(t*4.29+offset),.058*cos(t*7.317+offset));
  float free=smoothstep(.0,.13,age);
  if(age<.0){
    p=uSpinners[part<.0?0:1];
    p.y-=.078;
  }
  float sky=smoothstep(1.678,2.38,p.y);
  p+=seat.y*radial*free;
  float quiver=.026*sin(33.81*age-9.041*t)*exp(-6.43*max(age,.0));
  p.y+=free*sky*(quiver+.84*uEffort.x);
}
`
export const silkColor=light+`
vec4 paint(Hit h){
  curtain(h);
  float newSilk=bell((uT-abs(h.part)-.073)*6.13);
  float scatter=.3+.71*keyed(h.normal);
  vec3 c=mix(vec3(.403,.488,.611),vec3(.962,.927,.819),scatter);
  c+=vec3(.434,.617,.683)*gloss(h.normal,h.view,71.);
  c+=newSilk*uGlow*.59;
  float t=min(uDuration-uT,uT);
  return vec4(c, (.089+.281*newSilk+.059*scatter)*smoothstep(.0,.373,t));
}
`
