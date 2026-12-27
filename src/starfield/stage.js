import * as T from 'three'
import {disposeTree} from '../core/dispose.js'
import {director} from './camera.js'
import {formation} from './formation.js'
import {pilot} from './flight.js'
import {createOverlay} from './overlay.js'
import {createSky} from './sky.js'
import {jump} from './jump.js'
import {drift} from './drift.js'
import {createDiagram} from './diagram.js'
import {bearing} from './tactics.js'

function light(scene,color,power,x,y,z){
  const source=new T.DirectionalLight(color,power)
  source.position.set(x,y,z)
  scene.add(source)
}

export function createStarfieldStage(root){
  const canvas=root.querySelector('.sf-space'),hud=root.querySelector('.sf-range')
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  const scene=new T.Scene(),sky=createSky(scene),warp=jump(scene),dust=drift(scene)
  const lens=director(),overlay=createOverlay(hud,lens),schematic=createDiagram()
  scene.add(new T.HemisphereLight('#e4efff','#787b9a',1.22))
  light(scene,'#ffe9c2',2.45,7,10,3)
  light(scene,'#68bdff',4.35,-4,4,-7)
  light(scene,'#b7d0f0',1.2,-4,-1,5)
  const flash=new T.PointLight(0xff9a5c,0,33,1.42)
  scene.add(flash)
  let mode='hangar',index=0,flight,battle,viewport,dirty=true,disposed=false
  let width=1,height=1,dpr=1,standby=null,preparing=false
  const resize=new ResizeObserver(()=>{dirty=true})
  resize.observe(root)
  function frameOf(el){
    if(viewport)resize.unobserve(viewport)
    viewport=el
    if(el)resize.observe(el)
    dirty=true
  }
  function measure(){
    dirty=false
    const rect=root.getBoundingClientRect()
    const frame=viewport?.getBoundingClientRect()??rect
    width=Math.max(1,rect.width)
    height=Math.max(1,rect.height)
    dpr=Math.min(window.devicePixelRatio||1,1.65,Math.sqrt(2950000/(width*height)))
    renderer.setPixelRatio(dpr)
    renderer.setSize(width,height,false)
    hud.width=Math.round(width*dpr)
    hud.height=Math.round(height*dpr)
    const panel=viewport?.querySelector('.sf-telemetry')?.getBoundingClientRect()
    const side=panel?frame.right-panel.left:0
    lens.resize(width,height,{x:frame.left-rect.left,y:frame.top-rect.top,width:frame.width,height:frame.height,side})
  }
  function compile(candidate){
    candidate.prime()
    preparing=true
    renderer.compileAsync(scene,lens.camera).catch(error=>{
      if(!disposed&&flight===candidate)console.warn('Starfield shader preparation failed',error)
    }).finally(()=>{if(flight===candidate)preparing=false})
  }
  function configure(view,system,arg){
    if(view===mode&&index===system){
      if(view==='battle'&&battle===arg||view==='map'&&standby===arg)return
      if(view==='hangar'&&flight?.actors[0].unit.key===arg.key)return
    }
    const reuse=!!flight&&view==='battle'&&standby===arg
    mode=view;index=system
    battle=view==='battle'?arg:null
    standby=view==='map'?arg:null
    lens.reset()
    flash.intensity=0
    if(reuse){flight.root.visible=true;return}
    flight?.dispose()
    flight=null
    preparing=false
    if(!arg)return
    const skirmish=battle??standby
    const units=skirmish?.units??[pilot(arg,0,0)]
    flight=formation(scene,units,index,skirmish)
    flight.root.visible=!standby
    if(skirmish)compile(flight)
  }
  function hit(event){
    const actor=flight.actors[event.target]
    const power=event.type==='reactor'?(event.capital?1.32:.92):event.broken?.72:event.shield?.16:.38
    flash.position.copy(actor.group.position)
    flash.position.y+=actor.radii.y
    flash.color.set(event.shield&&!event.broken?'#75cdff':'#ffb357')
    flash.intensity=power*127
    lens.shake(power)
  }
  const empty=[]
  function render(time,dt,slot=0,intro=0){
    if(disposed)return
    if(dirty)measure()
    const events=battle?.events??empty
    if(battle)lens.tactical(battle,dt,intro)
    else if(flight&&!standby)lens.harbor(time,dt,flight.actors[0])
    sky.update(time,width/height,index,mode,.46*Math.sin(lens.yaw),.15*Math.sin(.056*time),lens.camera)
    dust(intro>.34?null:battle?.units[0])
    warp.update(intro,battle?.units[0],index)
    if(!standby)flight?.update(battle?battle.time:time,dt,events,intro)
    for(const event of events)if(event.type==='hit'||event.type==='reactor')hit(event)
    renderer.render(scene,lens.camera)
    flash.intensity*=Math.exp(-dt*12.7)
    overlay.render(battle,slot,width,height,dpr,intro>0)
  }
  function diagram(canvas,inspect,slot){
    if(!canvas||!flight)return
    const actor=flight.actors[inspect]
    const ctx=canvas.getContext('2d')
    const unit=actor.unit,gun=unit.spec.loadout[slot]
    const relative=battle?bearing(unit,battle.units[inspect?0:battle.target]):null
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.setTransform(2,0,0,2,0,0)
    schematic.draw(ctx,actor,gun,relative,115,115,94)
    ctx.resetTransform()
  }
  function dispose(){
    if(disposed)return
    disposed=true
    resize.disconnect()
    flight?.dispose()
    sky.dispose()
    warp.dispose()
    disposeTree(scene)
    renderer.dispose()
  }
  return {configure,frameOf,diagram,render,dispose,lens,pick:overlay.pick,canvas,
    get preparing(){return preparing}}
}
