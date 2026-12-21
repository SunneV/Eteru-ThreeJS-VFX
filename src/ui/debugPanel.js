import {t,formatNumber,label,lang} from '../i18n/runtime.js'
import {unit} from './units.js'
import {translatedHtml as th} from './dom.js'
import {motionText} from './nodeGraphLabels.js'

const gizmoButtons=['anchors','trajectories','bounds','grid']
const statLabels=['debug.fps','debug.calls','debug.triangles','debug.geometries','debug.textures','debug.lod']
const coordinate=v=>formatNumber(v,3)
const fixed=v=>formatNumber(v,2,2)

function reportTitle(report){
  if(lang==='en')return report.summary
  if(report.legacy)return t('debug.legacy')
  if(report.ok)return t('debug.passed',{delta:report.maxDelta.toExponential(2),count:formatNumber(report.comparedNodes),
    from:fixed(report.t1),to:fixed(report.t2)})
  if(report.issue?.code==='noInstance')return t('debug.noInstance')
  const reason=report.issue?t('debug.'+report.issue.code,report.issue.values):report.mismatches?.[0]??report.summary
  return t('debug.failed',{reason})
}

function text(element,value){
  const next=String(value)
  if(element.textContent!==next)element.textContent=next
}

function syncList(parent,rows,empty,update){
  const count=Math.min(rows.length,8)
  const placeholder=parent.firstElementChild?.classList.contains('dbgMeta')
  if(!count){
    if(!placeholder){
      const label=document.createElement('div')
      label.className='dbgMeta'
      parent.replaceChildren(label)
    }
    text(parent.firstElementChild,empty)
    return
  }
  if(placeholder)parent.replaceChildren()
  while(parent.childElementCount>count)parent.lastElementChild.remove()
  for(let i=0;i<count;i++){
    let row=parent.children[i]
    if(!row){
      row=document.createElement('div')
      row.append(document.createElement('b'),document.createElement('code'))
      parent.append(row)
    }
    update(row,rows[i])
  }
}

function syncLayers(parent,actors,layers,fallback){
  let count=0
  function item(label,cls='dbgChip'){
    let chip=parent.children[count++]
    if(!chip){
      chip=document.createElement('span')
      parent.append(chip)
    }
    if(chip.className!==cls)chip.className=cls
    text(chip,label)
  }
  if(actors){
    for(const actor of actors)item(actor)
  }else if(layers){
    for(const layer of layers){
      if(layer.active&&!layer.muted)item(`${layer.as} (${(layer.u*100).toFixed(0)}%)`)
    }
  }else item(fallback)
  if(!count)item(t('debug.noLayers'),'dbgMeta')
  while(parent.childElementCount>count)parent.lastElementChild.remove()
}

// Mount stable controls once. Only values and changing list entries refresh.
export function mountDebugPanel(drawer){
  drawer.innerHTML=`<header class="drawerHead">
    <strong>${th('debug.title')}</strong>
    <div class="dbgHeadActions">
      <button type="button" class="action green" data-dbg="seekCheck">${th('debug.check')}</button>
      <button type="button" class="flat" data-dbg="close" aria-label="${th('debug.close')}">×</button>
    </div>
  </header>
  <div class="dbgGrid">
    <div class="dbgCard">
      <h4>${th('debug.gpu')}</h4>
      <div class="dbgStats">${statLabels.map(label=>`<div><span>${th(label)}</span><b></b></div>`).join('')}</div>
      <h4>${th('debug.gizmos')}</h4>
      <div class="dbgGizmos">${gizmoButtons.map(key=>
        `<button type="button" class="seg" data-dbg="gizmo:${key}">${th('debug.'+key)}</button>`).join('')}</div>
      <p class="dbgMeta" data-bounds hidden></p>
    </div>
    <div class="dbgCard">
      <h4>${th('debug.seek')}</h4>
      <div class="dbgSeekResult"><b hidden></b><span>${th('debug.compare')}</span></div>
      <div class="dbgChips"></div>
      <p class="dbgMeta" data-simulation hidden><span></span><b></b></p>
      <h4>${th('debug.events')}</h4>
      <div class="dbgSplit"><div class="dbgList"></div><div class="dbgList"></div></div>
    </div>
  </div>`
  const fields=drawer.querySelectorAll('.dbgStats b')
  const toggles=drawer.querySelectorAll('.dbgGizmos button')
  const bounds=drawer.querySelector('[data-bounds]'),simulation=drawer.querySelector('[data-simulation]')
  const result=drawer.querySelector('.dbgSeekResult'),chips=drawer.querySelector('.dbgChips')
  const [sockets,log]=drawer.querySelectorAll('.dbgList')

  return function update({stats,render,memory,fps,flags,readout,diag,layers,fallback,report,events,scene}){
    text(fields[0],fps||'—')
    text(fields[1],render.calls==null?'—':formatNumber(render.calls))
    text(fields[2],formatNumber(render.triangles??0,0))
    text(fields[3],memory.geometries==null?'—':formatNumber(memory.geometries))
    text(fields[4],memory.textures==null?'—':formatNumber(memory.textures))
    text(fields[5],formatNumber(stats.lod??0)+' · '+formatNumber(stats.instances??0))
    for(const [index,key] of gizmoButtons.entries()){
      toggles[index].classList.toggle('active',!!flags[key])
    }
    bounds.hidden=!readout.bounds
    if(readout.bounds)text(bounds,t('debug.size',{size:readout.bounds.size.map(coordinate).join(', '),count:readout.trajectories}))
    if(report){
      result.className='dbgSeekResult '+(report.ok?'pass':'fail')
      result.firstElementChild.hidden=false
      text(result.firstElementChild,report.ok?t('debug.pass'):t('debug.fail'))
      text(result.lastElementChild,reportTitle(report))
    }
    syncLayers(chips,diag?.activeActors,layers,fallback)
    simulation.hidden=!diag
    if(diag){
      const outcome=diag.outcome?.rule==='integrity'?label('debug',diag.outcome.result.toUpperCase()):''
      text(simulation.firstElementChild,t('debug.simulation',{display:fixed(diag.tDisplay),sim:fixed(diag.tSim),rate:formatNumber(diag.timeWarpRate,3)}))
      text(simulation.lastElementChild,outcome?' · '+t('debug.outcome',{result:outcome}):'')
    }
    syncList(sockets,readout.sockets,t('debug.noSockets'),(row,socket)=>{
      text(row.firstElementChild,socket.name)
      text(row.lastElementChild,'['+socket.position.map(coordinate).join(', ')+']')
    })
    syncList(log,events,scene?t('debug.playScene'):t('debug.noEvents'),(row,event)=>{
      text(row.firstElementChild,(event.actor||t('debug.scene'))+'.'+motionText(event.type))
      text(row.lastElementChild,fixed(event.t)+unit('s'))
    })
  }
}
