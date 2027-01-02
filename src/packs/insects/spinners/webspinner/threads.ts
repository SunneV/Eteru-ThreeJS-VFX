import {Vector3} from 'three'
import {buildGeometry} from '../../../../core/geometry/attributes.js'
import {frame} from '../../../../core/choreography/variation.js'
import {light} from '../../materials/satin.js'
import {cycles} from './motion.js'
import {cast} from './rig.js'
import {start,finish,hit} from './score.js'

// Trace both actual footprints once. Sign encodes the foreleg and the
// absolute value stores deposition time. A partial interval always ends on
// the moving tarsus, even when playback reverses or skips several strokes.
export function threads(d,p,at){
  const n=d.pick(43,26,14)*p.count,m=d.pick(6,5,4)
  const position=[],normal=[],stamp=[],index=[]
  const points=Array.from({length:n+1},()=>new Vector3())
  const tangent=new Vector3(),across=new Vector3(),out=new Vector3(),radial=new Vector3()
  const f:{stroke?:number}={},moment=i=>start+(finish-start)*i/n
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
      const t=moment(i),stroke=cycles(p,t)
      const load=.5+.5*Math.sin(2.173*stroke+1.14*s+p.pattern)
      const foot=Math.exp(-98*(t-hit)**2)
      const r=p.thread*(.0041+.0032*load+.0021*foot+.0013*Math.sin(24.1*t+s))
      const b=points[i]
      for(let j=0;j<m;j++){
        const a=j*2*Math.PI/m
        radial.copy(across).multiplyScalar(Math.cos(a)).addScaledVector(out,Math.sin(a))
        position.push(b.x+r*radial.x,b.y+r*radial.y,b.z+r*radial.z)
        normal.push(radial.x,radial.y,radial.z)
        stamp.push(s*t)
        if(i){
          const k=base+j,q=base+(j+1)%m
          index.push(k-m,q-m,k,k,q-m,q)
        }
      }
    }
  }
  return buildGeometry({position:[position,3],normal:[normal,3],part:[stamp,1]},index)
}

// A local tug propagates away from the newly tied knot. Neither the old
// gallery nor a thread already seated on bark should follow the animal.
export const recoil=`
uniform vec4 uEffort,uChest;
float deflection(float x){
  float span=abs(x-uChest.x*uDirection-.47);
  float age=uT-${hit}-abs(x-1.091)*.142;
  float ripple=sin(26.4*age)*exp(-6.34*max(0.,age))*smoothstep(0.,.059,age);
  return uEffort.x*bell(1.77*span)-.097*ripple;
}
`
export const spin=frame+recoil+`
uniform vec3 uSpinners[2];
void pose(inout vec3 p,inout vec3 n){
  float t=abs(part),age=uT-t;
  float offset=seat.x;
  vec3 radial=vec3(.13*cos(t*10.91+offset),.031*sin(t*4.29+offset),.067*cos(t*7.317+offset));
  float free=smoothstep(.0,.114,age);
  p-=n*seat.z;
  if(age<.0){
    p=uSpinners[part<.0?0:1];
    p.y-=.078;
  }
  float sky=smoothstep(1.678,2.38,p.y);
  float clear=smoothstep(1.613,1.763,p.y);
  float drape=free*clear*(.671+.329*sky);
  // Fine fibres spread out along the bark, condense where the tarsus
  // fastens them, and pull diagonally into the older roof.
  float drift=sin(21.3*t+offset+uPattern);
  radial.x*=.61+.36*drift;
  radial.z*=.71+.28*drift;
  p+=seat.y*radial*drape;
  float rake=.224+.166*sin(t*3.679+sign(part)*1.467+uPattern);
  p.x-=uDirection*rake*drape*(.31+.69*sky);
  p.z*=1.-.071*drape;
  float quiver=.077*sin(29.81*age-8.041*t)*exp(-5.43*max(age,.0));
  float tension=deflection(p.x*uDirection);
  p.y+=free*sky*(quiver+tension);
  p.z+=free*sky*(.081*sign(part)*tension-.068*p.z*bell((age-.141)*6.12));
}
`
export const silkColor=light+`
vec4 paint(Hit h){
  curtain(h);
  float age=uT-abs(h.part);
  float newSilk=bell((age-.119)*4.76);
  float twist=.5+.5*sin(6.11*h.part+uPattern+h.seat.x);
  float sheen=.5+.5*sin(16.76*h.part+.871*h.seat.x+uPattern);
  float tow=sin(28.31*h.part+1.93*h.seat.x+uPattern);
  float scatter=.3+.71*keyed(h.normal);
  vec3 c=mix(vec3(.403,.488,.611),vec3(.962,.927,.819),scatter);
  c+=vec3(.434,.617,.683)*gloss(h.normal,h.view,71.);
  c+=newSilk*uGlow*.31;
  float t=min(uDuration-uT,uT);
  float density=.041+.086*twist+.041*scatter+.083*newSilk;
  density*=.46+.47*sheen+.31*tow;
  density*=1.-.57*smoothstep(.16,1.14,age);
  density*=.56+.44*smoothstep(1.61,1.821,h.pos.y);
  return vec4(c,density*h.seat.w*smoothstep(.0,.373,t));
}
`
