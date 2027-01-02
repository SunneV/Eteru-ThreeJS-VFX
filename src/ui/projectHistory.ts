import {languageSlot} from './languageMenu.js'
import {t,formatNumber,formatDate,onLanguageChange} from '../i18n/runtime.js'
import {unit} from './units.js'
import {createReviewStage} from './previewRenderer.js'
import {icon} from './icons.js'

const dateOptions={month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}
const time=seconds=>formatNumber(seconds,2,2)+unit(' s')
const count=(n,key)=>t(key,{count:n},n)
const clamp=p=>Math.max(0,Math.min(p,1))

// Use the same stage as the main document, but never replace the user's
// working copy or inherit its playhead. Reuse one context between versions.
function historyPreview(getState){
  let stage,canvas,resize,raf,at=0,duration=1,last=0,playing=false,ui
  function stop(){
    playing=false
    if(raf!=null)cancelAnimationFrame(raf)
    raf=null
    if(ui){
      ui.play.innerHTML=icon('play')
      ui.play.setAttribute('aria-label',t('history.play'))
    }
  }
  function draw(value){
    at=Math.max(0,Math.min(value,duration))
    ui.cursor.value=String(at)
    ui.cursor.style.setProperty('--pct',100*at/duration+'%')
    ui.output.textContent=time(at)+' / '+time(duration)
    ui.tracks.style.setProperty('--pos',at/duration*100+'%')
    stage.draw(Math.min(at,duration-.00001),.04,true)
  }
  function frame(ms){
    if(!playing||!canvas.isConnected)return
    if(ms-last>=40){
      draw((at+Math.min(.2,(ms-last)/1000))%duration)
      last=ms
    }
    raf=requestAnimationFrame(frame)
  }
  function toggle(){
    if(playing){stop();return}
    ui.play.innerHTML=icon('pause')
    ui.play.setAttribute('aria-label',t('history.pause'))
    playing=true
    last=performance.now()
    raf=requestAnimationFrame(frame)
  }
  function show(view,resolved){
    ui=view
    canvas??=document.createElement('canvas')
    canvas.setAttribute('aria-label',t('history.preview'))
    ui.screen.prepend(canvas)
    const state=getState()
    duration=resolved.duration||3
    const config={...state,duration,rate:1,energy:1,clipSeconds:undefined,phaseTiming:null,
      colors:resolved.palette??state.colors,quality:'eco',viewMode:'cinema',repeat:false}
    stage??=createReviewStage(canvas,config)
    stage.configureDoc(resolved,config)
    stage.resumeShot()
    stage.resize()
    ui.cursor.max=duration
    ui.cursor.oninput=()=>{stop();draw(Number(ui.cursor.value))}
    ui.play.onclick=toggle
    // Let the impact flash clear before presenting the first still.
    const cue=resolved.beats?.find(b=>/impact|burst|hit/i.test(b.id))?.at
    const [a,b]=resolved.layers?.[0]?.at??[0,1]
    draw(duration*(cue!=null?Math.min(.96,cue+.085):a+(b-a)*.4))
    if(typeof ResizeObserver!=='undefined'){
      resize??=new ResizeObserver(()=>{if(ui&&!playing&&canvas.isConnected)draw(at)})
      resize.observe(canvas)
    }
    ui.cursor.disabled=ui.play.disabled=false
  }
  return {
    show,
    localize(){
      if(!ui)return
      canvas.setAttribute('aria-label',t('history.preview'))
      ui.play.setAttribute('aria-label',playing?t('history.pause'):t('history.play'))
      ui.output.textContent=time(at)+' / '+time(duration)
    },
    dispose(){
      stage?.dispose({releaseContext:true})
      stage=null
      canvas=null
    },
    release(){
      stop()
      resize?.disconnect()
      stage?.clearDoc()
      if(ui)ui.cursor.oninput=ui.play.onclick=null
      canvas?.remove()
      ui=null
    }
  }
}

