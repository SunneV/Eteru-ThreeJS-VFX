import * as T from 'three'
import {realmShader} from '../../shared/realm.js'
import {fxMaterial} from '../../core/material.js'
import {disposeTree} from '../../core/dispose.js'

function horizon(parent,clock,shift){
  const sky=fxMaterial({
    uniforms:{clock,shift,realmCode:{value:2},realmDepth:{value:1.04}},
    vertex:`varying vec2 screen;
      void main(){
        screen=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragment:`${realmShader(2)}
      uniform float clock;
      uniform vec2 shift;
      varying vec2 screen;
      void main(){
        vec2 q=screen*vec2(1.63,1.34);
        vec3 col=otherWorld(q,shift,clock,vec3(.044,.018,.17),vec3(.92,.043,.19),vec3(1.,.51,.13));
        gl_FragColor=vec4(.71*col/(.76+.41*col)+vec3(.032,.002,.016),1.);
      }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(72,59),sky)
  mesh.position.set(0,4,-33)
  parent.add(mesh)
}

// A rising bridge, basalt pillars and double arches supply real occlusion
// and parallax between the Count, the aperture and the distant citadel.
function causeway(parent){
  const blocks=new T.BoxGeometry()
  // Keep the glowing stone edges bright while giving the jambs and each
  // stair a visibly darker return face at oblique camera angles.
  const normals=blocks.attributes.normal,faces=new Float32Array(normals.count*3)
  for(let i=0;i<normals.count;i++){
    const light=.56+.57*normals.getY(i)+.29*normals.getZ(i)
    faces[i*3]=Math.max(.24,light)
    faces[i*3+1]=Math.max(.16,light*.93)
    faces[i*3+2]=Math.max(.31,light)
  }
  blocks.setAttribute('color',new T.BufferAttribute(faces,3))
  const stone=new T.InstancedMesh(blocks,new T.MeshBasicMaterial({vertexColors:true}),224)
  const pose=new T.Object3D(),color=new T.Color()
  stone.count=0
  function block(x,y,z,w,h,d,c,rotation=0){
    pose.position.set(x,y,z)
    pose.rotation.z=rotation
    pose.scale.set(w,h,d)
    pose.updateMatrix()
    stone.setMatrixAt(stone.count,pose.matrix)
    stone.setColorAt(stone.count++,color.set(c))
  }
  for(let i=0;i<14;i++){
    block(0,-.183+.061*i,-.69-i*1.35,4.7,.32,1.32,i%2?0x331933:0x41213a)
    block(0,-.012+.061*i,-.08-i*1.35,4.55,.026,.057,0xff682d)
    for(const s of [-1,1]){
      block(2.12*s,.09+.061*i,-.69-i*1.35,.27,.25,1.31,0x542441)
      block(1.91*s,.006+.061*i,-.69-i*1.35,.037,.026,1.19,0xffb345)
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const x=s*(2.76+i*.61),z=-2.56-3.85*i
      block(x,3.8,z,.74,8.6,.65,0x211228)
      block(x,.55,z,1.02,1.42,.97,0x47172d)
      block(x,1.25,z,1.1,.14,1.05,0xff8732)
      block(x-.38*s,3.7,z,.066,4.8,.26,0xfa3f21)
      block(x-.67*s,5.75,z,.48,3.82,.64,0x3e1424,.62*s)
      block(x-.86*s,5.62,z,.086,3.64,.42,0xff713b,.62*s)
      block(x-.11*s,3.8,z+.35,.31,4.7,.095,0x6a2840)
      block(x-.11*s,3.8,z+.413,.045,4.38,.047,0xfd982e)
      block(x-.66*s,3.13,z,.44,.44,.44,0xff9f40,.785)
      block(x-.66*s,3.13,z+.198,.27,.27,.136,0x530d31,.785)
    }
  }
  stone.name='Causeway to the Sunken City'
  parent.add(stone)
}

export function createRealm(){
  const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true})
  const scene=new T.Scene(),vault=new T.Group()
  const clock={value:0},shift={value:new T.Vector2()},size=new T.Vector2()
  const sun=new T.DirectionalLight(0xff9061,2.1)
  sun.position.set(3,5,4)
  scene.background=new T.Color(0x190921)
  scene.add(vault,sun,new T.HemisphereLight(0xffda92,0xbf4264,1.57))
  horizon(vault,clock,shift)
  causeway(vault)
  function draw(renderer,camera,c,boss,wings,lod){
    renderer.getDrawingBufferSize(size)
    const ratio=Math.min(1,[520,936,1480][lod]/size.x,[512,720,1080][lod]/size.y)
    target.setSize(Math.max(1,Math.round(size.x*ratio)),Math.max(1,Math.round(size.y*ratio)))
    const prior=renderer.getRenderTarget()
    const actors=boss?.parent,stage=wings.parent
    vault.rotation.y=c.yaw
    vault.position.set(c.x,0,c.z)
    const x=camera.position.x-c.x,z=camera.position.z-c.z
    shift.value.set((x*c.dz-z*c.dx)*.093,(camera.position.y-2.4)*.068)
    clock.value=c.age
    // Draw the same articulated model through the gate. When a limb
    // crosses its plane, main-pass depth testing takes over per fragment.
    try{
      if(actors)scene.add(boss,wings)
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
    }finally{
      renderer.setRenderTarget(prior)
      if(actors){
        actors.add(boss)
        stage.add(wings)
        if(c.depth< -1.96)boss.visible=wings.visible=false
      }
    }
  }
  function prepare(renderer,camera,sample,wings){
    const prior=renderer.getRenderTarget()
    try{
      renderer.setRenderTarget(target)
      renderer.compile(scene,camera)
      renderer.compile(sample,camera,scene)
      // The portal's offscreen target has its own output transform.
      // Warm the three wing, fire and scythe variants before the reveal.
      renderer.compile(wings,camera,scene)
    }finally{
      renderer.setRenderTarget(prior)
    }
  }
  return {draw,prepare,texture:target.texture,dispose(){target.dispose();disposeTree(scene)}}
}
