import * as T from 'three'
import {ordnanceTypes} from './discharge.js'

// Idle rounds have coincident endpoints and zero-sized trails. Submit a
// short, valid path so the fragment shader is exercised too. Values are
// borrowed only for this draw, never for a simulation tick.
function pose(u,backup){
  const set=(key,value)=>{
    if(!u[key])return
    backup.set(u[key],u[key].value)
    u[key].value=value
  }
  const x=new T.Vector3(1,0,0),y=new T.Vector3(0,1,0),z=new T.Vector3(0,0,1)
  set('age',u.travel?-.42*u.travel.value:.13)
  set('since',.14)
  set('across',x)
  set('upward',y)
  set('outward',z)
  set('site',z)
  set('tangent',x)
  set('bitangent',y)
  set('side',z)
  set('up',y)
  if(u.shockNormals)set('shockNormals',u.shockNormals.value.map(()=>z))
  if(u.releases){
    const start=new T.Vector3(-1.6,0,0),end=new T.Vector3(1.6,0,0)
    set('launch',start)
    set('releases',u.releases.value.map(()=>start))
    set('intercepts',u.intercepts.value.map(()=>end))
  }
}

// SwiftShader can defer compiling the draw pipeline past compileAsync.
// Spread one real draw per program over the quiet parts of the trip.
export function firstDraw(renderer,quality,scene?,root?,units?){
  if(quality.level!=='eco'&&quality.level!=='low')return
  const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
  if(!info||!/swiftshader/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))return
  // The opening exchange uses shield contacts, missiles and batteries
  // able to reach nearly as far as the longest weapon in this formation.
  const queue=new Map()
  const guns=units.flatMap(unit=>unit.spec.loadout)
  const reach=Math.max(...guns.map(gun=>gun.range))*.85
  const long=new Set(guns.filter(gun=>gun.range>=reach).map(gun=>ordnanceTypes.get(gun.fx).variant))
  const collect=mesh=>{
    if(!mesh.isMesh||!mesh.material.isShaderMaterial)return
    const u=mesh.material.uniforms
    if(u.shape&&!u.departure&&!long.has(u.shape.value))return
    const key=renderer.properties.get(mesh.material).currentProgram??mesh.material
    if(!queue.has(key))queue.set(key,mesh)
  }
  root.getObjectByName('Starfield ordnance')?.traverse(collect)
  root.getObjectByName('Ion spray and incandescent fragments')?.traverse(collect)
  if(!queue.size)return
  const list=Array.from(queue.values())
  // Preserve the main pass light counts and output format. The normal
  // scene clears the tiny viewport before the browser presents the frame.
  const probe=new T.Scene(),viewport=new T.Vector4()
  for(const light of scene.children)if(light.isLight)probe.add(light.clone(false))
  const proxy=new T.Mesh(list[0].geometry,list[0].material)
  proxy.frustumCulled=false
  probe.add(proxy)
  let step=0,index=0
  const backup=new Map()
  return (camera,intro,battle)=>{
    if(quality.level!=='eco'&&quality.level!=='low')return false
    if(!intro&&!(battle.approach>0))return false
    // Leave the jump exit and first visible approach frames to the fleet.
    if(intro<=.85&&battle.time<=.6)return true
    if(++step<9||step%4)return true
    const mesh=list[index++]
    proxy.geometry=mesh.geometry
    proxy.material=mesh.material
    proxy.quaternion.copy(camera.quaternion)
    proxy.position.set(0,0,-4).applyQuaternion(camera.quaternion).add(camera.position)
    const clear=renderer.autoClear
    const count=proxy.geometry.instanceCount
    renderer.getViewport(viewport)
    try{
      if(count===0)proxy.geometry.instanceCount=1
      pose(mesh.material.uniforms,backup)
      renderer.autoClear=false
      renderer.setViewport(0,0,64,64)
      renderer.render(probe,camera)
    }finally{
      if(count===0)proxy.geometry.instanceCount=0
      for(const [cell,value] of backup)cell.value=value
      backup.clear()
      renderer.setViewport(viewport)
      renderer.autoClear=clear
    }
    return index<list.length
  }
}
