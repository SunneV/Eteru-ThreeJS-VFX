import {angles} from './camera.js'
import {studio} from './studio.js'

export function viewer(ui,images,changed){
  const canvas=ui.model,plan=ui.plan,area=ui.viewport,stage=ui.stage
  const views=[...ui.views.querySelectorAll('[data-view]')]
  const lifecycle=new AbortController()
  const listen=(target,type,fn,opts?)=>target.addEventListener(type,fn,{...opts,signal:lifecycle.signal})
  const angle=[...angles.orbit],live={view:'orbit',angle,zoom:1,time:0},baseStillView={time:1.55},stillView:typeof baseStillView & {view?:string}=baseStillView
  const blueprint=plan.parentElement
  let engine,current,reference,view='orbit',zoom=1
  let time=1.55,paused=false,slow=false,drag,manual=false,visible=true
  let previous=0,frame=0,dirty=true,still=true,large=false,showBefore=true
  function referencePhoto(){
    const pair=images[reference.key],before=pair[2]
    const comparing=showBefore&&!!before
    const direction=reference.reference==='top'?'Rzut z góry':'Profil'
    ui.before.hidden=!before
    ui.before.textContent=comparing?direction:'Przed'
    ui.before.removeAttribute('aria-pressed')
    ui['alt-view'].textContent=comparing?'Przed':direction
    const img=ui['plan-image']
    img.alt=reference.name+' · '+ui['alt-view'].textContent
    img.src=comparing?before:pair[1]
    img.hidden=false
    plan.hidden=true
    plan.setAttribute('aria-label',img.alt)
    still=!comparing
    refresh()
  }
  listen(ui.before,'click',()=>{showBefore=!showBefore;referencePhoto()})

  let width=0,height=0,planWidth=0,planHeight=0,resized=true,ratio=0
  function resize(){
    resized=true
    refresh()
  }
  function measure(dpr){
    ratio=dpr
    width=Math.round(area.clientWidth*ratio)
    height=Math.round(area.clientHeight*ratio)
    const w=large?0:Math.round(blueprint.clientWidth*ratio)
    const h=large?0:Math.round(blueprint.clientHeight*ratio)
    if(w!==planWidth||h!==planHeight)still=true
    planWidth=w;planHeight=h
    resized=false
  }
  function setZoom(value){
    zoom=Math.max(.65,Math.min(2.5,value))
    ui.minus.disabled=zoom<=.65
    ui.plus.disabled=zoom>=2.5
    ui.zoom.textContent=Math.round(zoom*100)+'%'
    ui['model-image'].style.transform='scale('+zoom+')'
    refresh()
  }
  function controls(){
    for(const button of views)button.setAttribute('aria-pressed',String(!manual&&button.dataset.view===view))
    ui.slow.setAttribute('aria-pressed',String(slow))
    ui.play.setAttribute('aria-label',paused?'Odtwórz':'Pauza')
    ui['play-icon'].toggleAttribute('hidden',!paused)
    ui['pause-icon'].toggleAttribute('hidden',paused)
    stage.dataset.view=manual?'manual':view
    stage.dataset.paused=String(paused)
  }
  function notify(){controls();refresh();changed({view,slow,paused})}
  function choose(mode){
    manual=false
    view=mode
    if(view==='orbit'||view==='flight'||view==='model')paused=false
    angle[0]=angles[view][0];angle[1]=angles[view][1]
    setZoom(1)
    notify()
  }
  function load(row,other,state){
    const next=Object.hasOwn(angles,state.view)?state.view:'model'
    const reset=row.key!==current?.key||next!==view
    if(other.key!==reference?.key){
      reference=other
      referencePhoto()
    }
    ui['plan-name'].textContent=other.name
    ui.display.textContent=stage.dataset.renderer==='images'?'Podgląd 2D':images[row.key][2]?'Po · model w grze':'Model w grze'
    if(reset){
      manual=false
      current=row
      time=1.55
      view=next
      angle[0]=angles[view][0];angle[1]=angles[view][1]
      previous=0
      drag=null
      resized=true
      canvas.hidden=true
      ui['model-image'].hidden=false
      ui['model-image'].src=images[row.key][0]
      ui['model-image'].alt=row.name+' · '+row.role
      canvas.setAttribute('aria-label',row.name+' · model 3D')
      setZoom(1)
    }
    paused=typeof state.paused==='boolean'?state.paused:false
    slow=state.slow
    controls()
    refresh()
  }
  function fallback(){
    stop()
    engine?.dispose()
    engine=null
    canvas.hidden=plan.hidden=ui.views.hidden=true
    ui['plan-image'].hidden=ui['model-image'].hidden=false
    ui.display.textContent='Podgląd 2D'
    stage.dataset.renderer='images'
    area.style.cursor='auto'
    area.style.touchAction='auto'
  }
  function stop(){
    if(frame)cancelAnimationFrame(frame)
    frame=previous=0
  }
  function refresh(both=false){
    dirty=true
    if(both)still=true
    if(!frame&&visible&&!document.hidden&&!lifecycle.signal.aborted&&stage.dataset.renderer!=='images'){
      frame=requestAnimationFrame(draw)
    }
  }
  function draw(now){
    frame=0
    if(!current||!visible||document.hidden||lifecycle.signal.aborted)return
    const dt=previous?Math.min(.08,(now-previous)/1000):0
    if(!dirty&&dt<.032){frame=requestAnimationFrame(draw);return}
    const dpr=Math.min(2,Math.max(1.35,devicePixelRatio))
    if(resized||ratio!==dpr)measure(dpr)
    if(!width||!height){previous=0;return}
    previous=paused?0:now
    if(!paused){
      time+=dt*(slow?.5:1)
      if(!manual&&view==='orbit')angle[0]+=dt*(slow?.13:.26)
    }
    try{
      engine??=studio(canvas)
      if(still&&planWidth&&planHeight&&!(showBefore&&images[reference.key][2])){
        stillView.view=reference.reference
        engine.draw(reference.key,planWidth,planHeight,stillView)
        if(plan.width!==planWidth)plan.width=planWidth
        if(plan.height!==planHeight)plan.height=planHeight
        const ctx=plan.getContext('2d')
        ctx.clearRect(0,0,planWidth,planHeight)
        ctx.drawImage(canvas,0,0)
        plan.hidden=false
        ui['plan-image'].hidden=true
        still=false
      }
      live.view=view;live.zoom=zoom;live.time=time
      engine.draw(current.key,width,height,live)
      if(canvas.hidden){
        canvas.hidden=false
        ui['model-image'].hidden=true
        stage.dataset.renderer='webgl'
      }
      dirty=false
      if(!paused)frame=requestAnimationFrame(draw)
    }catch(error){
      console.warn('Fleet preview unavailable',error)
      fallback()
    }
  }

  for(const button of views)listen(button,'click',()=>choose(button.dataset.view))
  listen(ui.play,'click',()=>{paused=!paused;previous=0;notify()})
  listen(ui.slow,'click',()=>{slow=!slow;notify()})
  listen(ui.minus,'click',()=>setZoom(zoom/1.2))
  listen(ui.plus,'click',()=>setZoom(zoom*1.2))
  listen(ui.zoom,'click',()=>setZoom(1))
  listen(ui.expand,'click',()=>{
    large=!large
    stage.dataset.large=String(large)
    ui.expand.setAttribute('aria-pressed',String(large))
    resize()
  })
  listen(area,'pointerdown',e=>{
    if(!engine||e.button!==0||drag)return
    drag=[e.pointerId,e.clientX,e.clientY,...angle]
    area.setPointerCapture(e.pointerId)
  })
  listen(area,'pointermove',e=>{
    if(e.pointerId!==drag?.[0])return
    const dx=e.clientX-drag[1],dy=e.clientY-drag[2]
    if(Math.abs(dx)+Math.abs(dy)<2)return
    if(!manual){manual=true;controls()}
    angle[0]=drag[3]-dx*.012
    angle[1]=Math.max(-Math.PI/2,Math.min(Math.PI/2,drag[4]+dy*.012))
    refresh()
  })
  listen(area,'lostpointercapture',()=>{drag=null})
  listen(area,'dblclick',()=>choose(view))
  listen(area,'wheel',e=>{
    if(e.ctrlKey||e.deltaY===0)return
    e.preventDefault()
    setZoom(zoom*Math.exp(Math.max(-.25,Math.min(.25,-e.deltaY*.002))))
  },{passive:false})
  listen(canvas,'webglcontextlost',event=>{event.preventDefault();fallback()})
  listen(canvas,'webglcontextrestored',()=>{
    delete stage.dataset.renderer
    ui.views.hidden=false
    ui.display.textContent=images[current?.key]?.[2]?'Po · model w grze':'Model w grze'
    area.style.cursor=area.style.touchAction=''
    refresh(true)
  })
  const sizes=new ResizeObserver(resize)
  sizes.observe(area)
  sizes.observe(blueprint)
  function visibility(){
    stop()
    if(visible&&!document.hidden)resize()
  }
  const onscreen=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    visibility()
  })
  onscreen.observe(stage)
  function dispose(){
    if(lifecycle.signal.aborted)return
    lifecycle.abort()
    sizes.disconnect()
    onscreen.disconnect()
    stop()
    engine?.dispose()
    engine=null
  }
  listen(document,'visibilitychange',visibility)
  listen(window,'resize',resize)
  listen(window,'pagehide',event=>event.persisted?stop():dispose())
  listen(window,'pageshow',event=>{if(event.persisted)visibility()})
  return {load,dispose}
}
