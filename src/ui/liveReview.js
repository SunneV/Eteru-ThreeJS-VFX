import {shareEditor,toolLabel} from './liveChanges.js'
import {changeList} from '../core/changeList.js'
import {libraryShare} from './liveLibrary.js'

const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const time=ms=>new Date(ms).toLocaleTimeString([], {hour12:false})
const storage='eteru.live.decisions'
const button=(key,label,extra='')=>'<button type="button" class="action" data-ai="'+key+'" '+extra+'>'+label+'</button>'

export function createLiveReview({snapshot,preview,onDocument,onPlayback,notify,update,editorEndpoint,libraryEndpoint,projects}){
  const root=document.createElement('section')
  root.className='aiReview'
  const canvas=document.createElement('canvas')
  const second=document.createElement('canvas')
  second.className='aiSecond'
  second.setAttribute('aria-label','Proposed version')
  canvas.setAttribute('aria-label','AI change preview')
  let rows=[],selected='',decisions={},checkpoint,connected=false,busy=false,before=false,raf,version=0
  let playing=true,progress=.32
  let split=false,divider=50,choice=0,thumbnailUrl=''
  try{decisions=JSON.parse(sessionStorage.getItem(storage))||{}}catch{}
  const share=shareEditor(snapshot,()=>{render();update()},notify,editorEndpoint)
  const library=libraryShare(libraryEndpoint,projects,()=>{render();update()},notify)
  const find=()=>rows.find(row=>row.id===selected)
  const pending=()=>rows.filter(row=>row.doc&&!decisions[row.id])
  const isCurrent=()=>checkpoint&&checkpoint.after===JSON.stringify(snapshot()?.doc)
  const status=row=>decisions[row.id]??(row.state==='error'?'Failed':row.state==='cooking'?'Running':row.doc?'Review':'Done')
  function decide(id,action){
    decisions[id]=action
    decisions=Object.fromEntries(Object.entries(decisions).slice(-60))
    try{sessionStorage.setItem(storage,JSON.stringify(decisions))}catch{}
    update()
  }
  function stop(){
    version++
    cancelAnimationFrame(raf)
    if(thumbnailUrl){URL.revokeObjectURL(thumbnailUrl);thumbnailUrl=''}
  }
  async function show(doc,other){
    const target=root.querySelector('.aiFrame'),stamp=version
    const caption=target.querySelector('span')
    target.prepend(canvas)
    if(other)target.append(second)
    canvas.hidden=true
    second.hidden=true
    try{
      const [draw,compare]=await Promise.all([preview(canvas,doc,()=>version===stamp),
        other&&preview(second,other,()=>version===stamp)])
      if(version!==stamp)return
      canvas.hidden=false
      second.hidden=!other
      caption.hidden=true
      const slider=root.querySelector('.aiScrub input'),label=root.querySelector('output')
      const duration=other?Math.min(doc.duration||3,other.duration||3):doc.duration||3
      let then=0
      function frame(ms){
        if(version!==stamp||!root.offsetHeight)return
        if(ms-then>=40){
          if(playing&&then)progress=(progress+Math.min(.1,(ms-then)/1000)/duration)%1
          then=ms
          slider.value=progress
          label.textContent=(progress*duration).toFixed(2)+' s'
          draw(progress*duration)
          if(compare)compare(progress*duration)
        }
        raf=requestAnimationFrame(frame)
      }
      frame(performance.now())
    }catch(error){
      if(version===stamp){canvas.hidden=true;caption.hidden=false;caption.textContent=error.message}
    }
  }
  function render(){
    stop()
    if(!root.isConnected||root.closest('[hidden]'))return
    const current=snapshot(),row=find(),options=row?.variants
    const candidate=options?.[choice]?.doc??row?.doc
    const together=split&&candidate&&current?.doc
    const stale=candidate&&!share.matches(row)
    const changes=options?.[choice]?.changes??row?.changes??(candidate?changeList(current?.doc,candidate):[])
    const canShare=editorEndpoint&&current?.mode==='creative'
    const review=candidate&&!decisions[row.id]
    const scroll=root.querySelector('.aiLog')?.scrollTop||0
    const count=pending().length
    const head='<div class="aiTools">'+
      (canShare&&connected?button('share',share.active?'Stop sharing':'Share project','aria-pressed="'+share.active+'"'):'')+
      (connected&&libraryEndpoint&&projects?button('library',library.active?'Stop My FX':'Share My FX','aria-pressed="'+library.active+'" title="Read-only access to all saved projects and versions"'):'')+
      (count?button('pending',count+' to review'):'')+
      (checkpoint?button('undo','Undo AI',isCurrent()?'':'disabled title="Project changed. Use the main undo history."'):'')+'</div>'
    const direct=share.active?'<div class="aiTools">'+button('direct',share.direct?'Auto apply ON':'Auto apply OFF','aria-pressed="'+share.direct+'"')+
      '<small>'+(share.direct?'Live edits go straight to this project':'Review before applying')+'</small></div>':''
    const sharing=connected&&libraryEndpoint?'<small class="aiNotice">'+
      (share.active?'Project, selection and playhead shared. ':'Open project private. ')+
      (library.active?'All My FX saves and versions shared read-only.':'My FX private.')+'</small>':''
    const variants=options?'<div class="aiTools aiVariants">'+options.map((entry,i)=>button('variant',esc(entry.plan?.style??'Take '+(i+1)),
      'data-index="'+i+'" aria-pressed="'+(choice===i)+'"')).join('')+'</div>':''
    const video=candidate?'<div class="aiCompare">'+
      button('before','Current','aria-pressed="'+(before&&!together)+'" '+(!current?.doc?'disabled':''))+
      button('after','Proposed','aria-pressed="'+(!before&&!together)+'"')+
      button('split','Split','aria-pressed="'+!!together+'" '+(!current?.doc?'disabled':''))+
      '<b>'+esc(candidate.name)+'</b></div><div class="aiFrame" style="--wipe:'+divider+'%"><span>Preparing preview…</span>'+
      (together?'<i class="aiSeparator"></i><input aria-label="Compare current on the left with proposal on the right" class="aiWipe" type="range" min="0" max="100" value="'+divider+'">':'')+'</div>'+
      '<div class="aiScrub">'+button('play',playing?'Pause':'Play')+
      '<input type="range" min="0" max="1" step=".001" value="'+progress+'" aria-label="Compare at same progress"><output></output></div>':''
    const diff=candidate||changes.length?'<div class="aiDiff">'+(changes.map(r=>'<div><b>'+esc(r.field)+'</b><s>'+esc(r.from)+'</s> → <strong>'+esc(r.to)+'</strong></div>').join('')||
      'No changes')+(changes.length===60?'<small>Showing the first 60 fields</small>':'')+'</div>':''
    const actions=review?(stale?'<small class="aiNotice">Project changed. Request a fresh edit before applying.</small>':'')+
      '<div class="aiTools">'+button('apply',current?.mode==='creative'&&candidate.level!=='scene'?'Apply':'Open copy',
      stale||busy||!connected?'disabled':'')+button('reject','Reject',busy?'disabled':'')+'</div>':''
    const log=rows.map((entry,i)=>'<button type="button" data-row="'+i+'" data-result="'+status(entry)+'" aria-pressed="'+(entry.id===selected)+'">'+
      '<time>'+time(entry.updatedAt)+'</time><span><b>'+esc(toolLabel(entry.tool))+'</b> '+esc(entry.label===entry.tool?'':entry.label)+'</span><em>'+esc(status(entry))+'</em></button>').join('')
    const detail=row&&!candidate?'<small class="aiNotice">'+esc(row.tool)+' · '+esc(row.label)+'</small>':''
    const analysis=row?.report?'<small class="aiNotice">'+esc(row.report)+'</small>':''
    if(row?.thumbnail&&row.thumbnail.length<560000){
      try{
        const pixels=Uint8Array.from(atob(row.thumbnail),c=>c.charCodeAt(0))
        thumbnailUrl=URL.createObjectURL(new Blob([pixels],{type:'image/png'}))
      }catch{}
    }
    const image=thumbnailUrl?'<img class="aiThumb" alt="MCP render" src="'+esc(thumbnailUrl)+'">':''
    root.innerHTML=head+sharing+direct+variants+video+analysis+image+diff+actions+
      '<div class="aiTitle">AI activity <small>'+rows.length+' / 30</small></div>'+detail+
      '<div class="aiLog">'+(log||'<small>Tool calls and proposed changes appear here.</small>')+'</div>'
    root.querySelector('.aiLog').scrollTop=scroll
    if(candidate)show((before||together)&&current?.doc?current.doc:candidate,together?candidate:null)
  }
  function receive(history){
    const old=rows
    rows=history
    const command=rows.find(x=>x.tool==='vfx_playback'&&x.playback&&x.revision&&!old.some(y=>y.id===x.id&&y.playback))
    if(command&&share.direct&&share.matches(command)&&!busy)onPlayback?.(command.playback)
    const fresh=pending().find(x=>!old.some(y=>y.id===x.id&&y.doc))
    const result=rows[0]?.report&&!pending().length?rows[0]:null
    if(fresh||result||!find()){
      selected=(fresh||result||pending()[0]||rows[0])?.id
      before=false;choice=0
    }
    render()
    update()
    if(fresh?.revision&&['vfx_gizmo','vfx_edit','vfx_director','vfx_optimize'].includes(fresh.tool)&&share.direct&&share.matches(fresh)&&!busy){
      commit(fresh,false)
    }else if(fresh&&!root.offsetHeight)notify?.('AI proposal · Open Live to review')
  }
  function select(id){
    selected=id;before=false;choice=0
    render()
  }
  root.addEventListener('input',event=>{
    if(event.target.type!=='range')return
    if(event.target.classList.contains('aiWipe')){
      divider=Number(event.target.value)
      event.target.parentElement.style.setProperty('--wipe',divider+'%')
      return
    }
    progress=Number(event.target.value)
    playing=false
    root.querySelector('[data-ai="play"]').textContent='Play'
  })
  root.addEventListener('click',async event=>{
    const btn=event.target.closest('button')
    if(!btn||busy)return
    if(btn.dataset.row!=null)return select(rows[+btn.dataset.row].id)
    const action=btn.dataset.ai,row=find()
    if(action==='play'){playing=!playing;btn.textContent=playing?'Pause':'Play';return}
    if(action==='share')return share.active?share.stop():share.start()
    if(action==='direct')return share.toggleDirect()
    if(action==='library')return library.active?library.stop():library.start()
    if(action==='variant'){choice=Number(btn.dataset.index);before=false;render();return}
    if(action==='pending')return select(pending()[0].id)
    if(['before','after','split'].includes(action)){before=action==='before';split=action==='split';render();return}
    if(action==='reject'){decide(row.id,'Rejected');select(pending()[0]?.id);return}
    if(action!=='apply'&&action!=='undo')return
    if(action==='apply'&&(!connected||!row?.doc||!share.matches(row)||decisions[row.id]))return render()
    if(action==='undo'&&!isCurrent())return render()
    return commit(row,action==='undo')
  })
  async function commit(row,undo){
    const original=snapshot()
    busy=true
    try{
      const target=undo?checkpoint.before:row.variants?.[choice]?.doc??row.doc
      const ok=await onDocument(structuredClone(target))
      if(!ok)throw Error('Could not apply this edit')
      const id=undo?checkpoint.id:row.id
      checkpoint=!undo&&original.mode==='creative'&&target.level!=='scene'?
        {id,before:original.doc,after:JSON.stringify(snapshot().doc)}:null
      decide(id,undo?'Undone':'Applied')
      notify?.(undo?'AI edit undone':'AI edit applied')
      selected=pending()[0]?.id
      choice=0
    }catch(error){notify?.(error.message)}
    finally{busy=false;before=false;render()}
  }
  return {
    mount(host,online){connected=online;host.append(root);render()},
    receive,stop,stopSharing(){share.stop();library.stop()},
    projectChanged(){checkpoint=null;share.stop()},
    get pending(){return pending().length}
  }
}
