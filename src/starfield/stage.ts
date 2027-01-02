import * as T from 'three'
import {trackedContact} from './approach.js'
import {disposeTree} from '../core/dispose.js'
import {graphicsQuality} from './quality.js'
import {combatImpulse} from './combatImpulse.js'
import {director} from './camera.js'
import {formation,portModelKey} from './formation.js'
import {firstDraw} from './firstDraw.js'
import {pilot} from './flight.js'
import {createOverlay} from './overlay.js'
import {createSky} from './sky.js'
import {navigationChart} from './navigationChart.js'
import {createDock} from './dock.js'
import {createFlightDeck} from './flightDeck.js'
import {jump} from './jump.js'
import {drift} from './drift.js'
import {rockField} from './rockField.js'
import {firingRange} from './gunnery.js'
import {createDiagram} from './diagram.js'
import {bearing} from './tactics.js'
import {jumpBeat,jumpDuration} from './transit.js'
import {departureGain,jumpLens} from './jumpLens.js'
import {touchFrame} from './touchFrame.js'

function light(scene,color,power,x,y,z){
  const source=new T.DirectionalLight(color,power)
  source.position.set(x,y,z)
  scene.add(source)
}

export function createStarfieldStage(root,settings:{quality?:string}={}){
  const quality=graphicsQuality(settings.quality)
  const canvas=root.querySelector('.sf-space'),hud=root.querySelector('.sf-range')
  const renderer=new T.WebGLRenderer({canvas,antialias:quality.antialias,powerPreference:'high-performance'})
  const range=firingRange(renderer)
  const scene=new T.Scene(),sky=createSky(scene,quality),warp=jump(scene,quality),dust=drift(scene,quality)
  const chart=navigationChart(scene,quality)
  const lens=director(),overlay=createOverlay(hud,lens),schematic=createDiagram()
  const transit=jumpLens(lens.camera)
  const dock=createDock(scene),grid=createFlightDeck(scene),rocks=rockField(scene,quality)
  scene.add(new T.HemisphereLight('#e4efff','#787b9a',1.22))
  light(scene,'#ffe9c2',2.45,7,10,3)
  light(scene,'#68bdff',4.35,-4,4,-7)
  light(scene,'#b7d0f0',1.2,-4,-1,5)
  const flash=new T.PointLight(0xff9a5c,0,33,1.42)
  const response=combatImpulse(lens,flash,dust)
  scene.add(flash)
  let launchView=null
  let mode='dock',index=0,flight,battle,viewport,dirty=true,disposed=false,signature=''
  let width=1,height=1,dpr=1,candidate=null,pending:ReturnType<typeof setTimeout>|number=0,waiting=null,prepared=null,charge=0,warm
  const resize=new ResizeObserver(()=>{dirty=true})
  const controls=[]
  resize.observe(root)
  function resolution(){
    const ratio=quality.ratio(width,height,window.devicePixelRatio)
    if(canvas.width!==Math.floor(width*ratio)||canvas.height!==Math.floor(height*ratio)){
      renderer.setDrawingBufferSize(width,height,ratio)
    }
    root.dataset.detail=quality.level
  }
  function sample(ms){
    quality.sample(ms)
  }
  function selectQuality(mode){
    quality.select(mode)
  }
  function frameOf(el){
    if(viewport)resize.unobserve(viewport)
    for(const node of controls)resize.unobserve(node)
    controls.length=0
    range.select(root.querySelector('[data-range-sample]'))
    viewport=el
    if(el)resize.observe(el)
    if(el?.hasAttribute('data-space')){
      for(const name of ['.sf-helm','.sf-hand','.sf-flight-tools','.sf-toast']){
        const node=root.querySelector(name)
        controls.push(node)
        resize.observe(node)
      }
    }
    dirty=true
  }
  function measure(){
    dirty=false
    const rect=root.getBoundingClientRect()
    const frame=viewport?.getBoundingClientRect()??rect
    chart.measure(viewport,rect,frame)
    range.size(rect)
    width=Math.max(1,rect.width)
    height=Math.max(1,rect.height)
    dpr=Math.min(window.devicePixelRatio||1,1.65,Math.sqrt(2950000/(width*height)))
    resolution()
    if(hud.width!==Math.round(width*dpr)||hud.height!==Math.round(height*dpr)){
      hud.width=Math.round(width*dpr)
      hud.height=Math.round(height*dpr)
    }
    const panel=root.querySelector('.sf-console')?.getBoundingClientRect()
    if(panel&&controls.length&&window.matchMedia('(any-pointer:coarse)').matches){
      const bounds=controls.map(node=>node.getBoundingClientRect())
      lens.resize(width,height,touchFrame(rect,frame,panel,...bounds as [number,number,number]))
      return
    }
    const left=panel?panel.right-rect.left:0
    const offset=Math.min(width*.32,left*(width<680?.96:.63))
    const helm=panel&&height<585?Math.min(70,height*.185):0
    lens.resize(width,height,{x:frame.left-rect.left+offset,y:frame.top-rect.top,
      width:frame.width-offset,height:frame.height-helm,side:left})
  }
  // Prepare one actual destination while the captain is still in port.
  // Never draw the spare formation or transfer it across a refit.
  function compile(plan){
    if(disposed||plan!==candidate)return
    const batch=formation(scene,plan.units,plan.index,plan,quality,response)
    batch.root.visible=false
    prepared=batch
    drawBriefing()
    batch.prime()
    waiting=batch
    renderer.compileAsync(batch.root,lens.camera,scene).catch(error=>{
      if(!disposed&&waiting===batch)console.warn('Starfield shader preparation failed',error)
    }).finally(()=>{if(waiting===batch)waiting=null})
  }
  // Reuse the preflight actors, including the actual hull skin. The same
  // cached blueprint is used by the target panel after jumping.
  function drawBriefing(){
    if(!prepared||mode!=='map')return
    for(const slot of root.querySelectorAll('[data-briefing]')){
      const actor=prepared.actors[Number(slot.dataset.briefing)]
      if(!actor)continue
      const ctx=slot.getContext('2d')
      ctx.clearRect(0,0,200,200)
      schematic.draw(ctx,actor,null,null,100,100,94,'blind')
      slot.classList.add('is-ready')
    }
  }
  function reserve(plan){
    if(candidate===plan)return drawBriefing()
    clearTimeout(pending)
    prepared?.dispose()
    prepared=null
    candidate=plan
    waiting=null
    if(plan)pending=setTimeout(()=>compile(plan),mode==='map'?65:330)
  }
  function configure(view,system,arg){
    if(view==='battle'&&battle!==arg){
      launchView=!battle&&flight?{index,mode}:null
      transit.begin(launchView?flight.actors[0]:null)
    }
    index=system
    const changed=mode!==view
    mode=view
    if(view==='battle'){
      if(battle===arg)return
      battle=arg
      reserve(battle)
      clearTimeout(pending)
      if(!prepared)compile(battle)
      flash.intensity=0
      charge=0
      dock.hide()
      if(!launchView&&!waiting)takeOff()
      return
    }
    launchView=null
    if(battle)reserve(null)
    warm=null
    battle=null
    const next=portModelKey(arg)
    if(changed&&view!=='orbit'&&view!=='map')lens.reset()
    if(flight&&signature===next){
      flight.actors[0].unit.spec=arg
      return
    }
    flight?.dispose()
    signature=next
    flight=formation(scene,[pilot(arg,0,0)],index)
    lens.reset()
  }
  function takeOff(){
    launchView=null
    flight?.dispose()
    flight=prepared
    flight.root.visible=true
    warm=firstDraw(renderer,quality,scene,flight.root,battle.units)
    prepared=candidate=null
    signature=''
    lens.reset()
  }
  const empty=[]
  function render(time,dt,state,elapsed=dt/(state.rate||1)){
    if(disposed)return
    if(dirty)measure()
    else if(root.dataset.detail!==quality.level)resolution()
    const phase=1-state.intro/jumpDuration
    if(battle&&prepared&&!waiting&&(!launchView||phase>=jumpBeat.crossing))takeOff()
    const ready=battle&&!prepared
    const events=ready?battle.events:empty
    const intro=state.intro
    const actor=flight.actors[0]
    const progress=battle?1:state.departure
    // Manual camera input stays at real speed in both tactical time modes.
    if(ready)lens.tactical(battle,battle.plan?elapsed:dt,intro,elapsed)
    else lens.harbor(time,dt,actor,progress,mode==='dock',mode==='hangar'||mode==='refit')
    if(!ready){
      const thrust=T.MathUtils.smoothstep(progress,.14,.62)
      actor.unit.departureGain=launchView?departureGain(phase):1
      actor.unit.throttle=thrust*.8
      actor.unit.velocity=thrust*actor.unit.spec.speed
      flash.position.set(-1,4,-5)
      flash.color.set('#60a6da')
      flash.intensity=9*(1-progress)
    }
    const showingMap=mode==='map'
    flight.root.visible=!showingMap
    if(showingMap)chart.draw(index,width,height,dt*(state.orbitRate??1),state.freezeOrbits)
    else flight.update(ready?battle.time:time,dt,events,ready?intro:0)
    const drive=battle&&intro>0?transit.apply(actor,intro):null
    const view=launchView?.mode??mode
    sky.update(time,width/height,showingMap||view==='dock'?0:launchView?.index??index,view,
      .46*Math.sin(lens.yaw),.15*Math.sin(.056*time),lens.camera)
    sky.rocks(ready?battle:null)
    if(battle&&waiting)charge+=dt
    warp.update(intro,drive,index,charge)
    grid(ready?battle:null,lens,intro,state,width,height,overlay.hover)
    if(drive&&phase<.38){
      const kick=Math.exp(-((phase-jumpBeat.impact)**2)/.0019)
      flash.position.copy(drive).addScaledVector(drive.axis,-drive.radius*1.16)
      flash.color.set('#8dddff')
      flash.intensity=drive.radius**1.25*(8*phase*(1-T.MathUtils.smoothstep(phase,.21,.38))+65*kick)
    }
    dust.update(ready&&intro<.34?battle.units[0]:null,battle?.time,canvas.width,canvas.height,flight,lens.camera)
    if(showingMap)dock.hide()
    else if(!ready)dock.update(actor,time,progress)
    rocks.draw(ready?battle:null,events,lens.camera,warp.backdrop(lens.camera))
    if(warm&&(!ready||!warm(lens.camera,intro,battle)))warm=null
    renderer.render(scene,lens.camera)
    range.render(dt,width,height)
    flash.intensity*=Math.exp(-dt*12.7)
    overlay.render(ready?battle:null,state.slot,width,height,dpr,intro>0,state,actor.armor)
  }
  function diagram(canvas,inspect,slot,view='battle',plan?){
    if(!canvas||!flight)return
    const actor=flight.actors[inspect]
    if(!actor)return
    const ctx=canvas.getContext('2d')
    const unit=actor.unit
    const gun=view==='yard'?(slot===-2?-2:unit.spec.slots[slot]):unit.spec.loadout[slot]
    const target=battle&&(inspect?battle.units[0]:trackedContact(battle))
    const relative=target?bearing(unit,target):null
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.setTransform(2,0,0,2,0,0)
    schematic.draw(ctx,actor,gun,relative,115,115,94,view,battle?.time,plan)
    ctx.resetTransform()
  }
  function mount(x,y,id=0){
    return schematic.pick(flight.actors[id],x,y)
  }
  function dispose(){
    if(disposed)return
    disposed=true
    warm=null
    clearTimeout(pending)
    resize.disconnect()
    flight?.dispose()
    prepared?.dispose()
    chart.dispose()
    sky.dispose()
    rocks.dispose()
    range.dispose()
    warp.dispose()
    dock.dispose()
    disposeTree(scene)
    renderer.dispose()
  }
  return {configure,reserve,frameOf,diagram,render,sample,selectQuality,quality,dispose,lens,unhover:overlay.unhover,canvas,mount,
    pick(owner,x,y,tolerance){return overlay.pick(owner,x,y,tolerance,flight.actors[0].armor)},
    get preparing(){return !!waiting}}
}
