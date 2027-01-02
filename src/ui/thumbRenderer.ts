import * as T from 'three'
import {lookOf} from '../core/registry.js'
import {reactions} from '../core/reactionSettings.js'
import {previewState,framePreview} from './previewCamera.js'
import {createVFX,windAt} from '../engine/engine.js'
import {lightAt} from '../engine/storyboard.js'
import {sampleTime} from '../engine/clock.js'
import {sourceSeconds} from '../engine/retime.js'

const lighting={background:0x101824,sun:0xffecd4,sky:0x97beee,ground:0x343b5b,glow:0xff7c14}
const THUMB_W=192,THUMB_H=128

export function createWebGLThumbRenderer(){
  let renderer=null,scene=null,camera=null,sun=null,hemi=null,glow=null,canvas=null
  function init(){
    if(renderer)return true
    if(typeof document==='undefined'||typeof WebGL2RenderingContext!=='function')return false
    canvas=document.createElement('canvas')
    canvas.width=THUMB_W;canvas.height=THUMB_H
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,preserveDrawingBuffer:true,powerPreference:'low-power'})
    if(!gl||typeof gl.getContextAttributes!=='function')return false
    try{
      renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:false,preserveDrawingBuffer:true})
    }catch{renderer=null;return false}
    renderer.setPixelRatio(1)
    renderer.setSize(THUMB_W,THUMB_H,false)
    renderer.setClearColor(lighting.background,1)
    scene=new T.Scene()
    scene.background=new T.Color(lighting.background)
    camera=new T.PerspectiveCamera(37,THUMB_W/THUMB_H,.1,95)
    sun=new T.DirectionalLight(lighting.sun,1.65)
    sun.position.set(-5,10,5)
    hemi=new T.HemisphereLight(lighting.sky,lighting.ground,.65)
    glow=new T.PointLight(lighting.glow,6,9,1.6)
    scene.add(sun,hemi,glow)
    return true
  }
  function position(e,s,fx){
    const span=s.duration/(s.energy*s.rate)
    const progress=reactions[e.surfaceResponse]?.preview
    const raw=progress!=null?progress*span:e.previewAt??span*(e.cine?.hit??.42)
    const t=Math.min(span-.000015,Math.max(0,raw))
    const at=sourceSeconds(s,t),clock=s.energy*s.rate
    const w=windAt(s,sampleTime(s,at*clock)/clock)
    fx.update(at,w)
    framePreview(camera,s,at)
    camera.updateProjectionMatrix()
    glow.color.set(s.colors[1])
    const src=lightAt(s,at)
    if(src){
      glow.position.fromArray(src.point).multiplyScalar(s.size*s.scale)
      glow.position.y+=s.height
      glow.intensity=src.power
    }else{
      glow.position.set(0,1.2*s.size*s.scale+s.height,.12)
      glow.intensity=lookOf(s).light??6.7
    }
  }
  return {
    dispose(){
      renderer?.dispose()
      renderer?.forceContextLoss?.()
      renderer=scene=camera=canvas=sun=hemi=glow=null
    },
    available:()=>typeof document!=='undefined'&&typeof WebGL2RenderingContext==='function',
    prepare(e,state){
      if(!init())return null
      const look=state?.style||e.style||'cinematic'
      const s=previewState(e,look)
      const fx=createVFX(s)
      try{
        position(e,s,fx)
        scene.add(fx.group)
      }catch(error){
        scene.remove(fx.group)
        fx.dispose()
        throw error
      }
      return {
        async render(){
          if(renderer.compileAsync)await renderer.compileAsync(scene,camera)
          renderer.render(scene,camera)
          return new Promise(resolve=>canvas.toBlob(b=>resolve(b),'image/webp',.82))
        },
        dispose(){
          scene.remove(fx.group)
          fx.dispose()
        }
      }
    }
  }
}
