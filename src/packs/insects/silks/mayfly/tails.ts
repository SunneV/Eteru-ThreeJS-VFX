import {Vector3} from 'three'
import {clamp} from '../../../../shared/meadow/motion.js'
import {surface} from '../../../../core/formKit/parts.js'
import {light} from '../../cuticle.js'
import {onWater,reflections,underWater} from './mirror.js'
import {water} from './score.js'

export const knots=18
export function anchor(p,f,out,index){
  const x=-1.173*p.length
  const y=.067
  const a=x*Math.cos(f.tail)-y*Math.sin(f.tail)
  const b=x*Math.sin(f.tail)+y*Math.cos(f.tail)
  const z=.031*(index-1),swing=.561*f.sway
  return out.set(-.221+a*Math.cos(swing)-z*Math.sin(swing),-.024+b,a*Math.sin(swing)+z*Math.cos(swing))
}

// The two cerci flare on each passive descent. The median filament
// briefly catches on the surface. Its vertical tangent integrates to
// exactly the distance to the water while each link retains its length.
export function filaments(p,sample,uniforms){
  const nodes=Array.from({length:3*(knots+1)},()=>new Vector3())
  const q:Partial<Record<'fan'|'y'|'yaw'|'sway'|'yawRate'|'pitch'|'tail',number>>={},d=p.direction
  uniforms.uFilaments={value:nodes}
  return f=>{
    for(let i=0;i<3;i++){
      const side=i-1,k=i*(knots+1)
      const start=anchor(p,f,nodes[k],i).applyMatrix3(uniforms.uAttitude.value)
        .multiplyScalar(f.scale).add(uniforms.uChest.value)
      const length=(2.97-.198*Math.abs(side))*p.curl*p.size
      const step=length/knots
      const target=(water-start.y)/length
      for(let j=1;j<=knots;j++){
        const s=(j-.5)/knots
        sample(f.time-(.108+.313*s)*s*f.load,q)
        const spread=(.137+.456*q.fan+.117*Math.sin(5.193*q.y+side))*side
        const heading=q.yaw+q.sway*.239-spread*(.734+.621*s)-.081*s*Math.tanh(q.yawRate*.39)
        const lag=.167*Math.sin(6.813*q.y+side*.533+s*1.83)
        const descent=-.193-.537*q.pitch-.541*q.tail+lag+.073*s+side*(.053+.066*q.fan)
        const clearance=.123+f.skim*(.081+.071*side)
        const free=Math.max(target+clearance,descent)
        const touch=side===0?f.skim:0
        // A capillary tug arches the middle filament. Both wave terms
        // sum to zero over the links, preserving the constrained contact.
        const arc=.109*(1-2*s)+.067*Math.sin(6.283185307179586*s)
        const up=clamp((1-touch)*free+touch*(target+arc),-.934,.74)
        const horizontal=Math.sqrt(1-up*up)
        const prev=nodes[k+j-1]
        nodes[k+j].set(prev.x-d*step*horizontal*Math.cos(heading),
          prev.y+step*up,prev.z-step*horizontal*Math.sin(heading))
      }
    }
    return nodes[2*knots+1]
  }
}

export function tails({group,detail,uniforms}){
  surface(group,{name:'Three annulated filaments · cerci and terminal filament',detail,uniforms,
    columns:detail.pick(8,6,4),rows:detail.pick(72,36,18),closed:true,
    copies:reflections(3,i=>[i,0,0,0]),shape:onWater+`
uniform vec3 uFilaments[57];
vec3 surface(vec2 q){
  float t=clamp(q.y,0.,1.)*18.;
  int i=int(seat.x)*19+min(17,int(t));
  vec3 a=uFilaments[i],b=uFilaments[i+1];
  vec3 p=mix(a,b,t-float(min(17,int(t))));
  vec3 x=normalize(cross(b-a,vec3(0.,1.,0.))),z=normalize(cross(b-a,x));
  float r=(.016-.0087*q.y)*uSize;
  return mirror(p+r*(cos(turn*q.x)*x+sin(turn*q.x)*z));
}
`,paint:light+underWater+`
vec4 paint(Hit h){
  float t=h.uv.y;
  float ring=ink(sin(turn*(t*18.6-.364*t*t)),.396);
  float tooth=ink(sin(turn*(t*18.6-.364*t*t)+.64),.134);
  vec3 c=mix(uGlow,umber(),.589*ring+.193*tooth+.176*t);
  c+=vec3(.113,.295,.451)*smoothstep(.72,.989,t)*fresnel(h.normal,h.view,2.);
  return reflection(h,vec4(lacquer(h,c,67.)+.147*uGlow,1.));
}
`})
}
