import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {mulberry32} from '../core/rng.js'
import {noiseVolume} from '../core/volume.js'
import {skySystems} from './sky.js'
import {solarVertex,photosphere,bodyVertex,globe} from './orreryShaders.js'

// The chart and flight horizon share the same poles, air and rings.
const spin=[.068,.091,.041,.055,.074,.103,.048,.087]
const planets=skySystems.map(([,,,,air,,tilt,opening],i)=>({
  c:Math.cos(tilt),s:Math.sin(tilt),opening,speed:spin[i],air:new T.Color(air)
}))
const capacity=planets.length+1

function discs(){
  const geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  geometry.setIndex([0,1,2,0,2,3])
  for(const name of ['body','axis','sky']){
    const attribute=new T.InstancedBufferAttribute(new Float32Array(4*capacity),4)
    if(name==='body')attribute.setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(name,attribute)
  }
  return geometry
}

function visible(disc){
  return disc&&disc.r>0&&Number.isFinite(disc.x+disc.y+disc.r)
}

export function orrery(scene,quality){
  const root=new T.Group()
  root.name='Starfield orrery'
  root.visible=false
  scene.add(root)
  const grain=noiseVolume({T,jumpRng:mulberry32})
  const view=new T.Vector2(),sun=new T.Vector3(),clock={value:0},detail={value:1}
  const uniforms={viewSize:{value:view},star:{value:sun},clock,detail,grain:{value:grain}}
  function layer(name,geometry,vertex,fragment,order){
    const material=fxMaterial({uniforms,vertex,fragment,transparent:true,depthTest:false,depthWrite:false})
    const mesh=new T.Mesh(geometry,material)
    mesh.name=name
    mesh.frustumCulled=false
    mesh.renderOrder=order
    root.add(mesh)
    return mesh
  }
  const fire=layer('Solar photosphere',new T.PlaneGeometry(2,2),solarVertex,photosphere,810)
  const spheres=layer('Rotating worlds',discs(),bodyVertex,globe,811)
  const {body,axis,sky}=spheres.geometry.attributes
  let disposed=false,count=0,changed=false
  function place(disc,id,portrait){
    const world=planets[id]
    if(!world||!visible(disc))return
    // Ordinarily only the centres move. Keep the two climate buffers
    // resident until selection or a hidden planet changes the instance order.
    if(!axis.getW(count)||body.getW(count)!==id||sky.getW(count)!==portrait){
      const {c,s,opening,speed,air}=world
      axis.setXYZW(count,c,s,opening,speed)
      sky.setXYZW(count,air.r,air.g,air.b,portrait)
      changed=true
    }
    body.setXYZW(count++,disc.x,disc.y,disc.r,id)
  }
  function draw(frame,width,height,time){
    if(disposed)return
    root.visible=!!(visible(frame?.sun)&&width>0&&height>0)
    if(!root.visible)return
    view.set(width,height)
    sun.set(frame.sun.x,frame.sun.y,frame.sun.r)
    clock.value=Number.isFinite(time)?time:0
    detail.value=quality?.density??1
    count=0
    changed=false
    for(let i=0;i<planets.length;i++)place(frame.bodies?.[i],i,0)
    place(frame.portrait,frame.selected,1)
    spheres.visible=count>0
    spheres.geometry.instanceCount=count
    if(count)body.needsUpdate=true
    if(changed)axis.needsUpdate=sky.needsUpdate=true
  }
  function dispose(){
    if(disposed)return
    disposed=true
    root.removeFromParent()
    for(const mesh of [fire,spheres]){
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    grain.dispose()
  }
  return {draw,dispose}
}
