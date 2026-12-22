import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {instancedPlane} from '../../core/geometry/instanced.js'
import {sat} from '../../combat/math.js'
import {uploadChanged,uploadPrefix} from '../../combat/uploads.js'
import {MAX_ENEMIES} from '../arena.js'

// Sizes follow perspective within a readable range. Deriving the aspect from
// projection also works in resized film buffers and in off-screen previews.
const vertex=`
  attribute vec4 anchor,health;
  attribute float ward;
  varying vec2 coord;
  varying vec4 info;
  varying float rank,guard;
  void main(){
    vec4 clip=projectionMatrix*modelViewMatrix*vec4(anchor.xyz,1.);
    float aspect=projectionMatrix[0][0]/projectionMatrix[1][1];
    float scale=projectionMatrix[1][1]/max(.1,clip.w);
    rank=anchor.w;
    vec2 halfSize=vec2(clamp(.27*scale,.035,.075)*aspect*(1.+rank*.7),
                       clamp(.042*scale,.0078,.012)*(1.+rank*.26));
    guard=ward;
    if(ward>0.)halfSize.y*=1.68;
    coord=position.xy;
    info=health;
    clip.xy+=halfSize*clip.w*coord;
    gl_Position=clip;
  }`
const fragment=`
  varying vec2 coord;
  varying vec4 info;
  varying float rank,guard;
  void main(){
    float elite=min(1.,rank);
    float yLocal=guard>0.?coord.y*1.68+.62:coord.y;
    float x=coord.x*.5+.5,y=abs(yLocal);
    float cap=abs(coord.x)+y*mix(.082,.043,elite);
    float outline=max(cap,y);
    float alpha=1.-smoothstep(.955,1.02,outline);
    vec3 base=vec3(.007,.009,.021);
    vec3 color=mix(vec3(.92,.053,.107),vec3(1.,.51,.06),elite);
    color=mix(color,vec3(1.,.065,.375),max(0.,rank-1.));
    color=mix(color,vec3(.36,.88,1.),info.w);
    float fill=clamp((x-.036)/.928,0.,1.);
    float width=max(.003,.72*fwidth(fill));
    float hp=1.-smoothstep(info.x-width,info.x+width,fill);
    float trail=1.-smoothstep(info.y-width,info.y+width,fill);
    vec3 inside=mix(vec3(.11,.027,.046),vec3(1.,.72,.38),trail);
    inside=mix(inside,color*(1.12-.32*coord.y)+info.z*.67,hp);
    float tip=1.-smoothstep(.0,width,abs(fill-info.x));
    inside+=vec3(.52,.46,.31)*tip;
    float inset=1.-smoothstep(.925,.958,max(cap,y*1.52));
    vec3 beam=mix(base,inside,inset);
    float corners=smoothstep(.845,.9,abs(coord.x))*step(y,.46);
    beam+=elite*corners*vec3(.52,.29,.12);
    if(guard>0.&&yLocal>.91){
      float z=abs(yLocal-1.54);
      float rim=abs(coord.x)+z*.09;
      float shine=1.-smoothstep(guard-width,guard+width,fill);
      beam=mix(base,mix(vec3(.08,.053,.16),vec3(.47,.49,1.37),shine),
        (1.-smoothstep(.38,.51,z))*(1.-smoothstep(.92,.98,rim)));
      alpha=1.-smoothstep(.58,.73,z);
    }
    gl_FragColor=vec4(beam,alpha);
  }`

export function createHealthBars(root){
  const geometry=instancedPlane({count:0,attributes:{
    anchor:[new Float32Array(4*MAX_ENEMIES),4,true],
    ward:[new Float32Array(MAX_ENEMIES),1,true],
    health:[new Float32Array(4*MAX_ENEMIES),4,true]
  }})
  const {anchor,health,ward}=geometry.attributes
  const mesh=new T.Mesh(geometry,fxMaterial({vertex,fragment,transparent:true,depthWrite:false,depthTest:false}))
  mesh.name='Enemy vitality'
  mesh.userData.warmBatch=true
  mesh.visible=mesh.frustumCulled=false
  mesh.renderOrder=90
  root.add(mesh)
  let count=0
  function put(e,y){
    const max=Math.max(1,e.maxHp??e.hp)
    const hp=sat(e.hp/max),trail=sat((e.hpTrail??e.hp)/max)
    anchor.setXYZW(count,e.x,y,e.z,e.isBoss?2:e.isElite?1:0)
    ward.setX(count,e.ward>0?e.ward/e.wardMax:0)
    health.setXYZW(count++,hp,Math.max(hp,trail),sat((e.flash||0)*6),e.chain?1:0)
  }
  function flush(){
    mesh.visible=count>0
    geometry.instanceCount=count
    uploadPrefix(anchor,count)
    uploadChanged(health,count)
    uploadChanged(ward,count)
    count=0
  }
  return {put,flush}
}
