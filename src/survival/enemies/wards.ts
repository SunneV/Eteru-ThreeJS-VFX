import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {createWardPanels} from '../../combat/groupWard.js'
import {uploadPrefix} from '../../combat/uploads.js'
import {MAX_ENEMIES} from '../arena.js'
import {WARD_BREAK,WARD_FLASH} from '../enemyWard.js'
import {createBatch} from './batch.js'

const vertex=`
  attribute vec3 hub;
  attribute vec4 strike;
  varying vec4 panel;
  varying vec3 color;
  varying float rim;
  void main(){
    float life=instanceColor.r;
    float wave=1.-instanceColor.g;
    float fall=instanceColor.b;
    vec3 impact=vec3(strike.x,.31,strike.y);
    float hit=length(hub-impact);
    float seed=hash(hub.xz+hub.y+.427);
    float pulse=exp(-abs(hit-wave*2.7)*5.5)*instanceColor.g;
    float damage=(1.-life)*(1.-life)*smoothstep(.17,.95,seed);
    vec3 p=mix(position,hub,.048+.14*damage+.38*fall);
    p+=hub*(pulse*.087+fall*(.09+.64*seed));
    p.y-=fall*fall*(.5+.62*seed);
    vec4 world=instanceMatrix*vec4(p,1.);
    vec3 n=normalize((instanceMatrix*vec4(hub,0.)).xyz);
    vec3 eye=normalize(cameraPosition-world.xyz);
    rim=pow(1.-abs(dot(eye,n)),2.);
    panel=vec4(gl_VertexID%3==0?1.:0.,pulse,damage,fall);
    color=mix(vec3(.44,.26,1.),vec3(1.,.051,.15),strike.z);
    color=mix(color,vec3(1.,.31,.73),damage);
    color+=vec3(.82,.83,1.31)*pulse;
    gl_Position=projectionMatrix*viewMatrix*world;
  }`
const fragment=`
  varying vec4 panel;
  varying vec3 color;
  varying float rim;
  void main(){
    float edge=1.-smoothstep(.0,.038+fwidth(panel.x),panel.x);
    float alpha=.026+.18*rim+edge*(.16+.21*rim)+.58*panel.y;
    alpha+=panel.z*edge*.2;
    gl_FragColor=vec4(color,alpha*(1.-panel.w));
  }`

// Small wards and the Count's crown share the Combat hex lattice. A crowd
// costs one draw and dropping the quality never hides a functional shield.
export function createEnemyWards(parent){
  const geometry=createWardPanels(1,2)
  const strike=new T.InstancedBufferAttribute(new Float32Array(4*MAX_ENEMIES),4)
  geometry.setAttribute('strike',strike.setUsage(T.DynamicDrawUsage))
  const shells=createBatch(parent,'Enemy wards',geometry,MAX_ENEMIES,fxMaterial({
    vertex,fragment,vertexChunks:['hash21_a'],depthWrite:false,transparent:true,
    blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true
  }))
  shells.mesh.userData.warmBatch=true
  const pose=new T.Object3D(),state=new T.Color()
  let count=0
  function put(e,top){
    if(!(e.ward>0||e.wardBurst>0))return
    const base=e.lift||0
    const h=Math.max(e.wardRadius,top-base-.12)
    const fall=e.ward>0?0:1-e.wardBurst/WARD_BREAK
    pose.position.set(e.x,base+.07,e.z)
    pose.scale.set(e.wardRadius,h,e.wardRadius)
    const a=e.wardAngle||0
    strike.setXYZW(count++,Math.sin(a),Math.cos(a),e.isBoss?1:0,0)
    state.setRGB(e.ward/e.wardMax,(e.wardFlash||0)/WARD_FLASH,fall)
    shells.put(pose,state)
  }
  function flush(){
    uploadPrefix(strike,count)
    shells.flush()
    count=0
  }
  return {put,flush}
}
