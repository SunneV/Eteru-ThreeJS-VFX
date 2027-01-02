import {liveField} from './liveFields.js'
import {t,label,formatDate} from '../i18n/runtime.js'
import {createLiveComparison} from './liveComparison.js'
import {listeners} from '../engine/listeners.js'
import {sessionPreferences} from './preferences.js'
import {sameData} from './editorData.js'
import {escapeHtml as esc,updateMarkup,translatedHtml as th} from './dom.js'
import {shareEditor,toolLabel} from './liveChanges.js'
import {changeList} from '../core/changeList.js'
import {libraryShare} from './liveLibrary.js'

const time=ms=>formatDate(ms,{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})
const storage='eteru.live.decisions'
const button=(key,label,extra='')=>'<button type="button" class="action" data-ai="'+key+'" '+extra+'>'+label+'</button>'

function reviewMarkup({rows,row,selected,status,candidate,changes,variants,video,thumbnailUrl}){
  const diff=candidate||changes.length?'<div class="aiDiff">'+(changes.map(r=>'<div><b title="'+esc(r.field)+'">'+esc(liveField(r.field))+'</b><s>'+esc(r.from)+'</s> → <strong>'+esc(r.to)+'</strong></div>').join('')||
    th('live.noChanges'))+(changes.length===60?'<small>'+th('live.truncated')+'</small>':'')+'</div>':''
  const log=rows.map((entry,i)=>'<button type="button" data-row="'+i+'" data-result="'+esc(status(entry))+'" aria-pressed="'+(entry.id===selected)+'">'+
    '<time>'+time(entry.updatedAt)+'</time><span><b>'+esc(toolLabel(entry.tool))+'</b> '+esc(entry.label===entry.tool?'':entry.label)+'</span><em>'+esc(label('live',status(entry)))+'</em></button>').join('')
  const detail=row&&!candidate?'<small class="aiNotice">'+esc(row.tool)+' · '+esc(row.label)+'</small>':''
  const analysis=row?.report?'<small class="aiNotice">'+esc(row.report)+'</small>':''
  const image=thumbnailUrl?'<img class="aiThumb" alt="'+th('live.mcpRender')+'" src="'+esc(thumbnailUrl)+'">':''
  return '<div class="aiConnection" style="display:contents"></div>'+variants+video+analysis+image+diff+
    '<div class="aiActions" style="display:contents"></div>'+
    '<div class="aiTitle">'+th('live.activity')+' <small>'+rows.length+' / 30</small></div>'+detail+
    '<div class="aiLog">'+(log||'<small>'+th('live.empty')+'</small>')+'</div>'
}

