import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {instancedPlane} from '../../core/geometry/instanced.js'
import {uploadPrefix} from '../../combat/uploads.js'
import {MAX_ENEMY_ORBS,MAX_FIRE_ORBS,ORB_HEIGHT} from './limits.js'

// Keep every distant projectile visible in one draw. The billboard follows
// the view-space trajectory, including a foreshortened trail into the camera.
const vertex=`
  attribute vec4 center,flight;
  varying vec2 local;
  varying float tail,hostile,phase;
  void main(){
    vec4 head=modelViewMatrix*vec4(center.xyz,1.);
    vec3 travel=mat3(modelViewMatrix)*vec3(flight.x,0.,flight.y)*flight.z;
    float reach=length(travel.xy);
    vec2 dir=reach>.0001?travel.xy/reach:vec2(1.,0.);
    tail=reach/center.w;
    hostile=flight.w;
    phase=atan(dir.y,dir.x)*.91;
    local=vec2(mix(-1.85-tail,1.85,uv.x),position.y*1.85);
    head.xy+=(dir*local.x+vec2(-dir.y,dir.x)*local.y)*center.w;
    head.z-=travel.z*clamp(-local.x/max(.001,tail),0.,1.);
    gl_Position=projectionMatrix*head;
  }`

const fragment=`
  uniform vec3 fire[3],curse[3];
  uniform float clock;
  varying vec2 local;
  varying float tail,hostile,phase;
  void main(){
    float age=clamp(-local.x/max(.001,tail),0.,1.);
    float n=noise(vec2(local.x*1.9+clock*7.,local.y*2.7-clock)+phase);
    float d=length(local);
    float head=1.-smoothstep(.72,1.26,d+.3*(n-.5));
    float ring=exp(-abs(d-1.11+.18*(n-.5))*14.);
    float taper=(1.-age)*smoothstep(0.,.9,-local.x);
    float wake=abs(local.y-.39*(n-.5)*age)/(.1+taper);
    float trail=taper*(1.-smoothstep(.08,.75+n*.56,wake));
    float flame=head*(.24+n*.94)+trail*(.51+.61*n)+ring*.52;
    vec3 core=mix(fire[2],curse[2],hostile);
    vec3 edge=mix(fire[1],curse[1],hostile);
    vec3 body=mix(fire[0],curse[0],hostile);
    vec3 color=mix(body,edge,smoothstep(.42,.88,flame));
    color+=core*(smoothstep(.91,1.27,flame)+ring*.26);
    gl_FragColor=vec4(color,clamp(head+trail+ring*.64,0.,1.));
  }`

export function createOrbBatch(parent,fire,curse){
  const capacity=MAX_FIRE_ORBS+MAX_ENEMY_ORBS
  const geometry=instancedPlane({count:0,attributes:{
    center:[new Float32Array(4*capacity),4,true],
    flight:[new Float32Array(4*capacity),4,true]
  }})
  const {center,flight}=geometry.attributes
  const clock={value:0}
  const material=fxMaterial({
    vertex,fragment,fragmentChunks:['hash21_a','noise2d'],depthWrite:false,transparent:true,
    uniforms:{clock,fire:{value:fire.slice(1,4)},curse:{value:curse.slice(1,4)}}
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Distant orbs'
  mesh.frustumCulled=mesh.visible=false
  mesh.renderOrder=4
  parent.add(mesh)
  let count=0
  function push(orb,hostile){
    center.setXYZW(count,orb.x,orb.y??ORB_HEIGHT,orb.z,orb.radius)
    flight.setXYZW(count,orb.vx,orb.vz,Math.min(.31,orb.age),Number(hostile))
    count++
  }
  function flush(t){
    mesh.visible=count>0
    clock.value=t
    uploadPrefix(center,count)
    uploadPrefix(flight,count)
    geometry.instanceCount=count
    count=0
  }
  return {push,flush}
}
