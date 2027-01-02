import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {smooth} from '../../combat/math.js'

// The gold edge, the fire and the trail all follow the same curved blade.
export const edgeX=u=>-.09+1.12*u-.22*u*u
export const edgeZ=u=>.94+.2*u-.38*u*u

const rows=22,columns=15,lifetime=.215
const interval=lifetime/(rows-2)
const stride=columns*3

// Keep a short world-space history. A delayed frame shortens the visible
// ribbon instead of stretching it across a teleport or a new encounter.
export function createScytheWake(parent){
  const vertices=new Float32Array(rows*stride)
  const stamps=new Float64Array(rows)
  const uv=new Float32Array(rows*columns*2),indices=[]
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
    const n=j*columns+i
    uv[2*n]=i/(columns-1)
    if(i&&j)indices.push(n-columns-1,n-columns,n,n-columns-1,n,n-1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2).setUsage(T.DynamicDrawUsage))
  geo.setIndex(indices)
  const uniforms={time:{value:0},energy:{value:0}}
  const mat=fxMaterial({
    uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
    vertex:`
      uniform float time,energy;
      varying vec2 trail;
      void main(){
        trail=uv;
        float age=uv.y;
        float wave=sin(uv.x*12.-time*9.+age*4.)+.4*cos(uv.x*28.-time*14.);
        vec3 p=position;
        p.y+=age*(.13+.29*energy)*(.87+.25*wave);
        p.xz+=age*age*vec2(.042*wave,.034*sin(uv.x*17.+time*9.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragment:`
      uniform float time,energy;
      varying vec2 trail;
      void main(){
        float fade=1.-smoothstep(.0,1.,trail.y);
        float heat=.66+.18*sin(trail.x*17.-time*7.+trail.y*4.)+.14*sin(time*11.+31.*trail.x);
        float edge=smoothstep(.0,.13,trail.x)*(1.-smoothstep(.88,1.,trail.x));
        vec3 color=mix(vec3(1.,.026,.004),vec3(2.8,.83,.08),pow(fade,5.));
        gl_FragColor=vec4(color,fade*heat*edge*energy);
      }`
  })
  mat.forceSinglePass=true
  const mesh=new T.Mesh(geo,mat)
  mesh.name='Scythe wake'
  mesh.frustumCulled=false
  mesh.visible=false
  mesh.renderOrder=5
  parent.add(mesh)
  const vertex=new T.Vector3()
  let owner,hilt,last=-1,commit=-1,used=0
  return (actor,time,lod,arrival?)=>{
    const gesture=actor?.userData.countGesture
    const strength=gesture?.energy||0
    const reveal=arrival?smooth((arrival.shot-1.05)/.6)*(1-smooth((arrival.shot-3.1)/.47)):0
    mesh.visible=false
    if(!actor||!reveal&&(!lod||strength<.02)){
      used=0
      return
    }
    if(owner!==actor){
      owner=actor
      hilt=actor.getObjectByName('weapon_hilt')
      used=0
    }
    const dt=time-last
    if(dt<0||dt>lifetime)used=0
    // Decouple the sampling rate from the display. The first row always
    // tracks the blade, even when no historical sample is due yet.
    if(!used){
      used=1
      commit=time
    }else if(time-commit>=interval){
      const count=Math.min(rows-1,used)
      vertices.copyWithin(stride,0,count*stride)
      stamps.copyWithin(1,0,count)
      used=count+1
      commit=time
    }
    stamps[0]=last=time
    while(used>2&&time-stamps[used-2]>=lifetime)used--
    hilt.updateWorldMatrix(true,false)
    for(let i=0;i<columns;i++){
      const u=i/(columns-1)
      vertex.set(edgeX(u),0,edgeZ(u)).applyMatrix4(hilt.matrixWorld)
      vertex.toArray(vertices,i*3)
    }
    if(used<2)return
    for(let j=1;j<used;j++){
      const age=Math.min(1,(time-stamps[j])/lifetime)
      for(let i=0;i<columns;i++)uv[2*(j*columns+i)+1]=age
    }
    geo.attributes.position.needsUpdate=geo.attributes.uv.needsUpdate=true
    geo.setDrawRange(0,(used-1)*(columns-1)*6)
    uniforms.time.value=time
    uniforms.energy.value=.6*reveal+.97*strength+.78*gesture.cut
    mesh.visible=true
  }
}
