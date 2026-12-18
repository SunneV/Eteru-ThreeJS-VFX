import {sceneMap,shotAt,shotBar} from './nodeGraphShots.js'
import {icon} from './icons.js'
import {buildGraphModel} from './nodeGraphModel.js'
export {buildGraphModel} from './nodeGraphModel.js'

const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const readable=x=>esc(x).replaceAll('_',' ').replaceAll('-',' ')
const seconds=n=>Number(n).toFixed(2)+'s'
const roles={rig:'Character',actor:'Effect',mod:'Modifier',layer:'Layer',output:'Output',spawner:'Spawner',
  stage:'Stage',outcome:'Outcome',camera:'Camera',input:'Input',anchor:'Anchor'}
const role=n=>roles[n.role]||'Node'
const cues=n=>n.motions??n.meta?.rig?.motions??n.meta?.shots??[]
const cueAt=c=>c.displayAt===undefined?c.at?.[0]??0:c.displayAt
const cueName=c=>c.clip??c.as??'Shot'
const keywords=s=>String(s).toLowerCase().replace(/[_\- ]+/g,' ')
const activeAt=(n,t)=>!n.muted&&t>=n.at[0]-1e-6&&t<=n.at[1]+1e-6

function presetDoc(s={}){
  const layers=[{as:s.short||'Main',effect:{render:{kind:s.kind}},mute:s.main===false}]
  for(const name of s.mods??[])layers.push({as:name,mod:true,effect:{render:{kind:name}}})
  return {level:layers.length>1?'composition':'effect',name:s.short||'Effect',duration:s.duration||4,layers}
}

function nodeButton(n,duration,cls='',extra=''){
  const time=seconds(n.at[0]*duration)+' – '+seconds(n.at[1]*duration)
  return `<button type="button" class="ngNode ${cls} ${n.muted?'muted':''}" data-node-id="${esc(n.id)}"
      title="${esc(n.title)} · ${esc(n.subtitle)} · ${time}">
    <span class="ngType">${role(n)}${n.muted?' · Muted':''}${n.solo?' · Solo':''}</span>
    <b>${readable(n.title)}</b>
    <small>${extra||esc(n.subtitle)}</small>
  </button>`
}

function overview(model,selected,duration){
  const {width,height}=model
  const lines=model.edges.map(e=>{
    const lit=e.fromNode===selected.id||e.toNode===selected.id
    return `<path class="ngWire ngPort-${e.portType}${lit?' lit':''}" d="${e.path}"><title>${esc(e.label)}</title></path>`
  }).join('')
  const nodes=model.nodes.map(n=>{
    const style=`left:${100*n.x/width}%;top:${n.y}px;width:${100*n.width/width}%;height:${n.height}px`
    return `<div class="ngBox" style="${style}">${nodeButton(n,duration,n.id===selected.id?'selected':'')}</div>`
  }).join('')
  return `<div class="ngCanvas" style="min-width:${width*.85}px;height:${height}px">
    <svg class="ngSvg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${nodes}
  </div>`
}

function connections(model,selected,duration){
  // Group shared sockets into one card per neighbour, retaining every distinct link label.
  const sides=[new Map(),new Map()]
  for(const edge of model.edges){
    const from=edge.toNode===selected.id
    if(!from&&edge.fromNode!==selected.id)continue
    const key=from?edge.fromNode:edge.toNode,side=sides[from?0:1]
    if(!side.has(key))side.set(key,[])
    side.get(key).push(edge)
  }
  const peers=side=>[...side].map(([key,edges])=>{
    const labels=edges.map(e=>`<span class="ngPort-${e.portType}">${esc(e.label)}</span>`).join('')
    return nodeButton(model.byId.get(key),duration,'ngPeer',labels)
  }).join('')
  const hasIn=sides[0].size>0,hasOut=sides[1].size>0
  const center=nodeButton(selected,duration,'selected')
  return `<div class="ngFlow ${hasIn?'withIn':''} ${hasOut?'withOut':''}">
    ${hasIn?`<div class="ngBranch ngIn">${peers(sides[0])}</div>`:''}
    <div class="ngCenter">${center}
      ${hasIn||hasOut?'':'<span class="ngEmpty">No direct connections</span>'}
    </div>
    ${hasOut?`<div class="ngBranch ngOut">${peers(sides[1])}</div>`:''}
  </div>`
}