function template(){
  return `<header>
    <div><small></small><h2 id="crHistoryTitle"></h2></div>
    ${languageSlot}
    <button type="button" class="historyClose">${icon('close')}</button>
  </header>
  <div class="historyBody">
    <nav></nav>
    <section>
      <div class="historyMeta"><b></b><small></small></div>
      <div class="historyScreen"><span role="status"></span></div>
      <div class="historyPlayer">
        <button type="button" disabled>${icon('play')}</button>
        <input type="range" min="0" step=".001" value="0" disabled>
        <output></output>
      </div>
      <div class="historyTracks"></div>
    </section>
  </div>
  <footer>
    <small role="status"></small>
    <button type="button" class="historyCopy" disabled>${icon('copy')}<span></span></button>
    <button type="button" class="historyRestore" disabled></button>
  </footer>`
}

function elements(dialog){
  const find=q=>dialog.querySelector(q)
  return {dialog,list:find('nav'),close:find('.historyClose'),name:find('.historyMeta b'),info:find('.historyMeta small'),
    screen:find('.historyScreen'),status:find('.historyScreen span'),play:find('.historyPlayer button'),
    output:find('output'),cursor:find('input'),tracks:find('.historyTracks'),message:find('footer small'),
    copy:find('.historyCopy'),restore:find('.historyRestore')}
}

function setStatus(ui,key,args?){
  ui.statusKey=key
  ui.statusArgs=args
  ui.status.textContent=t(key,args)
}

function localize(ui){
  ui.dialog.querySelector('header small').textContent=t('history.myFx')
  ui.dialog.querySelector('#crHistoryTitle').textContent=t('history.versions')
  ui.close.setAttribute('aria-label',t('history.close'))
  ui.list.setAttribute('aria-label',t('history.savedVersions'))
  ui.play.setAttribute('aria-label',t('history.play'))
  ui.cursor.setAttribute('aria-label',t('history.time'))
  ui.copy.querySelector('span').textContent=t('history.copy')
  ui.restore.textContent=t('history.restore')
  ui.message.textContent=t(ui.saveFailed?'history.versionFailed':'history.restoreTip')
  setStatus(ui,ui.statusKey??'history.loading',ui.statusArgs)
  if(ui.versions){
    const scroll=ui.list.scrollTop
    versionList(ui.list,ui.versions,ui.selected)
    ui.list.scrollTop=scroll
  }
  if(ui.doc){
    const scroll=ui.tracks.scrollTop
    summary(ui,ui.selected,ui.doc)
    ui.tracks.scrollTop=scroll
  }
}

function versionList(list,versions,selected?){
  const buttons=versions.map(row=>{
    const button=document.createElement('button')
    button.type='button'
    button.dataset.version=String(row.versionId)
    button.setAttribute('aria-pressed',String(selected===row))
    button.innerHTML='<b></b><span></span><strong></strong><small></small><time></time>'
    button.querySelector('b').textContent='v'+row.versionId
    button.querySelector('span').textContent=row.current?t('history.current'):''
    button.querySelector('strong').textContent=row.name
    if(row.restoredFrom){
      const source=document.createElement('small')
      source.className='restoredFrom'
      source.textContent=t('history.restoredFrom',{version:row.restoredFrom})
      button.appendChild(source)
    }
    button.querySelector('small').textContent=count(row.tracks,'history.tracks')+' · '+time(row.duration)
    button.querySelector('time').textContent=formatDate(row.updated,dateOptions)
    button.title=row.name
    return button
  })
  list.replaceChildren(...buttons)
}

