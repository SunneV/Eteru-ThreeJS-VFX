const gizmoButtons=[
  ['anchors','Anchors & Sockets'],['trajectories','Trajectories'],['bounds','World Bounds'],['grid','Ground Grid']
]
const statLabels=['FPS','Draw Calls','Triangles','Geometries','Textures','LOD / Inst']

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
  if(!count)item('No active layers','dbgMeta')
  while(parent.childElementCount>count)parent.lastElementChild.remove()
}

// Mount stable controls once. Only values and changing list entries refresh.
export function mountDebugPanel(drawer){
  drawer.innerHTML=`<header class="drawerHead">
    <strong>Live Debugger &amp; 3D Gizmos</strong>
    <div class="dbgHeadActions">
      <button type="button" class="action green" data-dbg="seekCheck">Check Seek Determinism</button>
      <button type="button" class="flat" data-dbg="close" aria-label="Close Debugger">×</button>
    </div>
  </header>
  <div class="dbgGrid">
    <div class="dbgCard">
      <h4>GPU &amp; Render Budget</h4>
      <div class="dbgStats">${statLabels.map(label=>`<div><span>${label}</span><b></b></div>`).join('')}</div>
      <h4>3D Viewport Gizmos</h4>
      <div class="dbgGizmos">${gizmoButtons.map(([key,label])=>
        `<button type="button" class="seg" data-dbg="gizmo:${key}">${label}</button>`).join('')}</div>
      <p class="dbgMeta" data-bounds hidden></p>
    </div>
    <div class="dbgCard">
      <h4>Seek Determinism &amp; Active Layers</h4>
      <div class="dbgSeekResult"><b hidden></b><span>Click to compare (0 → t1) vs (t2 → 0 → t1)</span></div>
      <div class="dbgChips"></div>
      <p class="dbgMeta" data-simulation hidden><span></span><b></b></p>
      <h4>Actor Sockets &amp; Event Log</h4>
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
    text(fields[1],render.calls??'—')
    text(fields[2],(render.triangles??0).toLocaleString('en-US'))
    text(fields[3],memory.geometries??'—')
    text(fields[4],memory.textures??'—')
    text(fields[5],(stats.lod??0)+' · '+(stats.instances??0))
    for(const [index,[key]] of gizmoButtons.entries()){
      toggles[index].classList.toggle('active',!!flags[key])
    }
    bounds.hidden=!readout.bounds
    if(readout.bounds)text(bounds,`Bounds size: [${readout.bounds.size.join(', ')}] m · Trajectories: ${readout.trajectories}`)
    if(report){
      result.className='dbgSeekResult '+(report.ok?'pass':'fail')
      result.firstElementChild.hidden=false
      text(result.firstElementChild,report.ok?'PASS':'FAIL')
      text(result.lastElementChild,report.summary)
    }
    syncLayers(chips,diag?.activeActors,layers,fallback)
    simulation.hidden=!diag
    if(diag){
      const outcome=diag.outcome?.rule==='integrity'?diag.outcome.result.toUpperCase():''
      text(simulation.firstElementChild,`tDisplay ${diag.tDisplay.toFixed(2)}s · tSim ${diag.tSim.toFixed(2)}s (${diag.timeWarpRate}×)`+(outcome?' · Outcome: ':''))
      text(simulation.lastElementChild,outcome)
    }
    syncList(sockets,readout.sockets,'Enable Anchors gizmo or load Scene',(row,socket)=>{
      text(row.firstElementChild,socket.name)
      text(row.lastElementChild,'['+socket.position.join(', ')+']')
    })
    syncList(log,events,scene?'Play scene to log events':'No scene events yet',(row,event)=>{
      text(row.firstElementChild,event.actor+'.'+event.type)
      text(row.lastElementChild,Number(event.t).toFixed(2)+'s')
    })
  }
}