function action(name,label,pressed){
  return `<button type="button" class="seg" data-ng="${esc(name)}"${pressed===undefined?'':' aria-pressed="'+pressed+'"'}>${label}</button>`
}

function controls(n,raw,model,duration,presetId){
  const items=cues(n)
  const cueLabel=n.role==='camera'?'shot':'cue'
  const list=raw?.level==='scene'?raw.actors:raw?.layers
  const editable=Number.isInteger(n.index)&&list?.some(x=>x.as===n.title)
  const isLayer=!raw&&n.nodeType==='layer'
  const html=[]
  if(items.length)html.push(`<select aria-label="Go to motion or shot" data-cue>
    <option value="">${items.length} ${cueLabel}${items.length===1?'':'s'}</option>
    ${items.map((c,i)=>`<option value="${i}"${cueAt(c)===null?' disabled':''}>${cueAt(c)===null?'Outside scene':seconds(cueAt(c)*duration)} · ${readable(cueName(c))}</option>`).join('')}
  </select>`)
  if(isLayer&&Number.isInteger(presetId)){
    html.push(`<button type="button" class="seg" data-act="openGraph:${presetId}">Components</button>`)
  }
  if(editable){
    html.push(action('mute:'+n.id,'Mute',Boolean(n.meta.mute)),action('solo:'+n.id,'Solo',n.solo),action('timing:'+n.id,'Timing'))
  }else if(isLayer&&model.nodes.some(m=>m.role==='mod')){
    html.push(n.role==='mod'?action('remove:'+n.id,'Remove'):action('mute:'+n.id,'Mute',n.muted))
  }
  html.push(action('jump:'+n.id,icon('nextFrame')+'Seek '+seconds(n.at[0]*duration)))
  return html.join('')
}

function indexHtml(model,duration){
  return model.nodes.map(n=>`<button type="button" class="ngItem" data-node-id="${esc(n.id)}" title="${esc(n.title)} · ${esc(n.subtitle)}">
    <span><b>${readable(n.title)}</b><small>${role(n)}${n.muted?' · Muted':''}${n.solo?' · Solo':''}</small></span>
    <time>${seconds(n.at[0]*duration)}</time>
  </button>`).join('')
}

