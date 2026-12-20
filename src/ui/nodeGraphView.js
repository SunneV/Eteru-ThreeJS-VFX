import {escapeHtml as esc} from './dom.js'
import {icon} from './icons.js'

const readableText=x=>String(x??'').replaceAll('_',' ').replaceAll('-',' ')
const readable=x=>esc(readableText(x))
const seconds=n=>Number(n).toFixed(2)+'s'
const roles={rig:'Character',actor:'Effect',mod:'Modifier',layer:'Layer',output:'Output',spawner:'Spawner',
  stage:'Stage',outcome:'Outcome',camera:'Camera',input:'Input',anchor:'Anchor'}
const role=n=>roles[n.role]||'Node'
export const cues=n=>n.motions??n.meta?.rig?.motions??n.meta?.shots??[]
export const cueAt=c=>c.displayAt===undefined?c.at?.[0]??0:c.displayAt
const cueName=c=>c.clip??c.as??'Shot'
export const keywords=s=>String(s).toLowerCase().replace(/[_\- ]+/g,' ')
function nodeButton(n,duration,cls='',extra=''){
  const time=seconds(n.at[0]*duration)+' – '+seconds(n.at[1]*duration)
  return `<button type="button" class="ngNode ${cls} ${n.muted?'muted':''}" data-node-id="${esc(n.id)}"
      title="${esc(n.title)} · ${esc(n.subtitle)} · ${time}">
    <span class="ngType">${role(n)}${n.muted?' · Muted':''}${n.solo?' · Solo':''}</span>
    <b>${readable(n.title)}</b>
    <small>${extra||esc(n.subtitle)}</small>
  </button>`
}

export function overview(model,selected,duration){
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

export function connections(model,selected,duration){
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

// Keep list controls mounted while an edit changes flags or timing. Stable
// IDs preserve focus and scroll, including names containing colons.
export function updateIndex(list,index,nodes,duration){
  const remaining=new Map(index.map(row=>[row.node.id,row]))
  const next=[]
  let cursor=list.firstElementChild
  for(const node of nodes){
    let entry=remaining.get(node.id)
    if(entry)remaining.delete(node.id)
    else{
      const el=list.ownerDocument.createElement('button')
      el.type='button'
      el.className='ngItem'
      el.dataset.nodeId=node.id
      el.innerHTML='<span><b></b><small></small></span><time></time>'
      entry={el,name:el.querySelector('b'),label:el.querySelector('small'),time:el.querySelector('time')}
    }
    const {el,name,label,time}=entry
    const title=node.title+' · '+node.subtitle
    if(el.title!==title)el.title=title
    const text=readableText(node.title)
    if(name.textContent!==text)name.textContent=text
    const flags=role(node)+(node.muted?' · Muted':'')+(node.solo?' · Solo':'')
    if(label.textContent!==flags)label.textContent=flags
    const stamp=seconds(node.at[0]*duration)
    if(time.textContent!==stamp)time.textContent=stamp
    entry.node=node
    entry.key=keywords([node.title,node.subtitle,role(node),...cues(node).map(cueName)].join(' '))
    if(el!==cursor)list.insertBefore(el,cursor)
    else cursor=cursor.nextElementSibling
    next.push(entry)
  }
  for(const {el} of remaining.values())el.remove()
  return next
}

export function mountGraph(drawer){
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
}

export function editTiming(footer,node,duration,changeFlag,events){
  events.dispose()
  const initial=node.at.map(t=>Math.min(duration,Number((t*duration).toFixed(3))))
  const fields=['Start','End'].map((name,i)=>`<label>${name} (s)<input type="number" step="any" min="0"
    max="${duration}" value="${initial[i]}" required></label>`)
  footer.innerHTML=`<form class="ngEdit">${fields.join('')}
    <button class="seg" type="submit">Apply</button>${action('cancel:'+node.id,'Cancel')}
    <span role="status"></span></form>`
  const form=footer.querySelector('.ngEdit')
  events.on(form,'submit',e=>{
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

export function renderFooter(footer,n,model,duration,raw,presetId){
  const buttons=controls(n,raw,model,duration,presetId)
  footer.innerHTML=`<div class="ngIdentity" role="status"><b>${esc(n.title)}</b>
    <small>${esc(n.subtitle)} · ${seconds(n.at[0]*duration)} – ${seconds(n.at[1]*duration)}</small></div>
    <div class="ngActions">${buttons}</div>`
}
