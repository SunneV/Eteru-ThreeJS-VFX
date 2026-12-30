import {Vector2,Vector4} from 'three'
import {shaderMain} from '../../../core/glsl/envelope.js'
import {PILLAR} from './course.js'
import {girthCode,ropeOf} from './vortex.js'

// Who flies behind the tornado is behind it. Vapour writes no depth and what burns
// is drawn after it, so every such look asks for itself how much of the funnel
// stands before the place it shows: feather by feather a wing goes in behind the
// rim, and comes out on the other side.
export const whirlUniforms=time=>({uStorm:{value:new Vector4()},uFoot:{value:new Vector2(...PILLAR)},uWhirlT:time})
const own=['uStorm','uFoot','uWhirlT']
export const hiddenCode=`
uniform vec4 uStorm;
uniform vec2 uFoot;
uniform float uWhirlT;
${girthCode.replace('float girth','float whirlGirth')}
${ropeOf('uWhirlT','whirlRope')}
float behindWhirl(vec3 eye,vec3 p){
  if(uStorm.x<.03||uStorm.z>.97)return 0.;
  vec2 d=p.xz-eye.xz;float long1=dot(d,d)+1e-3,s=clamp(dot(uFoot-eye.xz,d)/long1,0.,1.),y=mix(eye.y,p.y,s);
  vec2 c=uFoot+whirlRope(y);s=clamp(dot(c-eye.xz,d)/long1,0.,1.);y=mix(eye.y,p.y,s);
  float tip=72.*(1.-uStorm.x*1.45),there=max(smoothstep(tip-1.,tip+30.,y),smoothstep(.42,.80,uStorm.x)*smoothstep(34.,5.,y)*.8),g=whirlGirth(y)*(1.+.9*uStorm.z)*(.16+.84*sqrt(there));
  // A lens inside of the vapour sees whatever is before it.
  float in1=length(eye.xz-uFoot-whirlRope(eye.y))/(whirlGirth(eye.y)*(.16+.84*sqrt(there)));
  float off=length(eye.xz+d*s-c)/g,past=sqrt(long1)*(1.-s)/g;
  return .97*smoothstep(1.12,.66,off)*smoothstep(.15,.95,past)*smoothstep(.02,.4,there)*(1.-uStorm.z)*step(y,80.)*smoothstep(.95,1.45,in1);
}
`
// For a mesh that both of them share: `place` is GLSL for where a pixel of it lies.
export function hides(mesh,uniforms,place='vPos'){
  const m=mesh.material
  m.uniforms={...m.uniforms,...Object.fromEntries(own.map(k=>[k,uniforms[k]]))}
  const known=k=>new RegExp(`uniform [a-z0-9]+ ${k};`).test(m.fragmentShader)
  m.fragmentShader=own.reduce((code,k)=>known(k)?code.replace(new RegExp(`uniform [a-z0-9]+ ${k};\\n`),''):code,hiddenCode)+m.fragmentShader.replace(shaderMain,'void inTheOpen()')+`
void main(){inTheOpen();gl_FragColor*=1.-behindWhirl(vEye,${place});}`
  m.needsUpdate=true
  return mesh
}
