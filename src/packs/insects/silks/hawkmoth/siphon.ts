import {Vector3,Vector4} from 'three'
import {surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {clamp,smooth} from '../../../../shared/meadow/motion.js'
import {light} from '../../cuticle.js'
import {anchors} from './motion.js'
import {first,withdraw,second,finish} from './score.js'

export const segments=68

// Nectar and the proboscis share this moving point. The depleted meniscus
// recedes towards the corolla throat rather than shrinking at its centre.
function nectar(out,anchor,bend,wind,t,touch,leave,phase,sign){
  const level=1-smooth(touch+.099,leave-.036,t)
  const sag=.044*level-.072*bend
  const drift=wind*phase
  out.set((anchor[0]+drift+.04*bend-.599*sag)*sign,anchor[1]+.771*sag+.386*drift,
    anchor[2]+.025*Math.cos(3.018*t+phase)+.019*bend,level)
}

export function mouth(point,skin,f){
  const {uChest,uAttitude}=skin
  const x=.398,y=-.201,roll=-.63*f.bank
  const a=x*Math.cos(f.head)-y*Math.sin(f.head)
  const b=x*Math.sin(f.head)+y*Math.cos(f.head)
  const z=b*Math.sin(roll)
  point.set(.296+a*Math.cos(f.look)-z*Math.sin(f.look),.014+b*Math.cos(roll),
    a*Math.sin(f.look)+z*Math.cos(f.look))
  return point.applyMatrix3(uAttitude.value).multiplyScalar(f.scale).add(uChest.value)
}

// An inextensible arc reaches the point at the base of the flower.
// Solve the angle from its chord. The remaining length forms a spiral
// on the ventral side, always tangent to the extended portion.
function deflection(ratio){
  let lo=0,hi=1.96
  for(let i=0;i<16;i++){
    const a=.5*(lo+hi)
    if(Math.sin(a)/a>ratio)lo=a
    else hi=a
  }
  return .5*(lo+hi)
}

function extend(nodes,start,axis,up,length,ratio,draw){
  const ds=length/segments,angle=deflection(ratio)
  const a=angle*draw
  nodes[0].copy(start)
  let theta=a
  for(let i=1;i<=segments;i++){
    const u=(i-.5)/segments,s=clamp((u-draw)*segments+.5)
    const curl=ds*(6.78+6.037*Math.max(0,u-draw))
    const turn=(1-s)*(2*angle/segments)+s*curl
    const mid=theta-.5*turn
    nodes[i].copy(nodes[i-1]).addScaledVector(axis,Math.cos(mid)*ds)
      .addScaledVector(up,Math.sin(mid)*ds)
    theta-=turn
  }
}

export function siphon(p,uniforms){
  const bases=anchors(p),sign=p.direction
  const blooms=[new Vector4(),new Vector4()]
  const start=new Vector3(),target=new Vector3(),axis=new Vector3(),up=new Vector3()
  const nodes=Array.from({length:segments+1},()=>new Vector3())
  uniforms.uProbe={value:nodes}
  uniforms.uFlower={value:blooms}
  uniforms.uFeeding={value:new Vector4()}
  return f=>{
    const t=f.time
    nectar(blooms[0],bases[0],f.bend,f.wind,t,first,withdraw,1,sign)
    nectar(blooms[1],bases[1],f.lean,f.wind,t,second,finish,-1.13,sign)
    uniforms.uFeeding.value.set(f.draw,f.first,f.second,f.fluff)
    mouth(start,uniforms,f)
    const length=2.108*f.scale
    target.copy(blooms[Number(t>5.46)])
    target.y+=(.137+.046*Math.sin(t*21.424))*(1-f.feed)
    const distance=axis.subVectors(target,start).length()
    axis.normalize()
    const free=up.set(.368,-.93,0).applyMatrix3(uniforms.uAttitude.value)
    axis.lerp(free,1-smooth(.027,.898,f.draw)).normalize()
    up.set(-sign*axis.y,sign*axis.x,0).normalize()
    const ratio=clamp(distance/length,.672,1)
    extend(nodes,start,axis,up,length,ratio,f.draw)
    return nodes
  }
}

export function tube({uniforms,group,detail}){
  surface(group,{name:'Coiling proboscis · paired grooved galeae',detail,uniforms,closed:true,
    columns:detail.pick(13,9,5),rows:detail.pick(136,68,34),
    shape:frame+`
uniform vec3 uProbe[69];
vec3 surface(vec2 q){
  float t=clamp(q.y,0.,1.)*68.;
  int i=min(67,int(t));
  vec3 p=mix(uProbe[i],uProbe[i+1],t-float(i));
  vec3 a=uProbe[min(68,i+2)]-uProbe[max(i-1,0)];
  vec3 v=normalize(cross(a,vec3(0.,0.,1.)));
  vec3 w=normalize(cross(a,v));
  float angle=q.x*turn,r=(.0183-.0068*q.y)*(.74+.26*abs(sin(angle)));
  float tip=1.-.83*smoothstep(.979,1.,q.y);
  return p+tip*r*uSize*(cos(angle)*v+sin(angle)*w);
}
`,paint:light+`
uniform vec4 uFeeding;
vec4 paint(Hit h){
  float stripe=ink(sin(turn*h.uv.y*26.),.147);
  float flow=bell(11.*(h.uv.y-fract(-2.87*uT)))*(uFeeding.y+uFeeding.z);
  float seam=ink(sin(turn*h.uv.x),.13);
  vec3 c=mix(umber(),vec3(.397,.202,.081),.451+.236*stripe-.239*seam);
  return vec4(lacquer(h,c,67.)+uGlow*(.19*flow+.126*seam),1.);
}
`})
}
