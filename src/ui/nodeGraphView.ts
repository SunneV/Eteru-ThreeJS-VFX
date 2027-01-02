import {languageSlot} from './languageMenu.js'
import {t,formatNumber,locale} from '../i18n/runtime.js'
import {unit} from './units.js'
import {motionText} from './nodeGraphLabels.js'
import {escapeHtml as esc,translatedHtml as th} from './dom.js'
import {icon} from './icons.js'

const readableText=x=>String(x??'').replaceAll('_',' ').replaceAll('-',' ')
const readable=x=>esc(readableText(x))
const seconds=n=>formatNumber(n,2,2)+unit('s')
const roles={rig:'nodes.character',actor:'nodes.effect',mod:'nodes.modifier',layer:'nodes.layer',output:'nodes.output',
  spawner:'nodes.spawner',stage:'nodes.stage',outcome:'nodes.outcome',camera:'nodes.camera',input:'nodes.input',anchor:'nodes.anchor'}
const role=n=>t(roles[n.role]||'nodes.node')
const flags=n=>role(n)+(n.muted?' · '+t('nodes.muted'):'')+(n.solo?' · '+t('nodes.solo'):'')
const titleOf=n=>n.displayTitle??n.title
const subtitleOf=n=>n.displaySubtitle??n.subtitle
export const cues=n=>n.motions??n.displayShots??n.meta?.rig?.motions??n.meta?.shots??[]
export const cueAt=c=>c.displayAt===undefined?c.at?.[0]??0:c.displayAt
const cueName=c=>c.displayName??motionText(c.clip)??c.as??c.camera??t('nodes.shot')
export const keywords=s=>String(s).toLocaleLowerCase(locale).replace(/[_\- ]+/g,' ')
function nodeButton(n,duration,cls='',extra:{labels?:string,direction?:string}={}){
  const time=seconds(n.at[0]*duration)+' – '+seconds(n.at[1]*duration)
  return `<button type="button" class="ngNode ${cls} ${n.muted?'muted':''}" data-node-id="${esc(n.id)}"
      title="${esc(titleOf(n))} · ${esc(subtitleOf(n))} · ${time}">
    <span class="ngType"${cls==='ngPeer'?` data-direction="${extra.direction}"`:''}>${esc(flags(n))}</span>
    <b>${readable(titleOf(n))}</b>
    <small>${extra?.labels||esc(subtitleOf(n))}</small>
  </button>`
}

export function overview(model,selected,duration){
  const {width,height}=model
  const lines=model.edges.map(e=>{
    const lit=e.fromNode===selected.id||e.toNode===selected.id
    return `<path class="ngWire ngPort-${e.portType}${lit?' lit':''}" d="${e.path}"><title>${esc(e.displayLabel??e.label)}</title></path>`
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
    const labels=edges.map(e=>`<span class="ngPort-${e.portType}">${esc(e.displayLabel??e.label)}</span>`).join('')
    const direction=side===sides[0]?th('nodes.incoming'):th('nodes.outgoing')
    return nodeButton(model.byId.get(key),duration,'ngPeer',{labels,direction})
  }).join('')
  const hasIn=sides[0].size>0,hasOut=sides[1].size>0
  const center=nodeButton(selected,duration,'selected')
  return `<div class="ngFlow ${hasIn?'withIn':''} ${hasOut?'withOut':''}">
    ${hasIn?`<div class="ngBranch ngIn">${peers(sides[0])}</div>`:''}
    <div class="ngCenter">${center}
      ${hasIn||hasOut?'':`<span class="ngEmpty">${th('nodes.disconnected')}</span>`}
    </div>
    ${hasOut?`<div class="ngBranch ngOut">${peers(sides[1])}</div>`:''}
  </div>`
}

function action(name,label,pressed?){
  return `<button type="button" class="seg" data-ng="${esc(name)}"${pressed===undefined?'':' aria-pressed="'+pressed+'"'}>${label}</button>`
}

function controls(n,raw,model,duration,presetId){
  const items=cues(n)
  const cueLabel=n.role==='camera'?'nodes.shots':'nodes.cues'
  const list=raw?.level==='scene'?raw.actors:raw?.layers
  const editable=Number.isInteger(n.index)&&list?.some(x=>x.as===n.title)
  const isLayer=!raw&&n.nodeType==='layer'
  const html=[]
  if(items.length)html.push(`<select aria-label="${th('nodes.goTo')}" data-cue>
    <option value="">${th(cueLabel,{count:items.length},items.length)}</option>
    ${items.map((c,i)=>`<option value="${i}"${cueAt(c)===null?' disabled':''}>${cueAt(c)===null?th('nodes.outside'):seconds(cueAt(c)*duration)} · ${readable(cueName(c))}</option>`).join('')}
  </select>`)
  if(isLayer&&Number.isInteger(presetId)){
    html.push(`<button type="button" class="seg" data-act="openGraph:${presetId}">${th('nodes.components')}</button>`)
  }
  if(editable){
    html.push(action('mute:'+n.id,th('nodes.mute'),Boolean(n.meta.mute)),action('solo:'+n.id,th('nodes.solo'),n.solo),action('timing:'+n.id,th('nodes.timing')))
  }else if(isLayer&&model.nodes.some(m=>m.role==='mod')){
    html.push(n.role==='mod'?action('remove:'+n.id,th('nodes.remove')):action('mute:'+n.id,th('nodes.mute'),n.muted))
  }
  html.push(action('jump:'+n.id,icon('nextFrame')+th('nodes.seek',{time:seconds(n.at[0]*duration)})))
  return html.join('')
}

