import {t,onLanguageChange} from '../i18n/runtime.js'
import {SCENE_BY_ID} from '../catalog/scenes.js'
import {sceneLabel} from './sceneText.js'
import {localizeGraph} from './nodeGraphLabels.js'
import {listeners} from '../engine/listeners.js'
import {overview,connections,updateIndex,renderFooter,keywords,localizeGraphFrame} from './nodeGraphView.js'
import {sceneMap,shotAt,shotBar} from './nodeGraphShots.js'
import {bindGraphInput} from './nodeGraphInput.js'
import {buildGraphModel} from './nodeGraphModel.js'
export {buildGraphModel} from './nodeGraphModel.js'

const activeAt=(n,t)=>!n.muted&&t>=n.at[0]-1e-6&&t<=n.at[1]+1e-6

function firstActiveNode(model,time){
  const linked=new Set()
  for(const edge of model.edges){linked.add(edge.fromNode);linked.add(edge.toNode)}
  const first=model.nodes.find(n=>(n.role==='actor'||n.role==='layer')&&activeAt(n,time)&&linked.has(n.id))
    ??model.nodes.find(n=>n.role==='rig'&&activeAt(n,time))??model.nodes[0]
  return first?.id
}

function presetDoc(s:{short?:string,kind?:string,main?:boolean,mods?:string[],duration?:number}={}){
  const layers:import('../core/editorPorts.js').EditableLayer[]=[{as:s.short||'Main',effect:{render:{kind:s.kind}},mute:s.main===false}]
  for(const name of s.mods??[])layers.push({as:name,mod:true,effect:{render:{kind:name}}})
  return {level:layers.length>1?'composition':'effect',name:s.short||'Effect',duration:s.duration||4,layers}
}

