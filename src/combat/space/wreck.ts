import * as T from 'three'
import {fxMaterial} from '../../core/material.js'

// The dying hull keeps its own material. It is drawn once per section and
// each copy shows only the slab between two ragged cuts, so before the core
// goes the copies form one intact ship and afterwards every piece is hollow.
const motion=`
attribute vec4 hub,twist,burst;
attribute float part;
uniform mat4 parts[3];
uniform vec3 spine;
uniform vec2 cuts;
uniform float ruinTime,ragged;
varying vec4 ruin;
varying float slab;
vec3 ruinTurn(vec3 v,vec3 axis,float a){
  return v*cos(a)+cross(axis,v)*sin(a)+axis*(dot(axis,v)*(1.-cos(a)));
}
float ruinLoose(){return step(.0001,dot(burst.xyz,burst.xyz));}
float ruinAge(){return max(0.,ruinTime-burst.w)*ruinLoose();}
vec3 ruinPlace(vec3 p){
  float loose=ruinLoose(),t=ruinAge();
  float at=dot(spine,hub.xyz);
  float home=step(cuts.x,at)+step(cuts.y,at);
  if(loose>.5){
    float shrink=1.-smoothstep(.8*hub.w,hub.w,t);
    p=hub.xyz+burst.xyz*(1.-exp(-.42*t))/.42+ruinTurn(p-hub.xyz,twist.xyz,t*twist.w)*shrink;
    if(abs(home-part)>.5)p=hub.xyz;
  }
  ruin=vec4(position,loose);
  slab=part;
  return (parts[int(part)]*vec4(p,1.)).xyz;
}
vec3 ruinFace(vec3 n){
  if(ruinLoose()>.5)n=ruinTurn(n,twist.xyz,ruinAge()*twist.w);
  return mat3(parts[int(part)])*n;
}
`
const slabs=`
uniform vec3 spine,molten,ember,wound;
uniform vec2 cuts;
uniform float ruinTime,ragged,chain,sootiness;
varying vec4 ruin;
varying float slab;
float ruinCell(vec2 p){vec3 q=fract(p.xyx*vec3(.1137,.0971,.1213));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
float ruinNoise(vec2 p){
  vec2 c=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(ruinCell(c),ruinCell(c+vec2(1.,0.)),f.x),mix(ruinCell(c+vec2(0.,1.)),ruinCell(c+1.),f.x),f.y);
}
vec2 ruinPlane(){return spine.x>.5?ruin.yz:spine.y>.5?ruin.xz:ruin.xy;}
float ruinJag(){
  vec2 p=ruinPlane();
  return ragged*(1.25*ruinNoise(p*1.3+3.1)+.6*ruinNoise(p*4.7)+.3*ruinNoise(p*13.)-1.07);
}
// Distance to the nearest cut of this slab. Negative lies in a neighbour.
float ruinRift(){
  float s=dot(spine,ruin.xyz)-ruinJag();
  float low=slab<.5?1e3:slab<1.5?s-cuts.x:s-cuts.y;
  float high=slab<.5?cuts.x-s:slab<1.5?cuts.y-s:1e3;
  return min(low,high);
}
`
const cut=`
  float rift=ruin.w>.5?1e3:ruinRift();
  if(rift<0.)discard;
`
const burn=`
  {
    float open=max(0.,ruinTime);
    vec2 q=ruin.xy*1.7+ruin.z*vec2(1.13,-.87);
    float grain=ruinNoise(q*2.1+ruinNoise(q)*1.4),fine=ruinNoise(q*7.3);
    float veins=1.-smoothstep(0.,.022+.02*chain,abs(grain-.5+.2*(fine-.5)));
    veins*=smoothstep(.42,.7,ruinNoise(q*.8+9.));
    float near=exp(-dot(ruin.xyz-wound,ruin.xyz-wound)/(ragged*ragged*(9.+90.*chain)+.05));
    float spread=clamp(near*1.6*chain+.55*chain*chain,0.,1.);
    float broke=step(.0001,ruinTime);
    float cooling=exp(-.3*open),quick=exp(-2.6*open);
    // Soot first, then everything that glows on top of it.
    outgoingLight*=1.-min(.8,sootiness*(.5*spread*grain+broke*(.2+.5*grain)*(1.-quick)));
    float edge=exp(-rift*(4.6-1.6*quick)/max(.2,ragged*2.6));
    float seams=(exp(-rift*34./max(.2,ragged*3.))+.16*exp(-rift*6./max(.2,ragged*3.)))*chain*chain;
    vec3 glow=mix(molten,ember,clamp(.5*fine*fine*cooling+.5*quick,0.,1.));
    outgoingLight+=glow*(veins*spread*(.55+1.6*fine)*(broke>.5?.4*cooling*cooling:1.)*.8);
    outgoingLight+=glow*(seams*(1.-broke)*2.4+broke*edge*(.25+2.6*fine*grain)*(1.5*quick+cooling));
    // Inside: dark ribs, embers in the cracks, glow only along the tear.
    if(!gl_FrontFacing)outgoingLight=molten*broke*(.012+cooling*(exp(-rift*1.5/ragged)*(.25+1.7*grain*fine)+.8*smoothstep(.56,.8,grain)*fine))+ember*quick*broke*1.4*grain;
    // In the flash itself the hull stands as a silhouette with lit edges.
    float blind=broke*exp(-11.*open);
    float brim=1.-abs(dot(normalize(normal),normalize(vViewPosition)));
    outgoingLight*=1.-.9*blind;
    outgoingLight+=ember*blind*brim*brim*brim*1.6;
    // Torn plates are dark metal with hot rims that cool as they tumble.
    outgoingLight+=ruin.w*broke*(glow*exp(-1.3*open)*(1.7*brim*brim+.1)+molten*exp(-.7*open)*veins*.5);
  }
`

