import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {mulberry32} from '../core/rng.js'

// Wrapped world-space particles, faded before the cell boundary.
// The camera translates through them. Only exposure blur follows velocity.
const vertex=`
uniform vec3 velocity;
attribute vec2 trace;
varying float strength;
void main(){
  vec3 local=mod(position-cameraPosition+29.,58.)-29.;
  float d=length(local);
  vec3 eye=local+trace.x*velocity;
  float zone=smoothstep(1.7,5.,d)*(1.-smoothstep(17.,28.5,d));
  strength=trace.y*zone*(1.-trace.x*.85);
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*eye,1.);
}`
const fragment=`
varying float strength;
void main(){
  gl_FragColor=vec4(.59,.79,1.,strength);
}`

export function drift(scene){
  const count=2800,next=mulberry32(4468)
  const vertices=new Float32Array(count*6),alpha=new Float32Array(count*4)
  for(let i=0;i<count;i++){
    const j=i*6
    for(let n=0;n<3;n++)vertices[j+n]=vertices[j+3+n]=next()*58
    const light=.065+.24*next()**3
    alpha.set([0,light,1,light],i*4)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(vertices,3))
  geo.setAttribute('trace',new T.BufferAttribute(alpha,2))
  const velocity={value:new T.Vector3()}
  const material=fxMaterial({vertex,fragment,uniforms:{velocity},depthWrite:false,depthTest:true,
    transparent:true,blending:T.AdditiveBlending})
  const mesh=new T.LineSegments(geo,material)
  mesh.frustumCulled=false
  mesh.name='Local interstellar dust'
  scene.add(mesh)
  return function update(ship){
    mesh.visible=!!ship
    if(!ship)return
    const length=.05*ship.velocity+.026
    velocity.value.set(length*Math.cos(ship.heading),.009+ship.climb*.04,length*Math.sin(ship.heading))
  }
}
