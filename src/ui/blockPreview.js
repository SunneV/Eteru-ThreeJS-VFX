import * as T from 'three'
import {createComposition} from '../core/compose.js'
import {BLOCK_BY_ID} from '../blocks/catalog.js'
import {createBlockLayer} from '../catalog/creativeConvert.js'
import {byId} from '../catalog/collection.js'
import {ensureKinds,lookOf} from '../core/registry.js'
import {stateFor} from '../core/document/state.js'
import {createVFX} from '../engine/engine.js'
import {frameAt} from '../engine/storyboard.js'

const cards='[data-cr^="addBlock:"],[data-cr^="addPreset:"],[data-cr^="addPart:"]'
const shots={
  'blk-angelic-strike':[18,4.6,.431],
  'blk-cloud-parting-blast':[42,8],'blk-butterfly-flower':[1.55,.47,.65],
  'blk-ribbon-slash':[4.9,1.1,.56],'blk-arc-lightning':[10,2.1],
  'blk-motion-trail':[4.6,1.1],'blk-ember-stream':[4,1.1],
  'blk-homing-ribbons':[11,2.4],'blk-spark-burst':[5,1.65,.18],
  'blk-water-serpent':[12,2.3],'blk-twin-vortex':[13,2.1],
  'blk-solar-lensing':[7,2],'blk-inferno-plume':[12,2.5],
  'blk-vortex-singularity':[6,1.6],'blk-ferro-crucible':[5,1.3],
  'blk-aether-loom':[6,1.45],'blk-crystal-vein':[9,1.6]
}

// One isolated, low-resolution stage for the entire shelf. Keep the last
// frame when the pointer leaves the list and stop submitting work.
export function blockPreview(shelf,palette,lookup){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,2,.05,160)
  const grid=new T.GridHelper(40,40,0x446063,0x213035)
  const sun=new T.DirectionalLight(0xffeed4,1.8)
  sun.position.set(3,6,2)
  grid.position.y=-.04
  scene.add(grid,sun,new T.HemisphereLight(0xc9e2ff,0x434956,1))
  scene.background=new T.Color(0x0b161d)
  let renderer,fx,id,raf,timer,origin,last=0,host,version=0,previewRate=1
  function stop(){
    version++
    clearTimeout(timer)
    if(raf!=null)cancelAnimationFrame(raf)
    raf=null
  }
  function release(){
    stop()
    fx?.group.removeFromParent()
    fx?.dispose()
    fx=null
  }
  function render(time){
    fx.update(time)
    const pose=fx.group.userData.blockCamera?.(camera.aspect)
    if(pose){
      camera.position.fromArray(pose.eye)
      camera.lookAt(...pose.aim)
      if(pose.roll)camera.rotateZ(T.MathUtils.degToRad(pose.roll))
      camera.fov=pose.fov
      camera.updateProjectionMatrix()
    }
    const post=fx.getPostFx?.()
    scene.background.set(0x0b161d)
    if(post?.whiteout)scene.background.lerp(new T.Color(0xffffff),post.whiteout)
    renderer.render(scene,camera)
  }
  function animate(ms){
    if(!fx||!host?.isConnected||shelf.hidden||!host.offsetHeight)return
    if(ms-last>=41){
      last=ms
      render(((ms-origin)*.001*previewRate)%fx.duration)
    }
    raf=requestAnimationFrame(animate)
  }
  async function show(action,play){
    const [type,key]=action.split(':')
    const part=type==='addPart'?lookup?.(key):null
    const block=BLOCK_BY_ID[part?.blockId??key],preset=byId.get(part?.presetId??+key)
    if(!(block||preset)||!host?.offsetHeight)return
    release()
    const request=version
    id=action
    host.dataset.block=key
    host.querySelector('b').textContent=part?.name??preset?.short??block.name
    host.querySelector('span').textContent=preset?'#'+preset.id:block.duration+' s'
    try{
      if(preset){
        await ensureKinds([preset.kind,...(preset.mods??[])])
        if(request!==version)return
      }
      if(!renderer){
        renderer=new T.WebGLRenderer({antialias:true,alpha:false})
        renderer.setSize(400,200,false)
      }
      host.prepend(renderer.domElement)
      let t
      camera.fov=36
      if(part){
        const layer=structuredClone(part.layer)
        if(block&&palette())layer.effect.palette=palette()
        fx=createComposition({level:'composition',layers:[layer],duration:part.duration},{lod:0,style:'cinematic'})
      }
      if(preset){
        const s={...stateFor(preset),lod:1}
        if(!part)fx=createVFX(s)
        t=Math.min(fx.duration*.96,preset.previewAt??fx.duration*(preset.cine?.hit??.42))
        const shot=frameAt(s,t)
        if(shot){
          camera.position.fromArray(shot.eye)
          camera.lookAt(...shot.aim)
          camera.fov=shot.lens
        }else if(lookOf(s).close){
          camera.position.set(0,7.3,5.4)
          camera.lookAt(0,.5,0)
        }else{
          camera.position.set(1.3,4.52,12)
          camera.lookAt(0,2.25,0)
        }
      }else{
        if(!part){
          const layer=createBlockLayer(key,{duration:block.duration,palette:palette()})
          fx=createComposition(layer.effect,{lod:1,style:'cinematic'})
        }
        const [d,center,cue]=shots[block.id]??[block.scale==='epic'?10:block.scale==='small'?4.2:7,1.15]
        camera.position.set(d*.31,center+d*.4,d)
        camera.lookAt(0,center,0)
        t=fx.duration*(cue??block.params.peakAt?.default??.34)
      }
      camera.updateProjectionMatrix()
      scene.add(fx.group)
      render(t)
      // Short-lived sparks and flares need time to read at thumbnail scale.
      previewRate=part?Math.min(1,fx.duration/2.5):1
      origin=performance.now()-t*1000/previewRate
      if(play)raf=requestAnimationFrame(animate)
    }catch(error){
      if(request!==version)return
      release()
      renderer?.domElement.remove()
      host.querySelector('span').textContent='Unavailable'
      console.warn('Block preview',key,error)
    }
  }
  function pick(e){
    const card=e.target.closest(cards)
    if(!card||card.contains(e.relatedTarget))return
    const key=card.dataset.cr
    stop()
    timer=setTimeout(()=>show(key,true),85)
  }
  for(const name of ['pointerover','focusin'])shelf.addEventListener(name,pick)
  for(const name of ['pointerleave','dragstart','focusout'])shelf.addEventListener(name,stop)
  return {
    mount(){
      stop()
      host=shelf.querySelector('.crSample')
      if(!host||shelf.hidden){release();return}
      const first=shelf.querySelector(cards)
      const key=id&&shelf.querySelector('[data-cr="'+id+'"]')?id:first?.dataset.cr
      host.hidden=!key
      if(key)timer=setTimeout(()=>show(key,false),110)
    },
    release,
    dispose(){
      release()
      grid.geometry.dispose()
      grid.material.dispose()
      renderer?.dispose()
    }
  }
}
