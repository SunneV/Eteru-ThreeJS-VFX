import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {instancedPlane} from '../../core/geometry/instanced.js'
import {uploadChanged} from '../../combat/uploads.js'

const vertex=`
  attribute vec4 center,shade;
  varying vec2 coord;
  varying vec4 hue;
  varying float mode;
  void main(){
    coord=position.xy;
    hue=shade;
    mode=center.w;
    vec2 p=center.xy+position.xy*center.z;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,.032,p.y,1.);
  }`

const fragment=`
  uniform float clock;
  varying vec2 coord;
  varying vec4 hue;
  varying float mode;
  void main(){
    float d=length(coord);
    float shadow=(1.-smoothstep(.0,.9,d))*.68;
    float light=0.;
    if(mode>.5){
      float a=atan(coord.y,coord.x)+clock*.52;
      float ring=exp(-abs(d-.74)*48.);
      float spark=pow(max(0.,cos(8.*a)),8.);
      if(mode<1.5){
        light=ring*(.34+spark)+.7*spark*exp(-abs(d-.74)*11.);
      }else{
        light=ring*.32+exp(-d*d*4.6)*.68;
        if(mode>2.5)light+=ring*1.6*spark;
      }
    }
    float opacity=clamp(shadow+light,0.,1.)*hue.w;
    gl_FragColor=vec4(vec3(.006,.008,.015)+hue.rgb*light,opacity);
  }`

// Modes share a ground plane. Flying opponents retain their contact point
// even while the body and its vitality strip rise into the air.
export function createMarkers(root,capacity){
  const geometry=instancedPlane({count:0,attributes:{
    center:[new Float32Array(4*capacity),4,true],
    shade:[new Float32Array(4*capacity),4,true]
  }})
  const {center,shade}=geometry.attributes
  const clock={value:0},tmp=new T.Color()
  const mesh=new T.Mesh(geometry,fxMaterial({
    vertex,fragment,uniforms:{clock},side:T.DoubleSide,forceSinglePass:true,
    transparent:true,depthWrite:false
  }))
  mesh.name='Contact markers'
  mesh.userData.warmBatch=true
  mesh.frustumCulled=mesh.visible=false
  mesh.renderOrder=1
  root.add(mesh)
  let count=0
  function put(x,z,radius,mode,color,strength=1){
    tmp.set(color)
    center.setXYZW(count,x,z,radius,mode)
    shade.setXYZW(count++,tmp.r,tmp.g,tmp.b,strength)
  }
  function flush(elapsed){
    uploadChanged(center,count)
    uploadChanged(shade,count)
    mesh.visible=count>0
    geometry.instanceCount=count
    clock.value=elapsed
    count=0
  }
  return {put,flush}
}
