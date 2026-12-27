import * as T from 'three'
import {fxMaterial} from '../core/material.js'

// A narrow strip per orbit leaves the sky untouched between tracks.
// Pixel-space normals keep the same line weight at the ends of the ellipse.
const vertex=`
attribute vec4 track;
uniform vec2 center;
uniform vec2 screenSize;
uniform vec2 rotation;
varying vec3 lane;
void main(){
  float a=position.x;
  vec2 phase=vec2(cos(a),sin(a));
  vec2 normal=normalize(phase/track.xy);
  vec2 p=track.xy*phase+normal*position.y*4.;
  mat2 basis=mat2(rotation,vec2(-rotation.y,rotation.x));
  vec2 pixel=center+basis*p;
  gl_Position=vec4((2.*pixel/screenSize-1.)*vec2(1.,-1.),0.,1.);
  lane=vec3(position.y*4.,track.z-a,track.w);
}`

const fragment=`
varying vec3 lane;
void main(){
  float behind=mod(lane.y,6.2831853);
  float tail=exp(-2.2*behind);
  float dist=abs(lane.x);
  float width=mix(.49,.86,lane.z)+.41*tail;
  float edge=max(.52,.56*fwidth(lane.x));
  float core=1.-smoothstep(width-edge,width+edge,dist);
  float wash=max(0.,1.-dist*.25);
  vec3 steel=mix(vec3(.092,.21,.32),vec3(.22,.74,.95),tail);
  vec3 gold=mix(vec3(.73,.38,.096),vec3(1.,.79,.35),tail);
  float alpha=mix(.34+.48*tail,.52+.48*tail,lane.z);
  gl_FragColor=vec4(mix(steel,gold,lane.z),core*alpha+.28*wash*wash*tail);
}`

export function orbitTracks(scene,count){
  const geometry=new T.InstancedBufferGeometry()
  const corners=[],indices=[]
  for(let i=0;i<=256;i++){
    const a=2*Math.PI*i/256,j=i*2
    corners.push(a,-1,0,a,1,0)
    if(i)indices.push(j-2,j-1,j,j,j-1,j+1)
  }
  const track=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
  geometry.setIndex(indices)
  geometry.setAttribute('position',new T.Float32BufferAttribute(corners,3))
  geometry.setAttribute('track',track.setUsage(T.DynamicDrawUsage))
  geometry.instanceCount=count
  const screenSize=new T.Vector2(),center=new T.Vector2(),rotation=new T.Vector2()
  const uniforms={screenSize:{value:screenSize},center:{value:center},rotation:{value:rotation}}
  const material=fxMaterial({vertex,fragment,uniforms,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide})
  material.forceSinglePass=true
  const lines=new T.Mesh(geometry,material)
  lines.name='Transfer orbits'
  lines.frustumCulled=false
  lines.renderOrder=808
  lines.visible=false
  scene.add(lines)
  function draw(frame,width,height){
    lines.visible=!!frame
    if(!frame)return
    const {sun,bodies,selected}=frame
    screenSize.set(width,height)
    center.set(sun.x,sun.y)
    rotation.set(Math.cos(bodies[0].tilt),Math.sin(bodies[0].tilt))
    for(const [index,b] of bodies.entries())track.setXYZW(index,b.rx,b.ry,b.angle,Number(selected===index))
    track.needsUpdate=true
  }
  function dispose(){
    lines.removeFromParent()
    geometry.dispose()
    material.dispose()
  }
  return {draw,dispose}
}