// Keep list controls mounted while an edit changes flags or timing. Stable
// IDs preserve focus and scroll, including names containing colons.
export function updateIndex(list,index,nodes,duration){
  type IndexRow={el:HTMLButtonElement,name:HTMLElement,label:HTMLElement,time:HTMLElement,
    node?:{id:string},key?:string}
  const remaining=new Map<string,IndexRow>(index.map(row=>[row.node.id,row]))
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
    const title=titleOf(node)+' · '+subtitleOf(node)
    if(el.title!==title)el.title=title
    const text=readableText(titleOf(node))
    if(name.textContent!==text)name.textContent=text
    const state=flags(node)
    if(label.textContent!==state)label.textContent=state
    const stamp=seconds(node.at[0]*duration)
    if(time.textContent!==stamp)time.textContent=stamp
    entry.node=node
    entry.key=keywords([title,role(node),node.title,node.subtitle,...cues(node).flatMap(c=>[c.as,c.clip,cueName(c)])].join(' '))
    if(el!==cursor)list.insertBefore(el,cursor)
    else cursor=cursor.nextElementSibling
    next.push(entry)
  }
  for(const {el} of remaining.values())el.remove()
  return next
}

export function mountGraph(drawer){
  drawer.innerHTML=`<header class="ngHeader">
    <strong>${icon('layers')}<span></span></strong>
    <span class="ngDocument"></span>
    <div class="ngTabs">${action('tab:shot','')}${action('tab:scene','')}${action('tab:all','')}</div>
    <button type="button" class="flat" data-ng="peek" aria-pressed="false">${icon('eye')}</button>
    <button type="button" class="flat" data-ng="expand">${icon('full')}</button>
    ${languageSlot}
    <button type="button" class="flat" data-ng="close">${icon('close')}</button>
  </header>
  <div class="ngBody">
    <aside class="ngIndex">
      <label class="ngSearch">${icon('search')}<input class="inp" type="search"><small></small></label>
      <div class="ngItems"></div><span class="ngEmpty" role="status" hidden></span>
    </aside>
    <div class="ngMain">
      <div class="ngShotNav" hidden></div>
      <div class="ngViewport" tabindex="0"></div>
      <footer class="ngFooter"></footer>
    </div>
  </div>`
  localizeGraphFrame(drawer)
}

export function localizeGraphFrame(drawer){
  const find=s=>drawer.querySelector(s)
  drawer.setAttribute('aria-label',t('nodes.aria'))
  find('.ngHeader strong span').textContent=t('nodes.title')
  find('[data-ng="tab:shot"]').textContent=t('nodes.shotMap')
  find('[data-ng="tab:scene"]').textContent=t('nodes.focus')
  find('[data-ng="tab:all"]').textContent=t('nodes.all')
  const peek=find('[data-ng="peek"]'),show=drawer.classList.contains('ngPeek')
  peek.setAttribute('aria-label',show?t('nodes.showGraph'):t('nodes.showScene'))
  peek.title=show?t('nodes.showGraph'):t('nodes.showSceneTip')
  find('[data-ng="expand"]').setAttribute('aria-label',drawer.classList.contains('ngExpanded')?t('nodes.restore'):t('nodes.expand'))
  find('[data-ng="close"]').setAttribute('aria-label',t('nodes.close'))
  const search=find('.ngSearch input')
  search.setAttribute('aria-label',t('nodes.find'))
  search.placeholder=t('nodes.find')
  search.title=t('nodes.search')
  find('.ngIndex .ngEmpty').textContent=t('nodes.noMatches')
  find('.ngViewport').setAttribute('aria-label',t('nodes.connections'))
  const form=find('.ngEdit')
  if(form)localizeTiming(form)
}

function localizeTiming(form){
  const [start,end]=form.querySelectorAll('label span')
  start.textContent=t('nodes.start')
  end.textContent=t('nodes.end')
  form.querySelector('[type=submit]').textContent=t('nodes.apply')
  form.querySelector('[type=button]').textContent=t('nodes.cancel')
  const message=form.querySelector('[role=status]')
  if(message.dataset.error)message.textContent=t('nodes.failed',{error:message.dataset.error})
  else if(message.textContent)message.textContent=t('nodes.order')
}

export function editTiming(footer,node,duration,changeFlag,events){
  events.dispose()
  const initial=node.at.map(t=>Math.min(duration,Number((t*duration).toFixed(3))))
  const fields=initial.map(value=>`<label><span></span><input type="number" step="any" min="0"
    max="${duration}" value="${value}" required></label>`)
  footer.innerHTML=`<form class="ngEdit">${fields.join('')}
    <button class="seg" type="submit"></button>${action('cancel:'+node.id,'')}
    <span role="status"></span></form>`
  const form=footer.querySelector('.ngEdit')
  localizeTiming(form)
  events.on(form,'submit',e=>{
    e.preventDefault()
    const [a,b]=[...form.querySelectorAll('input')].map(x=>Number(x.value))
    if(!(a>=0&&a<b&&b<=duration)){
      delete form.querySelector('[role=status]').dataset.error
      form.querySelector('[role=status]').textContent=t('nodes.order')
      return
    }
    const at=[a,b].map((t,i)=>t===initial[i]?node.at[i]:t/duration)
    changeFlag('timing',form.querySelector('button'),at)
  })
  form.querySelector('input').focus?.()
}

export function renderFooter(footer,n,model,duration,raw,presetId){
  const buttons=controls(n,raw,model,duration,presetId)
  footer.innerHTML=`<div class="ngIdentity" role="status"><b>${esc(titleOf(n))}</b>
    <small>${esc(subtitleOf(n))} · ${seconds(n.at[0]*duration)} – ${seconds(n.at[1]*duration)}</small></div>
    <div class="ngActions">${buttons}</div>`
}
