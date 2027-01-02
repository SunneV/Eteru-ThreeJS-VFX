import * as T from 'three'
import {instancedPlane} from '../../core/geometry/instanced.js'
import {fxMaterial} from '../../core/material.js'
import {uploadPrefix} from '../../combat/uploads.js'
import {MAX_NEEDLES} from '../arena.js'

// One draw for the crystal haloes, aiming threads and flight trails. Keep
// depth along each segment so enemies can occlude a receding thread.
const vertex=`
  attribute vec4 origin,endPoint;
  attribute vec3 lane;
  varying vec2 local;
  varying float role,gain;
  void main(){
    vec4 a=modelViewMatrix*vec4(origin.xyz,1.);
    vec4 b=modelViewMatrix*vec4(endPoint.xyz,1.);
    role=lane.x;
    gain=endPoint.w;
    local=vec2(mix(lane.y,lane.z,uv.x),position.y);
    vec4 p=mix(a,b,uv.x);
    if(role>1.5){
      p.xy+=position.xy*origin.w;
      local=position.xy;
    }else{
      vec2 axis=b.xy*abs(a.z)-a.xy*abs(b.z);
      vec2 side=vec2(-axis.y,axis.x)/max(.00001,length(axis));
      p.xy+=side*position.y*origin.w;
    }
    gl_Position=projectionMatrix*p;
  }`
const fragment=`
  uniform vec3 prism;
  varying vec2 local;
  varying float role,gain;
  void main(){
    float u=local.x,v=abs(local.y);
    vec3 light;
    if(role>1.5){
      float d=length(local);
      float halo=exp(-6.*d*d)+.38*exp(-abs(d-.4)*18.);
      float spark=exp(-min(abs(u),v)*49.-d*3.);
      light=prism*halo*.59+vec3(.69,.86,1.)*spark;
    }else{
      float w=role<.5?.22:.1+.9*(1.-u);
      float spine=exp(-v*5.2/w);
      float fog=exp(-v*v*5./w);
      float fade=role<.5?.42+.58*u:(1.-u)*(1.-u);
      light=fade*(prism*fog*.74+vec3(.99,.88,1.)*spine*2.);
    }
    gl_FragColor=vec4(light,gain);
  }`

export function needleLight(parent,color){
  const limit=MAX_NEEDLES*3
  const geometry=instancedPlane({count:0,attributes:{
    origin:[new Float32Array(limit*4),4,true],
    endPoint:[new Float32Array(limit*4),4,true],
    lane:[new Float32Array(limit*3),3,true]
  }})
  const {origin,endPoint,lane}=geometry.attributes
  const mesh=new T.Mesh(geometry,fxMaterial({
    uniforms:{prism:{value:color}},vertex,fragment,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true
  }))
  mesh.name='Shard threads'
  mesh.frustumCulled=false
  mesh.renderOrder=7
  parent.add(mesh)
  let n=0
  function strand(a,b,width,gain,mode,from=0,to=1){
    if(n===limit||gain<.003)return
    origin.setXYZW(n,a.x,a.y,a.z,width)
    endPoint.setXYZW(n,b.x,b.y,b.z,gain)
    lane.setXYZ(n++,mode,from,to)
  }
  function flush(){
    geometry.instanceCount=n
    mesh.visible=n>0
    uploadPrefix(origin,n)
    uploadPrefix(endPoint,n)
    uploadPrefix(lane,n)
    n=0
  }
  return {strand,flush}
}
