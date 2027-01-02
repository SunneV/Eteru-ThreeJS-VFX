import {studyArea} from './framing.js'
import {Group,PerspectiveCamera,Scene,Vector2,WebGLRenderer} from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {disposeTree} from '../../src/core/dispose.js'
import {plantFor} from '../../src/packs/grove/variants.js'
import {growPlant} from '../../src/packs/grove/plant.js'

// Use the same plant and wind clock as Creative Studio. The canvas is
// transparent so the study can be placed on dark or light paper.
export function study(canvas,orbit=canvas){
  const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
  const scene=new Scene(),camera=new PerspectiveCamera(35,1,.04,1024)
  const controls=new OrbitControls(camera,orbit)
  controls.enablePan=false
  controls.minPolarAngle=.016
  controls.maxPolarAngle=Math.PI-.016
  controls.enableDamping=true
  controls.dampingFactor=.11
  controls.rotateSpeed=.64
  controls.autoRotateSpeed=.78
  const mouse=new Vector2()
  let winter,cover=0
  let fit,target,homePitch,group,plant,tick,distance=1,dirty=true,windStrength=2.4
  function aim(e){
    if(!group)return
    if(!e||!e.shiftKey||e.buttons||e.pointerType==='touch'||(e.target!==canvas&&e.target!==winter?.canvas)){group.userData.aimRay(camera,null);return}
    const rect=e.target.getBoundingClientRect()
    mouse.set((e.clientX-rect.x)/rect.width*2-1,1-(e.clientY-rect.y)/rect.height*2)
    group.userData.aimRay(camera,mouse)
  }
  const release=()=>aim(null)
  const lift=e=>{if(e.key==='Shift')release()}
  window.addEventListener('keyup',lift)
  orbit.addEventListener('pointermove',aim)
  orbit.addEventListener('pointerleave',release)
  orbit.addEventListener('pointerdown',release)
  controls.addEventListener('change',()=>{dirty=true})
  function frame(home){
    if(!plant)return
    const zoom=home?1:camera.position.distanceTo(controls.target)/distance
    const az=home?.14:controls.getAzimuthalAngle(),el=home?Math.PI*.5-homePitch:controls.getPolarAngle()
    distance=fit(az,el,camera,windStrength)
    controls.target.fromArray(target)
    controls.minDistance=distance*.18
    controls.maxDistance=distance*2.7
    camera.position.setFromSphericalCoords(distance*zoom,el,az).add(controls.target)
    camera.lookAt(controls.target)
    controls.update()
    dirty=true
  }
  function resize(w,h,dpr=1,comparison=null){
    if(w<=0||h<=0)return
    renderer.setPixelRatio(dpr)
    renderer.setSize(w,h,false)
    if(winter&&winter.canvas!==comparison){
      winter.canvas.width=winter.canvas.height=0
      winter=null
      group?.userData.snowCover?.(cover)
    }
    if(comparison){
      comparison.width=canvas.width
      comparison.height=canvas.height
      winter=comparison.getContext('2d')
      winter.globalCompositeOperation='copy'
    }
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    frame(false)
  }
  function open({variant,seed,stage=1,lod=0,snow=0,natural=0,ribbons=.65,detail=0},home=true){
    const next=new Group(),value=plantFor(variant,seed,stage)
    const update=growPlant(next,value,{seed,colors:value.colors,density:1,lod,naturalLight:natural,
      snowLoad:snow,windRibbons:ribbons,paperGrain:.9,touchResponse:.6})
    if(group)disposeTree(group)
    group=next;plant=value;tick=update;cover=snow
    scene.add(group)
    // Keep snow and depth visibility intact while exposing the woody skeleton.
    for(const mesh of group.children){
      if(['Wood','Cliff'].includes(mesh.name))mesh.layers.enable(1)
    }
    focus(detail,home)
    return {width:plant.extent[0]*2,height:plant.extent[1]}
  }
  function focus(detail,home=true){
    camera.layers.set(detail===4&&plant.garden?1:0)
    const frameArea=studyArea(plant,detail)
    homePitch=frameArea.pitch
    fit=frameArea.fit
    target=frameArea.target
    frame(home)
  }
  function draw(time,wind=2.4,force=true){
    controls.update()
    if(wind!==windStrength){windStrength=wind;dirty=true}
    if(fit&&dirty){
      const next=fit(controls.getAzimuthalAngle(),controls.getPolarAngle(),camera,windStrength)
      if(Math.abs(next-distance)>1e-5){
        camera.position.sub(controls.target).multiplyScalar(next/distance).add(controls.target)
        controls.minDistance=next*.18
        controls.maxDistance=next*2.7
        distance=next
      }
    }
    if(!group||(!force&&!dirty))return false
    tick(time,wind,0)
    // The pair is one specimen. Take the snowy view first, then render
    // the same pose without load. At zero snow both panes share one frame.
    if(winter&&cover)group.userData.snowCover(cover)
    renderer.render(scene,camera)
    if(winter){
      winter.drawImage(canvas,0,0)
      if(cover){
        group.userData.snowCover(0)
        renderer.render(scene,camera)
      }
    }
    dirty=false
    return true
  }
  function snow(value){
    cover=value
    group.userData.snowCover?.(value)
    dirty=true
  }
  function turn(yaw,pitch=.136,zoom=1){
    distance=fit(yaw,Math.PI*.5-pitch,camera,windStrength)
    controls.minDistance=distance*.18
    controls.maxDistance=distance*2.7
    camera.position.setFromSphericalCoords(distance*zoom,Math.PI*.5-pitch,yaw).add(controls.target)
    camera.lookAt(controls.target)
    controls.update()
    dirty=true
  }
  function dispose(){
    if(group)disposeTree(group)
    window.removeEventListener('keyup',lift)
    orbit.removeEventListener('pointermove',aim)
    orbit.removeEventListener('pointerleave',release)
    orbit.removeEventListener('pointerdown',release)
    controls.dispose()
    renderer.dispose()
  }
  return {open,resize,draw,turn,focus,snow,reset:()=>frame(true),controls,dispose,
    get info(){return renderer.info},get model(){return group}}
}