function summary(ui,row,doc){
  ui.name.textContent=doc.name||t('history.untitled')
  ui.name.title=ui.name.textContent
  ui.info.textContent=[count(doc.layers.length,'history.tracks'),time(doc.duration),count(doc.cameraTrack?.keys?.length??0,'history.keys')].join(' · ')
  ui.restore.textContent=row.current?t('history.currentVersion'):t('history.restoreVersion',{version:row.versionId})
  ui.tracks.replaceChildren(...doc.layers.map((layer,i)=>{
    const line=document.createElement('div')
    const [a,b]=layer.at??[0,1]
    line.innerHTML='<span></span><div><i></i></div>'
    line.querySelector('span').textContent=layer.as
    line.title=layer.as+' · '+time(a*doc.duration)+' – '+time(b*doc.duration)
    const bar=line.querySelector('i')
    bar.style.left=clamp(a)*100+'%'
    bar.style.width=clamp(b-a)*100+'%'
    const color=layer.effect?.palette?.[1]??doc.palette?.[i%(doc.palette?.length||1)]
    if(/^#[\da-f]{6}$/i.test(color))bar.style.backgroundColor=color
    if(layer.mute)bar.style.opacity='.38'
    return line
  }))
}

export function projectHistory({projects,openProject,prepareDocument,getState,notify}){
  const preview=historyPreview(getState)
  let current
  function close(){
    if(!current)return
    const {dialog}=current
    current.stop()
    current=null
    preview.release()
    preview.dispose()
    dialog.close()
    dialog.remove()
  }
  async function choose(ui,row){
    if(ui.busy)return
    ui.selected=row
    ui.doc=null
    const ticket=++ui.request
    const active=()=>current===ui&&ticket===ui.request
    preview.release()
    ui.cursor.disabled=ui.play.disabled=ui.restore.disabled=ui.copy.disabled=true
    ui.status.hidden=false
    setStatus(ui,'history.loading')
    ui.name.textContent=row.name
    ui.info.textContent=''
    ui.output.textContent=''
    ui.tracks.replaceChildren()
    for(const button of ui.list.children){
      button.setAttribute('aria-pressed',String(+button.dataset.version===row.versionId))
    }
    try{
      const doc=await projects.version(ui.id,row.versionId)
      if(!active())return
      if(!doc){setStatus(ui,'history.unavailable');return}
      ui.doc=doc
      summary(ui,row,doc)
      ui.copy.disabled=false
      const resolved=await prepareDocument(doc)
      if(!active())return
      ui.restore.disabled=row.current
      preview.show(ui,resolved)
      ui.status.hidden=true
    }catch(error){
      if(!active())return
      preview.release()
      setStatus(ui,'history.previewFailed',{error:error.message})
    }
  }

  async function apply(ui,copy){
    if(ui.busy||!ui.doc)return
    const version=ui.selected.versionId
    ui.busy=true
    ui.copy.disabled=ui.restore.disabled=ui.close.disabled=true
    try{
      const row=copy?await projects.save(ui.doc,true):await projects.restore(ui.id,version)
      if(current!==ui)return
      if(!row)throw Error('This version could not be saved.')
      if(!copy)await openProject(row.doc,row.id)
      close()
      notify?.(copy?t('history.savedCopy',{version}):t('history.restored',{from:version,to:row.versionId}))
    }catch{
      if(current!==ui)return
      ui.saveFailed=true
      ui.message.textContent=t('history.versionFailed')
      ui.copy.disabled=ui.close.disabled=false
      ui.restore.disabled=ui.selected.current
    }finally{ui.busy=false}
  }

  async function open(id){
    if(current)return
    const dialog=document.createElement('dialog')
    dialog.id='crProjectHistory'
    dialog.setAttribute('aria-labelledby','crHistoryTitle')
    dialog.innerHTML=template()
    const ui:ReturnType<typeof elements> & {
      id:string,request:number,stop?:()=>void,busy?:boolean,versions?:object[],selected?:object
    }=current={...elements(dialog),id,request:0}
    localize(ui)
    ui.stop=onLanguageChange(()=>{localize(ui);preview.localize()})
    ui.close.onclick=close
    dialog.onkeydown=e=>e.stopPropagation()
    dialog.oncancel=e=>{if(ui.busy)e.preventDefault()}
    dialog.onclose=()=>{if(current===ui)close()}
    ui.copy.onclick=()=>apply(ui,true)
    ui.restore.onclick=()=>apply(ui,false)
    document.body.append(dialog)
    dialog.showModal()
    try{
      const versions=await projects.versions(id)
      if(current!==ui)return
      if(!versions.length){close();notify?.(t('history.removed'));return}
      ui.versions=versions
      versionList(ui.list,versions)
      ui.list.onclick=e=>{
        const target=e.target.closest('button[data-version]')
        if(!target)return
        const row=versions.find(v=>v.versionId===+target.dataset.version)
        if(row&&row!==ui.selected)choose(ui,row)
      }
      await choose(ui,versions[0])
    }catch{
      if(current===ui){close();notify?.(t('history.historyFailed'))}
    }
  }
  return {open,close,dispose(){close();preview.dispose()}}
}
