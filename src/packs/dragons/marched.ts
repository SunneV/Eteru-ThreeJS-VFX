import {BackSide,BoxGeometry,CustomBlending,Mesh,OneFactor,OneMinusSrcAlphaFactor,Vector3,Vector4} from 'three'
import {fxMaterial} from '../../core/material.js'
import {heat} from '../../core/matter/fire.js'
import {grit,gritTile} from '../../core/matter/grit.js'
import {depthSource,sampleParticleDepth} from '../../engine/particleDepth.js'

// What every body of this pack that a ray walks through has in common: a box of
// the place round it, the way through that box as far as the solid things in it,
// the colours of both powers and how two forms melt into each other.
const vertex=`
varying vec3 vAt,vEye;
varying float vDeep;
uniform vec3 uLow,uHigh;
void main(){
  vec4 v=modelViewMatrix*vec4(position,1.);
  vAt=mix(uLow,uHigh,position+.5);vEye=mix(uLow,uHigh,(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz+.5);vDeep=-v.z;
  gl_Position=projectionMatrix*v;
}`
export const both=heat.replace('uniform vec3 deep,body,glow;','uniform vec3 deep,body,glow,deep2,body2,glow2;')
const head=depthSource+grit+both+`
varying vec3 vAt,vEye;
varying float vDeep;
uniform vec3 uLow,uHigh;
const vec3 KEY=normalize(vec3(-.42,.82,.38));
float join(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
vec3 ridged(vec4 a){return min(vec3(1.),abs(2.*a.xyz-1.)*1.75);}
// Where a ray enters the box, x, and where it leaves it or meets something, y.
vec2 through1(out vec3 d){
  vec3 ray=vAt-vEye;float far=length(ray);d=ray/far;
  vec3 lo=(uLow-vEye)/d,hi=(uHigh-vEye)/d,m0=min(lo,hi),m1=max(lo,hi);
  vec2 way=vec2(max(max(m0.x,max(m0.y,m0.z)),0.),min(m1.x,min(m1.y,m1.z)));
  if(uSoftDistance>0.)way.y=min(way.y,particleDistance(texelFetch(uParticleDepth,ivec2(gl_FragCoord.xy),0).r)*far/vDeep);
  return way;
}
// It moves on with every picture, so the eye never finds a pattern in it.
uniform float uT;
float dither(){return fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))+uT*1777.08);}
`
// Returns {mesh, reset(), reach(place, metres), span(low, high), fit()}: grow a
// box round what is there, then lay the mesh on it.
export function marched(group,{name,order,steps,uniforms,own={},paint,floor=.02}){
  const depth={value:null},projection={value:new Vector4()},soft={value:0},low=new Vector3(),high=new Vector3(),p=new Vector3()
  const material=fxMaterial({vertex,fragment:head+paint,side:BackSide,transparent:true,depthWrite:false,premultipliedAlpha:true,defines:{STEPS:steps},
    blending:CustomBlending,blendSrc:OneFactor,blendDst:OneMinusSrcAlphaFactor,uniforms:{...uniforms,...own,uLow:{value:low},uHigh:{value:high},uGrit:{value:gritTile()},uParticleDepth:depth,uParticleProjection:projection,uSoftDistance:soft}})
  const mesh=new Mesh(new BoxGeometry(1,1,1),material)
  material.onBeforeRender=(renderer,scene,camera)=>{soft.value=sampleParticleDepth(renderer,camera,depth,projection)?1:0;material.depthTest=!soft.value}
  mesh.name=name;mesh.frustumCulled=false;mesh.renderOrder=order
  group.add(mesh)
  return {mesh,
    reset(){low.setScalar(1e4);high.setScalar(-1e4)},
    reach(at,far){low.min(p.copy(at).addScalar(-far));high.max(p.copy(at).addScalar(far))},
    span(a,b){low.min(a);high.max(b)},
    fit(ground=floor){low.y=Math.max(low.y,ground);mesh.position.copy(low).add(high).multiplyScalar(.5);mesh.scale.copy(high).sub(low)}}
}
