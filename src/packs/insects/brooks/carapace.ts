import {DoubleSide} from 'three'
import {bodies,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {bodyFrame} from '../armature.js'
import {eyes} from '../cuticle.js'
import {doubles,mirror,reflectLight} from './current.js'

// Head tags 3–8 all pivot about the neck. Distal feelers flex behind
// their sockets. A separate hinge carries the taper of abdominal plates.
function flex({neck,base,whisker,roll}:Record<string,string|number>){
  return `
  if(part>8.5){
    float along=smoothstep(.0,.79,${base}-p.x);
    float pitch=along*uTools.x,side=-along*uJoints.w*.127;
    p.x-=${base};
    p.xy=spun(pitch)*p.xy;n.xy=spun(1.42*pitch)*n.xy;
    p.xz=spun(side)*p.xz;n.xz=spun(1.42*side)*n.xz;
    p.x+=${base};
  }else if(part>2.9){
    if(part>6.9){
      float a=smoothstep(${whisker[0]},${whisker[1]},p.x);
      float s=sign(p.z);
      p.y+=a*(uJoints.z+.076*sin(uT*6.87+uPattern+1.83*s-2.27*a));
      p.z+=a*(.063*sin(uT*5.79+s*1.63)+.079*uJoints.w);
    }
    p.x-=${neck};
    p.xy=spun(uJoints.y)*p.xy;n.xy=spun(uJoints.y)*n.xy;
    p.xz=spun(uJoints.x)*p.xz;n.xz=spun(uJoints.x)*n.xz;
    p.yz=spun(-uTools.y*${roll})*p.yz;n.yz=spun(-uTools.y*${roll})*n.yz;
    p.x+=${neck};
  }`
}

export function carapace({group,uniforms,detail},m,{name,wet,finish,...pivot}){
  const pose=frame+bodyFrame+(wet?mirror:'')+`
void pose(inout vec3 p,inout vec3 n){
  ${flex(pivot)}
  carry(p,n);
  ${wet?'reflectBody(p,n);':''}
}`
  const paint=eyes+(wet?reflectLight:'')+finish+`
vec4 paint(Hit h){
  vec3 c=abs(h.part-4.)<.1?glass(h):coat(h);
  ${wet?'return finishBody(h,vec4(c,1.));':'return vec4(c,1.);'}
}`
  const seat=()=>[0,0,0,0]
  const copies=wet?doubles(1,seat):copiesOf(1,()=>[seat(),seat()])
  bodies(group,{name,detail,uniforms,geometry:m.finish(),side:DoubleSide,copies,paint,pose})
}
