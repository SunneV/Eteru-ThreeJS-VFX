import {fxMaterial} from '../../../../../core/material.js'
import {neighbourCode,withNormals} from './normals.js'
import {Matrix4,NoBlending,Vector2} from 'three'

// One invocation per original vertex and instance. Each invocation writes
// to its own address. No scene pixels, silhouettes or depth maps are used.
const main=/\bvoid\s+main\s*\(\s*(?:void\s*)?\)/
export function vertexProgram(source,adjacent,world=false){
  if(!main.test(source))throw Error('Missing GLSL vertex entry point')
  return `uniform mat4 rbToWorld;
uniform vec2 rbDimensions;
uniform int rbOffset,rbVertices;
out vec4 rbPosition;
${adjacent?neighbourCode:''}
${source.replace(main,'void rbVertex()')}
void main(){
  gl_Position=vec4(0.);
  rbVertex();
  vec4 h=${world?'':'rbToWorld*'}gl_Position;
  bool hidden=${world?'false':'gl_Position.w==1. && any(greaterThan(abs(gl_Position.xyz),vec3(1.001)))'};
  rbPosition=vec4(h.xyz,hidden || abs(h.w)<.001 ? 0. : 1.);
  int id=rbOffset+gl_InstanceID*rbVertices+gl_VertexID;
  ${adjacent?'rbShade(id-gl_VertexID);':''}
  int row=id/int(rbDimensions.x);
  vec2 pixel=vec2(id-row*int(rbDimensions.x),row)+.5;
  gl_Position=vec4(2.*pixel/rbDimensions-1.,0.,1.);
  gl_PointSize=1.;
}`
}

export function paintProgram(source,adjacent){
  if(!main.test(source))throw Error('Missing GLSL fragment entry point')
  if(adjacent)source=withNormals(source)
  // A cutout must not erase the position of its parent triangle.
  return `in vec4 rbPosition;
${adjacent?'in vec3 rbNormal;':''}
layout(location=1) out vec4 rbWorld;
bool rbCut=false;
${source.replace(main,'void rbPaint()').replace(/\bdiscard\s*;/g,'rbCut=true;')}
void main(){
  gl_FragColor=vec4(0.);
  rbPaint();
  rbWorld=rbPosition;
  if(rbCut || rbPosition.w==0.) gl_FragColor=vec4(0.);
}`
}

export function vertexMaterial(source,offset,n,adjacent,volume=null){
  if(source.isRawShaderMaterial||source.glslVersion)throw Error('Use a WebGL ShaderMaterial with GLSL 1 syntax')
  const uniforms={...source.uniforms,rbField:{value:null},rbOffset:{value:offset},rbVertices:{value:n},
    rbDimensions:{value:new Vector2()},rbToWorld:{value:new Matrix4()}}
  return fxMaterial({colorspace:false,uniforms,defines:{...source.defines},vertexColors:source.vertexColors,
    vertexShader:vertexProgram(volume?.vertex??source.vertexShader,adjacent,!!volume),
    fragmentShader:paintProgram(volume?.fragment??source.fragmentShader,adjacent),
    depthWrite:false,depthTest:false,blending:NoBlending,toneMapped:false})
}