export function createLiveReview({snapshot,preview,releasePreview,onDocument,onPlayback,notify,update,editorEndpoint,libraryEndpoint,projects}){
  const events=listeners()
  const root=document.createElement('section')
  root.className='aiReview'
  const comparison=createLiveComparison({root,preview,releasePreview})
  const {stop,stopFrame,releaseCanvases,show}=comparison
  let rows=[],selected='',checkpoint,connected=false,busy=false,before=false
  let split=false,divider=50,choice=0
  const saved=sessionPreferences.read(storage,{})
  let decisions=typeof saved==='object'&&!Array.isArray(saved)?saved:{}
  const share=shareEditor(snapshot,()=>{syncSharing();update()},notify,editorEndpoint)
  const library=libraryShare(libraryEndpoint,projects,()=>{syncSharing();update()},notify)
  const find=()=>rows.find(row=>row.id===selected)
  const pending=()=>rows.filter(row=>row.doc&&!decisions[row.id])
  const isCurrent=()=>checkpoint&&checkpoint.after===JSON.stringify(snapshot()?.doc)
  const status=row=>decisions[row.id]??(row.state==='error'?'Failed':row.state==='cooking'?'Running':row.doc?'Review':'Done')
  function decide(id,action){
    decisions[id]=action
    decisions=Object.fromEntries(Object.entries(decisions).slice(-60))
    sessionPreferences.write(storage,decisions)
    update()
  }
  function syncSharing(){
    if(!root.isConnected||root.closest('[hidden]'))return
    const current=snapshot(),row=find()
    const candidate=row?.variants?.[choice]?.doc??row?.doc
    const canShare=editorEndpoint&&current?.mode==='creative'
    const review=candidate&&!decisions[row.id]
    const stale=review&&!share.matches(row)
    const count=pending().length
    const head='<div class="aiTools">'+
      (canShare&&connected?button('share',share.active?th('live.stop'):th('live.share'),'aria-pressed="'+share.active+'"'):'')+
      (connected&&libraryEndpoint&&projects?button('library',library.active?th('live.stopLibrary'):th('live.shareLibrary'),'aria-pressed="'+library.active+'" title="'+th('live.readAccess')+'"'):'')+
      (count?button('pending',th('live.pending',{count})):'')+
      (checkpoint?button('undo',th('live.undo'),isCurrent()?'':'disabled title="'+th('live.changed')+'"'):'')+'</div>'
    const direct=share.active?'<div class="aiTools">'+button('direct',share.direct?th('live.autoOn'):th('live.autoOff'),'aria-pressed="'+share.direct+'"')+
      '<small>'+(share.direct?th('live.immediate'):th('live.checkFirst'))+'</small></div>':''
    const sharing=connected&&libraryEndpoint?'<small class="aiNotice">'+
      (share.active?th('live.projectShared'):th('live.projectPrivate'))+
      ' '+(library.active?th('live.libraryShared'):th('live.libraryPrivate'))+'</small>':''
    const actions=review?(stale?'<small class="aiNotice">'+th('live.stale')+'</small>':'')+
      '<div class="aiTools">'+button('apply',current?.mode==='creative'&&candidate.level!=='scene'?th('live.apply'):th('live.copy'),
      stale||busy||!connected?'disabled':'')+button('reject',th('live.reject'),busy?'disabled':'')+'</div>':''
    updateMarkup(root.querySelector('.aiConnection'),head+sharing+direct)
    updateMarkup(root.querySelector('.aiActions'),actions)
  }
  function render(localizing=false){
    if(!root.isConnected||root.closest('[hidden]')){stop();return}
    const frame=localizing?root.querySelector('.aiFrame'):null
    const scrub=frame?root.querySelector('.aiScrub'):null
    if(!frame)stopFrame()
    const current=snapshot(),row=find(),options=row?.variants
    const candidate=options?.[choice]?.doc??row?.doc
    const together=split&&candidate&&current?.doc
    const changes=options?.[choice]?.changes??row?.changes??(candidate?changeList(current?.doc,candidate):[])
    const scroll=root.querySelector('.aiLog')?.scrollTop||0
    const variants=options?'<div class="aiTools aiVariants">'+options.map((entry,i)=>button('variant',esc(entry.plan?.style??t('live.take',{index:i+1})),
      'data-index="'+i+'" aria-pressed="'+(choice===i)+'"')).join('')+'</div>':''
    const {playing,progress}=comparison
    const video=candidate?'<div class="aiCompare">'+
      button('before',th('live.current'),'aria-pressed="'+(before&&!together)+'" '+(!current?.doc?'disabled':''))+
      button('after',th('live.proposed'),'aria-pressed="'+(!before&&!together)+'"')+
      button('split',th('live.split'),'aria-pressed="'+!!together+'" '+(!current?.doc?'disabled':''))+
      '<b>'+esc(candidate.name)+'</b></div><div class="aiFrame" style="--wipe:'+divider+'%"><span>'+th('live.preparing')+'</span>'+
      (together?'<i class="aiSeparator"></i><input aria-label="'+th('live.compare')+'" class="aiWipe" type="range" min="0" max="100" value="'+divider+'">':'')+'</div>'+
      '<div class="aiScrub">'+button('play',playing?th('live.pause'):th('live.play'))+
      '<input type="range" min="0" max="1" step=".001" value="'+progress+'" aria-label="'+th('live.scrub')+'"><output></output></div>':''
    root.innerHTML=reviewMarkup({
      rows,row,selected,status,candidate,changes,variants,video,thumbnailUrl:frame?comparison.currentThumbnail:comparison.thumbnail(row)
    })
    syncSharing()
    root.querySelector('.aiLog').scrollTop=scroll
    if(frame){
      // Keep the frame loop, canvas contexts, comparison split and scrubber.
      // No new render request is needed to change the language.
      root.querySelector('.aiFrame').replaceWith(frame)
      root.querySelector('.aiScrub').replaceWith(scrub)
      frame.querySelector('.aiWipe')?.setAttribute('aria-label',t('live.compare'))
      frame.querySelector('canvas')?.setAttribute('aria-label',t('live.preview'))
      frame.querySelector('.aiSecond')?.setAttribute('aria-label',t('live.proposedVersion'))
      const caption=frame.querySelector('span')
      if(!caption.dataset.failed)caption.textContent=t('live.preparing')
      scrub.querySelector('button').textContent=playing?t('live.pause'):t('live.play')
      scrub.querySelector('input').setAttribute('aria-label',t('live.scrub'))
    }else if(candidate)show((before||together)&&current?.doc?current.doc:candidate,together?candidate:null)
    else releaseCanvases()
  }
  function receive(history){
    if(sameData(rows,history))return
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
    }else if(fresh&&!root.offsetHeight)notify?.(t('live.proposal'))
  }
  function select(id){
    selected=id;before=false;choice=0
    render()
  }
  events.on(root,'input',event=>{
    if(event.target.type!=='range')return
    if(event.target.classList.contains('aiWipe')){
      divider=Number(event.target.value)
      event.target.parentElement.style.setProperty('--wipe',divider+'%')
      return
    }
    comparison.seek(Number(event.target.value))
    root.querySelector('[data-ai="play"]').textContent=t('live.play')
  })
  events.on(root,'click',async event=>{
    const btn=event.target.closest('button')
    if(!btn||busy)return
    if(btn.dataset.row!=null)return select(rows[+btn.dataset.row].id)
    const action=btn.dataset.ai,row=find()
    if(action==='play'){btn.textContent=comparison.toggle()?t('live.pause'):t('live.play');return}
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
      if(!ok)throw Error(t('live.applyFailed'))
      const id=undo?checkpoint.id:row.id
      checkpoint=!undo&&original.mode==='creative'&&target.level!=='scene'?
        {id,before:original.doc,after:JSON.stringify(snapshot().doc)}:null
      decide(id,undo?'Undone':'Applied')
      notify?.(undo?t('live.editUndone'):t('live.editApplied'))
      selected=pending()[0]?.id
      choice=0
    }catch(error){notify?.(error.message)}
    finally{busy=false;before=false;render()}
  }
  return {
    mount(host,online){connected=online;host.append(root);render()},
    setConnected(online){
      if(online===connected)return
      connected=online
      syncSharing()
    },
    localize(){
      const scroll=root.scrollTop,left=root.querySelector('.aiDiff')?.scrollTop
      render(true)
      root.scrollTop=scroll
      if(left)root.querySelector('.aiDiff').scrollTop=left
    },
    receive,stop,stopSharing(){share.stop();library.stop()},
    dispose(){
      events.dispose()
      root.remove()
      stop()
      share.dispose()
      library.dispose()
    },
    projectChanged(){checkpoint=null;share.stop();syncSharing()},
    get pending(){return pending().length}
  }
}