export function createNodeGraphDrawer({stageEl,getDoc,getState,getSchedule,getTime,getDuration,getPreviewBinding,getRevision,
  onSeek,onMutateDoc,onToggleStateLayer,onClose}:import('../core/editorPorts.js').EditorPorts={}){
  const drawer=typeof document!=='undefined'?document.createElement('section'):null
  let open=false,all=false,selectedId=null,context=null,model=null,duration=4
  let shots=[],shotMode=false,cut=-1
  const timingEvents=listeners()
  let index=[],visible=[],activity=[],pending=false,lastModel
  const find=s=>drawer.querySelector(s)
  const selected=()=>model.byId.get(selectedId)
  const position=()=>Math.min(1,Math.max(0,(getTime?.()||0)/duration))

  const clear=bindGraphInput(drawer,stageEl,{
    choose,find,draw,seek,filter,selected,setOpen,onClose,changeFlag,timingEvents,
    get shots(){return shots},
    get cut(){return cut},
    get visible(){return visible},
    get duration(){return duration},
    get selectedId(){return selectedId},
    showTab(action){
      all=action==='tab:all'
      shotMode=action==='tab:shot'&&shots.length>0
      draw(true)
    }
  })

  function seek(at){
    onSeek?.(at*duration)
    sync()
  }

  async function changeFlag(flag,target,at){
    if(pending)return
    const raw=getDoc?.()?.raw,n=selected()
    if(!raw){onToggleStateLayer?.(n.title,n.role==='mod');refresh();return}
    if(flag!=='mute'&&flag!=='solo'&&flag!=='timing')return
    const group=raw.level==='scene'?'actors':'layers'
    const i=raw[group]?.findIndex(x=>x.as===n.title)??-1
    if(i<0)return
    const next={...raw,[group]:raw[group].slice()}
    const item=next[group][i]={...raw[group][i]}
    if(flag==='timing')item.at=at
    else item[flag]=!item[flag]
    pending=true
    drawer.setAttribute('aria-busy','true')
    try{
      const changed=await onMutateDoc?.(next)
      if(changed!==false&&open){
        refresh()
        const action=[...find('.ngFooter').querySelectorAll('[data-ng]')].find(el=>el.dataset.ng===target.dataset.ng)
        action?.focus?.({preventScroll:true})
      }
    }catch(error){
      if(open){
        const message=find('.ngFooter [role="status"]')
        message.dataset.error=error.message
        message.textContent=t('nodes.failed',{error:error.message})
      }
    }finally{
      pending=false
      drawer.removeAttribute('aria-busy')
    }
  }

  function choose(id,reveal=false){
    if(!model.byId.has(id))return
    if(!reveal&&shotMode)shotMode=false
    selectedId=id
    if(reveal&&visible.every(entry=>entry.node.id!==id)){
      find('input').value=''
      filter(false)
    }
    if(reveal)index.find(entry=>entry.node.id===id)?.el.scrollIntoView?.({block:'nearest',inline:'nearest'})
    draw(!reveal)
  }

  function filter(selectFirst){
    const term=keywords(find('input').value.trim())
    visible=index.filter(entry=>{
      const matches=entry.key.includes(term)
      if(entry.el.hidden===matches)entry.el.hidden=!matches
      return matches
    })
    find('.ngSearch small').textContent=term?visible.length+'/'+index.length:String(index.length)
    find('.ngIndex .ngEmpty').hidden=visible.length>0
    if(selectFirst&&visible.length)choose(visible[0].node.id)
  }

  function draw(scroll,localizing=false){
    const n=selected(),view=find('.ngViewport')
    if(!n)return
    for(const entry of index){
      const current=entry.node.id===n.id
      if(entry.current!==current)entry.el.setAttribute('aria-current',String(entry.current=current))
    }
    find('[data-ng="tab:shot"]').setAttribute('aria-pressed',String(shotMode))
    find('[data-ng="tab:scene"]').setAttribute('aria-pressed',String(!all&&!shotMode))
    find('[data-ng="tab:all"]').setAttribute('aria-pressed',String(all))
    renderView(view,n)
    if(!localizing||!find('.ngEdit')){
      const previous=find('.ngFooter [role="status"]')?.dataset.error
      const value=localizing?find('[data-cue]')?.value:null
      timingEvents.dispose()
      renderFooter(find('.ngFooter'),n,model,duration,getDoc?.()?.raw,getState?.()?.id)
      if(value&&find('[data-cue]'))find('[data-cue]').value=value
      if(localizing&&previous){
        const message=find('.ngFooter [role="status"]')
        message.dataset.error=previous
        message.textContent=t('nodes.failed',{error:previous})
      }
    }
    if(!all&&(!shotMode||scroll)){view.scrollTop=0;view.scrollLeft=0}
    else if(scroll)find('.ngNode.selected')?.scrollIntoView?.({block:'nearest',inline:'nearest'})
    sync()
  }

  function renderView(view,n){
    const nav=find('.ngShotNav')
    nav.hidden=!shotMode
    if(shotMode){
      const current=Math.max(0,shotAt(shots,position()))
      if(current!==cut||!nav.firstChild){
        cut=current
        nav.innerHTML=shotBar(shots,cut,duration)
        view.scrollTop=0
      }
    }
    if(shotMode||all&&model.level==='scene'){
      view.innerHTML=sceneMap(model,n,duration,shotMode?shots[cut]:null)
    }else view.innerHTML=all?overview(model,n,duration):connections(model,n,duration)
    activity=[...index,...[...view.querySelectorAll('.ngNode')].map(el=>({el,node:model.byId.get(el.dataset.nodeId)}))]
  }

  function refresh(localizing=false){
    if(!drawer||!open)return
    const obj=getDoc?.(),state=getState?.()
    const revision=getRevision?.(),schedule=getSchedule?.(),binding=obj?null:getPreviewBinding?.()
    const doc=obj?.resolved??obj?.raw??obj??presetDoc(state)
    const span=Math.max(1e-5,getDuration?.()||doc.duration||4)
    if(!localizing&&revision!==undefined&&lastModel?.revision===revision&&lastModel.schedule===schedule&&lastModel.binding===binding&&duration===span){
      sync()
      return
    }
    const key=obj?doc.level+':'+doc.name:'preset:'+state?.id
    const reset=context!==key
    if(reset){context=key;selectedId=null;find('input').value=''}
    const scene=doc.level==='scene'&&obj?.sceneId?SCENE_BY_ID[obj.sceneId]:null
    model=localizeGraph(buildGraphModel(doc,'auto',schedule,binding),doc,!obj,scene)
    lastModel={revision,schedule,binding}
    duration=span
    const camera=model.byId.get('camera:postfx')
    shots=(camera?.displayShots??camera?.meta.shots??[]).filter(s=>Array.isArray(s.at)&&s.at.length===2)
    cut=-1
    find('[data-ng="tab:shot"]').hidden=!shots.length
    if(reset){shotMode=shots.length>0;all=false}
    else if(!shots.length)shotMode=false
    if(!model.byId.has(selectedId)){
      const time=position()
      selectedId=firstActiveNode(model,time)
    }
    find('.ngDocument').textContent=!obj&&!state?.short?t('nodes.effect'):sceneLabel(scene,doc.name)||t('nodes.effect')
    const list=find('.ngItems'),top=reset?0:list.scrollTop
    index=updateIndex(list,index,model.nodes,duration)
    filter(false)
    list.scrollTop=top
    draw(!localizing,localizing)
    if(reset)find('.ngItem[aria-current="true"]')?.scrollIntoView?.({block:'nearest',inline:'nearest'})
  }

  function sync(){
    if(!open||!drawer)return
    const time=position()
    if(shotMode&&cut!==Math.max(0,shotAt(shots,time)))renderView(find('.ngViewport'),selected())
    for(const entry of activity){
      const live=activeAt(entry.node,time)
      if(entry.live===live)continue
      entry.live=live
      entry.el.classList.toggle('active',live)
    }
  }

  const stopLanguage=onLanguageChange(()=>{
    if(!drawer?.firstElementChild)return
    localizeGraphFrame(drawer)
    if(!open)return
    const view=find('.ngViewport'),top=view.scrollTop,left=view.scrollLeft
    refresh(true)
    view.scrollTop=top
    view.scrollLeft=left
  })

  function setOpen(next){
    open=Boolean(next)
    if(drawer)drawer.hidden=!open
    if(!open&&drawer?.classList.contains('ngPeek'))find('[data-ng="peek"]').click()
    if(open)refresh()
    else{timingEvents.dispose();lastModel=null}
  }
  return {setOpen,toggle(){setOpen(!open);return open},refresh,sync,get open(){return open},dispose(){open=false;stopLanguage();timingEvents.dispose();clear();drawer?.remove()}}
}
