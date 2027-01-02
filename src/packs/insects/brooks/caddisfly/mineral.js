import {buildGeometry} from '../../../../core/geometry/attributes.js'
import {frame} from '../../../../core/choreography/variation.js'

// Stable indexed grain topology. Each instance has its own cut, axis,
// aspect ratio, polish and mineral family. Smooth edges retain broken faces.
export function pebble(detail){
  const n=detail.pick(6,5,4),position=[0,-.96,0],index=[]
  for(let k=0;k<3;k++){
    const r=k===1?1:.738
    for(let i=0;i<n;i++){
      const a=6.28318530718*(i+.257*k)/n
      const u=r*(.987+.049*Math.cos(2.917*i+k))
      position.push(Math.cos(a)*u,.596*(k-1)+.14*Math.sin(i+3*k),Math.sin(a)*u)
    }
  }
  const cap=position.length/3
  position.push(0,.944,0)
  for(let i=0;i<n;i++){
    const a=1+i,b=1+(i+1)%n
    index.push(0,a,b,cap,b+2*n,a+2*n)
    for(let k=0;k<2;k++){
      const left=a+k*n,right=b+k*n
      index.push(left,left+n,right,left+n,right+n,right)
    }
  }
  const geometry=buildGeometry({position:[position,3]},index)
  geometry.computeVertexNormals()
  return geometry
}

export const dressing=`
void cut(inout vec3 p,inout vec3 n){
  float chipped=cellular(floor(7.7*p)+trait.w);
  p*=.869+.226*chipped;
  p*=vec3(1.+.336*trait.y,.624+.309*trait.z,1.);
  p.xz=spun(trait.x)*p.xz;
  n.xz=spun(trait.x)*n.xz;
  p.yz=spun(trait.z*5.77)*p.yz;
  n.yz=spun(trait.z*5.77)*n.yz;
}
`
export const underwater=frame+`
float rays(vec3 p){
  float w=lattice(1.62*p+vec3(uT*.247,.81,uPattern));
  float bend=lattice(p*3.49-vec3(uT*.432,.02,w));
  float edge=abs(sin(w*13.9+bend*3.96));
  return .698+.407*w+.294*bell(edge*4.29);
}
vec3 haze(vec3 c,Hit h){
  float depth=smoothstep(1.43,3.717,h.pos.y);
  c*=rays(h.pos);
  c+=vec3(.043,.152,.172)*depth*.317;
  return mix(c,vec3(.009,.117,.148),.069*(1.-depth));
}
`

export const sand=underwater+`
vec3 mineral(Hit h,float k){
  vec3 n=h.normal,v=h.view;
  vec3 plane=normalize(cross(dFdx(h.pos),dFdy(h.pos)));
  n=normalize(mix(n,plane*sign(dot(plane,n)),.58));
  float grain=lattice(h.rest*5.87+uPattern);
  float chip=strata(h.rest*9.38+h.trait.w);
  vec3 base=vec3(.266,.121,.043);
  if(k<.167)base=vec3(.048,.051,.041);
  else if(k<.28)base=vec3(.153,.072,.062);
  else if(k<.401)base=vec3(.533,.25,.056);
  else if(k<.56)base=vec3(.532,.384,.172);
  else if(k<.731)base=vec3(.174,.131,.084);
  else if(k<.876)base=vec3(.301,.296,.278);
  else if(k<.95)base=vec3(.669,.582,.401);
  float vein=smoothstep(.647,.817,chip+.091*grain);
  vec3 dye=mix(base,vec3(.719,.674,.563),.271*vein);
  vec3 c=dye*(.613+.411*grain+.193*chip)*(.312+.894*keyed(n));
  c+=vec3(.423,.697,.732)*(.246*gloss(n,v,64.)+.081*fresnel(n,v,2.77));
  return c;
}
`
