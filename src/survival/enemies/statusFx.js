import * as T from 'three'
import {createBatch} from './batch.js'
import {fireMaterial,ember} from '../heroes/fire.js'
import {freezeTime} from '../conditions.js'
import {MAX_ENEMIES} from '../arena.js'
import {fxMaterial} from '../../core/material.js'
import {sat,smooth} from '../../combat/math.js'

const shell=()=>fxMaterial({
  transparent:true,depthWrite:false,
  vertex:`
    varying vec3 vLocal;
    varying float vRim,vTime;
    void main(){
      vLocal=position;
      vTime=instanceColor.r;
      vec4 view=modelViewMatrix*instanceMatrix*vec4(position,1.);
      vec3 n=normalize(mat3(modelViewMatrix*instanceMatrix)*normal);
      vRim=pow(1.-abs(dot(n,normalize(-view.xyz))),2.);
      gl_Position=projectionMatrix*view;
    }`,
  fragment:`
    varying vec3 vLocal;
    varying float vRim,vTime;
    void main(){
      vec3 along=normalize(cross(dFdx(vLocal),dFdy(vLocal)));
      float facet=abs(along.z)*.43+abs(along.y)*.57;
      float fault=abs(vLocal.y+.18*sin(vLocal.x*8.+vLocal.z*6.)-.07);
      float crack=(1.-smoothstep(.006,.045,fault))*(1.-smoothstep(.0,.24,vTime));
      vec3 c=mix(vec3(.019,.22,.59),vec3(.69,1.21,1.49),facet);
      gl_FragColor=vec4(c+vRim+crack,.29+vRim*.62+crack*.49);
    }`
})

// One transparent draw for all ice shells, one for every burning enemy.
export function statusFx(parent){
  const flame=fireMaterial(ember)
  const fire=createBatch(parent,'Burning foes',new T.CylinderGeometry(.025,1,1,5,6,true),MAX_ENEMIES*6,flame)
  const ice=createBatch(parent,'Frozen foes',new T.IcosahedronGeometry(1,1),MAX_ENEMIES,shell())
  ice.mesh.renderOrder=4
  const pose=new T.Object3D(),seed=new T.Color()
  function draw(e,t,lod){
    const r=e.radius
    if(e.frozen>0){
      const size=smooth(Math.min(freezeTime-e.frozen,e.frozen)/.092)
      const scale=r*size
      pose.position.set(e.x,.14+r*1.14,e.z)
      pose.rotation.set(.13,e.phase,.16)
      pose.scale.set(scale*1.37,scale*1.89,scale*1.32)
      ice.put(pose,seed.setRGB(e.frozen,0,0))
    }
    if(e.burnTimer<=0)return
    flame.uniforms.uTime.value=t
    const n=2+2*lod,fade=sat(e.burnTimer*4)
    for(let i=0;i<n;i++){
      const a=i*6.283185/n+e.phase+t*.92
      const k=.62+.24*Math.cos(2.4*i+e.phase+t*4.3)
      pose.position.set(e.x+r*.78*Math.cos(a),e.lift+.13+.22*r,e.z+r*.78*Math.sin(a))
      pose.rotation.set(.21*Math.cos(a),a,.23*Math.sin(a))
      pose.scale.set(.32*r*fade,2.4*r*k*fade,.39*r*fade)
      fire.put(pose,seed.setRGB(k,0,0))
    }
  }
  function flush(){ice.flush();fire.flush()}
  return {draw,flush}
}
