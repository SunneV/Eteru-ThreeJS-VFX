import {createReviewStage} from './previewRenderer.js'
import {icon} from './icons.js'

const date=new Intl.DateTimeFormat('en',{month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})
const time=t=>Number(t).toFixed(2)+' s'
const count=(n,label)=>n+' '+label+(n===1?'':'s')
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
      ui.play.setAttribute('aria-label','Play preview')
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
    ui.play.setAttribute('aria-label','Pause preview')
    playing=true
    last=performance.now()
    raf=requestAnimationFrame(frame)
  }
  function show(view,resolved){
    ui=view
    canvas??=document.createElement('canvas')
    canvas.setAttribute('aria-label','Saved version preview')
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
    <div><small>My FX</small><h2 id="crHistoryTitle">Version history</h2></div>
    <button type="button" class="historyClose" aria-label="Close version history">${icon('close')}</button>
  </header>
  <div class="historyBody">
    <nav aria-label="Saved versions"></nav>
    <section>
      <div class="historyMeta"><b></b><small></small></div>
      <div class="historyScreen"><span role="status">Loading preview…</span></div>
      <div class="historyPlayer">
        <button type="button" aria-label="Play preview" disabled>${icon('play')}</button>
        <input type="range" min="0" step=".001" value="0" disabled aria-label="Preview time">
        <output></output>
      </div>
      <div class="historyTracks"></div>
    </section>
  </div>
  <footer>
    <small role="status">Restoring creates a new version. All earlier saves stay available.</small>
    <button type="button" class="historyCopy" disabled>${icon('copy')}Save a copy</button>
    <button type="button" class="historyRestore" disabled>Restore version</button>
  </footer>`
}

function elements(dialog){
  const find=q=>dialog.querySelector(q)
  return {dialog,list:find('nav'),close:find('.historyClose'),name:find('.historyMeta b'),info:find('.historyMeta small'),
    screen:find('.historyScreen'),status:find('.historyScreen span'),play:find('.historyPlayer button'),
    output:find('output'),cursor:find('input'),tracks:find('.historyTracks'),message:find('footer small'),
    copy:find('.historyCopy'),restore:find('.historyRestore')}
}

function versionList(list,versions){
  const buttons=versions.map(row=>{
    const button=document.createElement('button')
    button.type='button'
    button.dataset.version=String(row.versionId)
    button.innerHTML='<b></b><span></span><strong></strong><small></small><time></time>'
    button.querySelector('b').textContent='v'+row.versionId
    button.querySelector('span').textContent=row.current?'Current':''
    button.querySelector('strong').textContent=row.name
    if(row.restoredFrom){
      const source=document.createElement('small')
      source.className='restoredFrom'
      source.textContent='Restored from v'+row.restoredFrom
      button.appendChild(source)
    }
    button.querySelector('small').textContent=count(row.tracks,'track')+' · '+time(row.duration)
    button.querySelector('time').textContent=date.format(row.updated)
    button.title=row.name
    return button
  })
  list.replaceChildren(...buttons)
}

function summary(ui,row,doc){
  ui.name.textContent=doc.name||'Untitled'
  ui.name.title=ui.name.textContent
  ui.info.textContent=[count(doc.layers.length,'track'),time(doc.duration),count(doc.cameraTrack?.keys?.length??0,'camera key')].join(' · ')
  ui.restore.textContent=row.current?'Current version':'Restore v'+row.versionId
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
    ui.status.textContent='Loading preview…'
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
      if(!doc){ui.status.textContent='This version is no longer available.';return}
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
      ui.status.textContent='Preview unavailable. '+error.message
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
      notify?.(copy?'Saved v'+version+' as a separate project.':'Restored v'+version+' as v'+row.versionId+'.')
    }catch{
      if(current!==ui)return
      ui.message.textContent='Could not save this version. All earlier saves are still available.'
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
    const ui=current={...elements(dialog),id,request:0}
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
      if(!versions.length){close();notify?.('This project has been removed.');return}
      versionList(ui.list,versions)
      ui.list.onclick=e=>{
        const target=e.target.closest('button[data-version]')
        if(!target)return
        const row=versions.find(v=>v.versionId===+target.dataset.version)
        if(row&&row!==ui.selected)choose(ui,row)
      }
      await choose(ui,versions[0])
    }catch{
      if(current===ui){close();notify?.('Could not load the version history.')}
    }
  }
  return {open,close,dispose(){close();preview.dispose()}}
}
