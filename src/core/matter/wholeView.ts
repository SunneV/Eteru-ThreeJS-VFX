import {DoubleSide,Mesh,PlaneGeometry} from 'three'

// Air has no surface: what fills a room is drawn over the whole picture and finds
// its own way through the room. vWay is the ray in the space of the mesh, a metre
// deep along the axis of the lens, vEye the lens. Only the first two rows of the
// lens are asked, so a mirrored one with a slanted near plane sees the same.
// Where no depth can be read what stands nearer than `far` hides it.
export const wholeView=far=>`
varying vec3 vWay,vEye;
void main(){
  mat4 back=inverse(modelViewMatrix);
  vec3 way=vec3((position.x+projectionMatrix[2][0])/projectionMatrix[0][0],(position.y+projectionMatrix[2][1])/projectionMatrix[1][1],-1.);
  vWay=(back*vec4(way,0.)).xyz;vEye=(back*vec4(0.,0.,0.,1.)).xyz;
  float deep=(projectionMatrix*vec4(way*${far.toFixed(1)},1.)).z/${far.toFixed(1)};
  #ifdef USE_REVERSED_DEPTH_BUFFER
    gl_Position=vec4(position.xy,clamp(deep,0.,1.),1.);
  #else
    gl_Position=vec4(position.xy,clamp(deep,-1.,.99999),1.);
  #endif
}`
// Whether depth has to be tested. In a mirror it must not be: its slanted near
// plane gives no even depth to a whole view, and the air there would lie in patches.
export const mirrored=({projectionMatrix:{elements:e}})=>Boolean(e[2]||e[6])
export const tested=(soft,camera)=>!soft&&!mirrored(camera)
export function wholeMesh(material){
  material.side=DoubleSide
  const mesh=new Mesh(new PlaneGeometry(2,2,16,16),material)
  mesh.frustumCulled=false
  return mesh
}