export function createNodeGraphDrawer({stageEl,getDoc,getState,getSchedule,getTime,getDuration,getPreviewBinding,
  onSeek,onMutateDoc,onToggleStateLayer,onClose}={}){
  const drawer=typeof document!=='undefined'?document.createElement('section'):null
  let open=false,all=false,expanded=false,selectedId=null,context=null,model=null,duration=4
  let shots=[],shotMode=false,cut=-1
  let index=[],visible=[],activity=[],pending=false
  const find=s=>drawer.querySelector(s)
  const selected=()=>model.byId.get(selectedId)
  const position=()=>Math.min(1,Math.max(0,(getTime?.()||0)/duration))

  if(drawer&&stageEl){
    drawer.id='nodeGraphDrawer'
    drawer.className='studioDrawer paper'
    drawer.hidden=true
    drawer.setAttribute('aria-label','Node Graph Inspector')
    stageEl.appendChild(drawer)
    drawer.innerHTML=`<header class="ngHeader">
      <strong>${icon('layers')}<span>Node graph</span></strong>
      <span class="ngDocument"></span>
      <div class="ngTabs">${action('tab:shot','Shot map')}${action('tab:scene','Focus')}${action('tab:all','All nodes')}</div>
      <button type="button" class="flat" data-ng="peek" aria-label="Show scene" aria-pressed="false" title="Show scene with graph controls">${icon('eye')}</button>
      <button type="button" class="flat" data-ng="expand" aria-label="Expand graph">${icon('full')}</button>
      <button type="button" class="flat" data-ng="close" aria-label="Close Node Graph">${icon('close')}</button>
    </header>
    <div class="ngBody">
      <aside class="ngIndex">
        <label class="ngSearch">${icon('search')}<input class="inp" type="search" aria-label="Find node" placeholder="Find node" title="Search names, effects and motion clips"><small></small></label>
        <div class="ngItems"></div><span class="ngEmpty" role="status" hidden>No matches</span>
      </aside>
      <div class="ngMain">
        <div class="ngShotNav" hidden></div>
        <div class="ngViewport" tabindex="0" aria-label="Graph connections"></div>
        <footer class="ngFooter"></footer>
      </div>
    </div>`
    drawer.addEventListener('click',click)
    drawer.addEventListener('keydown',key)
    find('input').addEventListener('input',()=>filter(true))
    drawer.addEventListener('change',e=>{
      if(!e.target.matches('[data-cue]')||e.target.value==='')return
      const cue=cues(selected())[Number(e.target.value)]
      if(cue&&cueAt(cue)!==null)seek(cueAt(cue))
    })
  }

  function seek(at){
    onSeek?.(at*duration)
    sync()
  }

  function editTiming(){
    const node=selected(),footer=find('.ngFooter')
    const initial=node.at.map(t=>Math.min(duration,Number((t*duration).toFixed(3))))
    const fields=['Start','End'].map((name,i)=>`<label>${name} (s)<input type="number" step="any" min="0"
      max="${duration}" value="${initial[i]}" required></label>`)
    footer.innerHTML=`<form class="ngEdit">${fields.join('')}
      <button class="seg" type="submit">Apply</button>${action('cancel:'+node.id,'Cancel')}
      <span role="status"></span></form>`
    const form=find('.ngEdit')
    form.addEventListener('submit',e=>{
      e.preventDefault()
      const [a,b]=[...form.querySelectorAll('input')].map(x=>Number(x.value))
      if(!(a>=0&&a<b&&b<=duration)){
        form.querySelector('[role="status"]').textContent='Start must be before end.'
        return
      }
      const at=[a,b].map((t,i)=>t===initial[i]?node.at[i]:t/duration)
      changeFlag('timing',form.querySelector('button'),at)
    })
    form.querySelector('input').focus?.()
  }

  function click(e){
    const target=e.target.closest('[data-ng],[data-node-id]')
    if(!target)return
    if(target.dataset.nodeId){
      const inIndex=target.classList.contains('ngItem')
      choose(target.dataset.nodeId,!inIndex)
      if(!inIndex)find('.ngNode.selected')?.focus?.({preventScroll:true})
      return
    }
    const act=target.dataset.ng
    if(act==='close'){setOpen(false);onClose?.();return}
    if(act==='peek'){
      const peek=drawer.classList.toggle('ngPeek')
      target.setAttribute('aria-pressed',String(peek))
      target.setAttribute('aria-label',peek?'Show graph':'Show scene')
      target.title=peek?'Show graph':'Show scene with graph controls'
      return
    }
    if(act==='expand'){
      expanded=!expanded
      drawer.classList.toggle('ngExpanded',expanded)
      target.innerHTML=icon(expanded?'exit':'full')
      target.setAttribute('aria-label',expanded?'Restore graph':'Expand graph')
      return
    }
    if(act.startsWith('tab:')){
      all=act==='tab:all'
      shotMode=act==='tab:shot'&&shots.length>0
      draw(true)
      return
    }
    if(act.startsWith('shot:')||act.startsWith('cut:')){
      const i=Number(act.split(':')[1])+(act.startsWith('shot:')?cut:0)
      if(shots[i]){
        seek(shots[i].at[0])
        const ref=find('[data-ng="'+act+'"]')
        const focus=ref&&!ref.disabled?ref:find('.ngShotTitle')
        focus?.focus?.({preventScroll:true})
      }
      return
    }
    // Node ids themselves contain colons, including custom user names.
    const split=act.indexOf(':'),id=act.slice(split+1)
    if(id!==selectedId)return
    if(act.startsWith('timing:'))return editTiming()
    if(act.startsWith('cancel:'))return draw(false)
    if(act.startsWith('jump:'))seek(selected().at[0])
    else changeFlag(act.slice(0,split),target)
  }

  async function changeFlag(flag,target,at){
    if(pending)return
    const raw=getDoc?.()?.raw,n=selected()
    if(!raw){onToggleStateLayer?.(n.title,n.role==='mod');refresh();return}
    if(!['mute','solo','timing'].includes(flag))return
    const next=structuredClone(raw)
    const item=(next.level==='scene'?next.actors:next.layers)?.find(x=>x.as===n.title)
    if(!item)return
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
      if(open)find('.ngFooter [role="status"]').textContent='Update failed. '+error.message
    }finally{
      pending=false
      drawer.removeAttribute('aria-busy')
    }
  }

  function key(e){
    if(e.key==='Escape'&&find('.ngEdit')){
      e.stopPropagation()
      draw(false)
      return
    }
    if(e.key==='Escape'&&find('input').value){
      e.stopPropagation()
      e.preventDefault()
      find('input').value=''
      filter(false)
      return
    }
    if(e.key===' '&&e.target.closest('button'))e.stopPropagation()
    if(['ArrowLeft','ArrowRight'].includes(e.key))e.stopPropagation()
    if(e.key==='Enter'&&e.target===find('input')){visible[0]?.el.focus?.();return}
    if(!['ArrowUp','ArrowDown'].includes(e.key)||!e.target.closest('.ngIndex'))return
    e.preventDefault()
    const old=visible.findIndex(entry=>entry.el===e.target)
    const i=Math.max(0,Math.min(visible.length-1,old+(e.key==='ArrowDown'?1:-1)))
    if(!visible[i])return
    visible[i].el.focus?.()
    choose(visible[i].node.id)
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
      entry.el.hidden=!entry.key.includes(term)
      return !entry.el.hidden
    })
    find('.ngSearch small').textContent=term?visible.length+'/'+index.length:String(index.length)
    find('.ngIndex .ngEmpty').hidden=visible.length>0
    if(selectFirst&&visible.length)choose(visible[0].node.id)
  }

  function draw(scroll){
    const n=selected(),view=find('.ngViewport')
    if(!n)return
    for(const entry of index)entry.el.setAttribute('aria-current',String(entry.node.id===n.id))
    find('[data-ng="tab:shot"]').setAttribute('aria-pressed',String(shotMode))
    find('[data-ng="tab:scene"]').setAttribute('aria-pressed',String(!all&&!shotMode))
    find('[data-ng="tab:all"]').setAttribute('aria-pressed',String(all))
    renderView(view,n)
    const buttons=controls(n,getDoc?.()?.raw,model,duration,getState?.()?.id)
    find('.ngFooter').innerHTML=`<div class="ngIdentity" role="status"><b>${esc(n.title)}</b>
      <small>${esc(n.subtitle)} · ${seconds(n.at[0]*duration)} – ${seconds(n.at[1]*duration)}</small></div>
      <div class="ngActions">${buttons}</div>`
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

  function refresh(){
    if(!drawer||!open)return
    const obj=getDoc?.(),state=getState?.()
    const doc=obj?.resolved??obj?.raw??obj??presetDoc(state)
    const key=obj?doc.level+':'+doc.name:'preset:'+state?.id
    const reset=context!==key
    if(reset){context=key;selectedId=null;find('input').value=''}
    model=buildGraphModel(doc,'auto',getSchedule?.(),obj?null:getPreviewBinding?.())
    duration=Math.max(1e-5,getDuration?.()||doc.duration||4)
    shots=(model.byId.get('camera:postfx')?.meta.shots??[]).filter(s=>Array.isArray(s.at)&&s.at.length===2)
    cut=-1
    find('[data-ng="tab:shot"]').hidden=!shots.length
    if(reset){shotMode=shots.length>0;all=false}
    else if(!shots.length)shotMode=false
    const time=position()
    const linked=new Set(model.edges.flatMap(e=>[e.fromNode,e.toNode]))
    const first=model.nodes.find(n=>['actor','layer'].includes(n.role)&&activeAt(n,time)&&linked.has(n.id))
      ??model.nodes.find(n=>n.role==='rig'&&activeAt(n,time))??model.nodes[0]
    if(!model.byId.has(selectedId))selectedId=first?.id
    find('.ngDocument').textContent=doc.name||'Effect'
    const list=find('.ngItems'),top=reset?0:list.scrollTop
    list.innerHTML=indexHtml(model,duration)
    index=[...list.querySelectorAll('.ngItem')].map(el=>{
      const node=model.byId.get(el.dataset.nodeId)
      const key=keywords([node.title,node.subtitle,role(node),...cues(node).map(cueName)].join(' '))
      return {el,node,key}
    })
    filter(false)
    list.scrollTop=top
    draw(true)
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

  function setOpen(next){
    open=Boolean(next)
    if(drawer)drawer.hidden=!open
    if(!open&&drawer?.classList.contains('ngPeek'))find('[data-ng="peek"]').click()
    if(open)refresh()
  }
  return {setOpen,toggle(){setOpen(!open);return open},refresh,sync,get open(){return open},dispose(){drawer?.remove()}}
}