export function ruinMaterial(base,uniforms,tinted=true){
  const own=base?.isMeshStandardMaterial
  const material=own?base.clone():new T.MeshStandardMaterial({vertexColors:tinted,color:tinted?'#ffffff':'#4a5160',fog:false,roughness:.5,metalness:.3,flatShading:true})
  material.side=T.DoubleSide
  material.userData.ruin=uniforms
  material.transparent=false
  // Keep the hull's own patch as it is now: the profiler wraps live hooks.
  const hull=own?base.onBeforeCompile:null
  material.onBeforeCompile=(program,renderer)=>{
    hull?.call(base,program,renderer)
    Object.assign(program.uniforms,uniforms)
    program.vertexShader=motion+program.vertexShader
      .replace('#include <defaultnormal_vertex>','objectNormal=ruinFace(objectNormal);\n#include <defaultnormal_vertex>')
      .replace('#include <project_vertex>','transformed=ruinPlace(transformed);\n#include <project_vertex>')
    program.fragmentShader=slabs+program.fragmentShader
      .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+cut)
      .replace('#include <opaque_fragment>',burn+'\n#include <opaque_fragment>')
  }
  const key=own?base.customProgramCacheKey():'plain'
  material.customProgramCacheKey=()=>key+'·ruin'
  return material
}

// Windows fail section by section away from the wound. A few flicker on.
const lampVertex=motion+`
attribute vec3 color;
varying vec3 tint;
void main(){
  tint=color;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(ruinPlace(position),1.);
}`
const lampFragment=slabs+`
varying vec3 tint;
uniform float clock,reach;
void main(){
  ${cut}
  float away=abs(dot(spine,ruin.xyz-wound))/reach;
  float cell=ruinCell(floor(ruin.xz*3.)+7.);
  float out1=smoothstep(-.02,.05,chain*1.35-away-.22*cell);
  float flick=step(.55,fract(sin(floor(clock*23.)+cell*91.)*43.7));
  float dying=smoothstep(-.2,.02,chain*1.35-away-.22*cell)*(1.-out1);
  float on=(1.-out1)*(1.-.8*dying*flick)*(1.-step(.0001,ruinTime));
  gl_FragColor=vec4(tint*on*2.2+vec3(.004,.006,.009),1.);
}`
export const lampMaterial=uniforms=>fxMaterial({vertex:lampVertex,fragment:lampFragment,uniforms,side:T.DoubleSide})

export function slabGeometry(source,count){
  const geometry=new T.InstancedBufferGeometry()
  for(const [key,attribute] of Object.entries<import('three').BufferAttribute>(source.attributes))geometry.setAttribute(key,attribute)
  if(source.index)geometry.setIndex(source.index)
  geometry.setAttribute('part',new T.InstancedBufferAttribute(Float32Array.from({length:count},(_,i)=>i),1))
  geometry.instanceCount=count
  return geometry
}
